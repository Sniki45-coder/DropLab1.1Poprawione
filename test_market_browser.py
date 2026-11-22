from playwright.sync_api import sync_playwright
from pathlib import Path
import json

folder=Path(__file__).parent
html=(folder/'index.html').read_text(encoding='utf-8')
report={
 'research':{'summary':'Analiza lokalnej piekarni: duże znaczenie mają godziny zakupów i świeżość pieczywa.','signals':['Poranne zakupy','Świeżość wypieków'],'competition':['Piekarnie','Sklepy z pieczywem']},
 'customer':{'summary':'Klienci kupują pieczywo regularnie.','segments':[{'name':'Klient poranny','need':'Szybki zakup rano'}]},
 'opportunity':{'summary':'Zamówienia z odbiorem mogą ograniczać straty.','directions':['Testuj odbiór wcześniej zamówionego chleba']},
 'swot':{'strengths':['Lokalna produkcja'], 'weaknesses':['Straty świeżych produktów'], 'opportunities':['Zamówienia lokalne'], 'threats':['Koszty energii']},
 'limitations':['Brak zweryfikowanych cen konkurentów.']
}
interceptor='<script>\n'+'''
window.fetch=async(url,opts={})=>{
 if(String(url).includes('/api/status'))return new Response(JSON.stringify({provider:'gemini',active:true,model:'test-model',marketSearchEnabled:false}),{status:200,headers:{'Content-Type':'application/json'}});
 if(String(url).includes('/api/market/analyze')){
  const body=JSON.parse(opts.body);
  window.__marketReceived={scope:body.scope,region:body.region,answersCount:Object.keys(body.project.answers||{}).length};
  return new Response(JSON.stringify({report:window.__reportFromTest,mode:'gemini_no_search',sources:[],searchUsed:false}),{status:200,headers:{'Content-Type':'application/json'}});
 }
 if(String(url).includes('/api/idea/next'))return new Response(JSON.stringify({mode:'gemini',questions:[],done:true,understandingScore:90}),{status:200,headers:{'Content-Type':'application/json'}});
 return new Response('Not Found',{status:404});
};
'''+f'window.__reportFromTest={json.dumps(report,ensure_ascii=False)};\n</script>'
assert '<script>\n(() => {' in html
html=html.replace('<script>\n(() => {', interceptor+'\n<script>\n(() => {', 1)
errors=[]
checks=0
with sync_playwright() as p:
 browser=p.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
 page=browser.new_page(viewport={'width':1440,'height':900},reduced_motion='reduce')
 page.on('pageerror',lambda err:errors.append(str(err)))
 page.set_content(html,wait_until='load')
 page.wait_for_function("document.querySelector('#mode-status').textContent.includes('DROP LAB AI')", timeout=9000)
 checks+=1
 page.evaluate("window.DROP_LAB_DEV_TEST.fillAll()")
 assert page.evaluate('window.DROP_LAB_MARKET_TEST.getState().approved'), 'dev data not approved'; checks+=1
 page.evaluate('window.DROP_LAB_MARKET_TEST.enter()')
 page.locator('#market-view:visible').wait_for(timeout=5000);checks+=1
 page.locator('#market-run').click()
 page.wait_for_function("window.DROP_LAB_MARKET_TEST.getState().analysis?.report?.research?.summary?.includes('piekarni')",timeout=7000);checks+=1
 assert page.locator('#market-report').inner_text().find('Poranne zakupy')>=0;checks+=1
 assert page.locator('#market-report').inner_text().find('Brak źródeł')>=0;checks+=1
 assert 'Gemini' not in page.locator('body').inner_text(), 'Provider name shown to users';checks+=1
 for tab in ['customer','opportunity','swot']:
  page.locator(f'[data-market-tab="{tab}"]').click()
  assert len(page.locator('#market-report').inner_text())>100;checks+=1
 page.locator('#market-scope').select_option('local')
 page.locator('#market-region').fill('Lublin, Polska')
 page.locator('#market-region').dispatch_event('change')
 assert page.evaluate('window.DROP_LAB_MARKET_TEST.getState().needsRefresh'), 'stale flag missing';checks+=1
 page.locator('#market-run').click()
 page.wait_for_function("window.DROP_LAB_MARKET_TEST.getState().analysis?.fingerprint === JSON.stringify({answers:Object.entries(window.DROP_LAB_DEV_TEST.getState().answers).map(([id,a])=>[id,a?.value,a?.informationStatus]).sort(([a],[b])=>a.localeCompare(b)),scope:'local',region:'Lublin, Polska'})",timeout=7000);checks+=1
 assert page.evaluate('window.__marketReceived.region')=='Lublin, Polska';checks+=1
 page.locator('#market-approve').click()
 page.locator('#model-view:visible').wait_for(timeout=6000);checks+=1
 assert not errors, errors;checks+=1
 print('BROWSER PASS:',checks,'checks, Gemini mock analysis from IDEA, tabs, stale refresh, approve, no JS exceptions')
 browser.close()
