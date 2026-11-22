from pathlib import Path
from playwright.sync_api import sync_playwright
import json
p=Path(__file__).parent
src=(p/'test_finance_browser_v76.py').read_text('utf-8')
exec(src[:src.index('\ninterceptor=')])
html=(p/'index.html').read_text('utf-8')
launch={
 'version':2,'mode':'gemini','brandName':'ROWERY TOMASZA','region':'Hrubieszów, Polska','offer':'Rowery miejskie z serwisem','periodWeeks':12,'allTasksUnverified':True,'legalAdvice':False,
 'phases':[{'title':name,'desc':'Plan działań dopasowanych do sklepu rowerowego i usługi serwisowej, wymagających sprawdzenia.','goal':'Konkretny efekt fazy przygotowany do weryfikacji.'} for name in ['Przygotowanie zaplecza','Test sprzedaży i komunikacji','Pilotaż oferty i pierwsze korekty']],
 'weeks':[{'week':i,'title':f'Przygotowanie sklepu i serwisu {i}','objective':'Przygotuj ograniczoną ofertę rowerów holenderskich i sprawdź obsługę klientów.','tasks':['Sprawdź cenę i dostępność rowerów na podstawie ofert faktycznych dostawców.','Zweryfikuj stanowisko do samodzielnego serwisowania i materiały promocyjne.'],'deliverable':'Lista działań wykonanych lub do dalszego sprawdzenia.','dependency':'Zależność od uzyskania potwierdzonych cen i możliwości obsługi.'} for i in range(1,13)],
 'prelaunch':['Zweryfikuj rzeczywiste warunki nabycia rowerów holenderskich.','Sprawdź stan narzędzi do serwisu i niezbędne części.','Przygotuj kontakt z klientami na miejscu i przez Facebook.','Ustal sposób prowadzenia dokumentacji gwarancyjnej.'],
 'checklist':[['Dostawcy rowerów','Zweryfikuj warunki zakupu i koszty transportu.'],['Zaplecze serwisowe','Sprawdź narzędzia i dostępność części.'],['Miejsce sprzedaży','Zweryfikuj dostępność i koszty lokalu.'],['Obsługa klienta','Ustal terminy i sposób kontaktu.'],['Oferta cenowa','Zbierz prawdziwe wyceny produktów.'],['Marketing lokalny','Zaplanuj pierwszy test promocji.']],
 'resources':[['Rowerowy magazyn','Miejsce na składowanie rowerów, do zweryfikowania.'],['Narzędzia warsztatowe','Dostępność i stan zestawu narzędzi, do sprawdzenia.'],['Materiały reklamowe','Zdjęcia i opisy rowerów, do przygotowania.'],['Proces obsługi','Przygotuj wzór dokumentu serwisowego.']],
 'formal':'Weryfikacja zasad działalności i ochrony konsumenta we właściwych urzędach.','risks':['Brak potwierdzonych cen zakupu i transportu.','Sezonowość popytu może wpłynąć na pierwszą sprzedaż.','Koszt części do rowerów zależy od modelu.','Ryzyko trudności z pozyskaniem klientów lokalnych.'],
 'startingAdvice':'Zacznij od zweryfikowania pierwszej dostawy rowerów holenderskich.'}
interceptor='''<script>
window.__financeCalls=0;window.__marketingCalls=0;window.__launchCalls=0;window.__failLaunch=false;window.__launchBody=null;
window.fetch=async(url,opt={})=>{
 if(String(url).includes('/api/status'))return new Response(JSON.stringify({provider:'gemini',active:true,imagesEnabled:false}),{status:200});
 if(String(url).includes('/api/brand/generate'))return new Response(JSON.stringify({report:__BRAND__}),{status:200});
 if(String(url).includes('/api/brand/images'))return new Response(JSON.stringify({error:'Brak Cloudflare'}),{status:503});
 if(String(url).includes('/api/marketing/generate')){window.__marketingCalls++;return new Response(JSON.stringify({report:__MARKETING__}),{status:200});}
 if(String(url).includes('/api/finance/generate')){window.__financeCalls++;return new Response(JSON.stringify({report:__FINANCE__}),{status:200});}
 if(String(url).includes('/api/launch/generate')){window.__launchCalls++;window.__launchBody=JSON.parse(opt.body);if(window.__failLaunch)return new Response(JSON.stringify({error:'Symulowany błąd Gemini w etapie 08'}),{status:502});return new Response(JSON.stringify({report:__LAUNCH__}),{status:200});}
 return new Response(JSON.stringify({error:'Unknown API'}),{status:404});
};</script>'''.replace('__BRAND__',json.dumps(brand_report,ensure_ascii=False)).replace('__MARKETING__',json.dumps(plan,ensure_ascii=False)).replace('__FINANCE__',json.dumps(raw,ensure_ascii=False)).replace('__LAUNCH__',json.dumps(launch,ensure_ascii=False))
html=html.replace('<script>\n(() => {',interceptor+'\n<script>\n(() => {',1)
errs=[];checks=[]
with sync_playwright() as pw:
 browser=pw.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
 page=browser.new_page(viewport={'width':1470,'height':990},reduced_motion='reduce')
 page.on('pageerror',lambda e:errs.append(str(e)))
 page.set_content(html,wait_until='load');page.wait_for_function('window.DROP_LAB_DEV_TEST && window.DROP_LAB_LAUNCH_TEST')
 def setup(tab):
  tab.evaluate('window.DROP_LAB_DEV_TEST.fillAll()')
  tab.locator('#bd-name').fill('ROWERY TOMASZA')
  tab.locator('#bd-ai-generate').click();tab.wait_for_function('window.DROP_LAB_BRAND_TEST.getState().aiResult!==null')
  tab.locator('#bd-approve').click();tab.wait_for_function('window.DROP_LAB_BRAND_TEST.getState().approved===true')
  tab.locator('#bd-showcase-next').click();tab.wait_for_function('window.DROP_LAB_MARKETING_TEST.isReady()===true',timeout=13000)
  tab.locator('#ms-next').click();tab.wait_for_function('window.DROP_LAB_FINANCE_TEST.isReady()===true',timeout=13000)
 setup(page)
 page.locator('#fp-next').click();page.wait_for_function('window.DROP_LAB_LAUNCH_TEST.isReady()===true',timeout=15000)
 assert page.locator('#launch-preview').is_visible();checks.append('stage8 visible')
 assert page.evaluate('window.__launchCalls')==1;checks.append('one launch call')
 assert page.locator('#bl-output').is_visible();checks.append('plan visible')
 assert page.locator('#bl-error').is_hidden();checks.append('no error')
 assert page.locator('.bl-week').count()==12;checks.append('12 weekly cards')
 assert page.locator('.bl-phase').count()==3;checks.append('3 phases')
 assert page.locator('#bl-checklist .bl-card').count()==6;checks.append('checklist 6')
 assert page.locator('#bl-weekly').inner_text().find('TYDZIEŃ 12')>=0;checks.append('week12 shown')
 assert 'PLAN AI' in page.locator('#bl-metrics').inner_text();checks.append('AI label')
 assert 'INDYWIDUALNY PLAN AI' in page.locator('#bl-disclaimer-head').inner_text();checks.append('AI disclaimer')
 state=page.evaluate('window.DROP_LAB_LAUNCH_TEST.getState()')
 assert state['mode']=='gemini' and state['plan']['version']==2;checks.append('AI report saved')
 assert page.evaluate('window.__launchBody.finance.plan.scenarios.realistic.revenue') is not None;checks.append('finance context')
 assert page.evaluate('window.__launchBody.model.assets') is not None;checks.append('assets context')
 assert page.evaluate('window.__launchBody.marketing.plan.slots.length')==9;checks.append('marketing context')
 assert page.evaluate('window.__launchBody.brand.name')=='ROWERY TOMASZA';checks.append('brand context')
 page.screenshot(path='/mnt/data/DROP_LAB_v78_LAUNCH_OVERVIEW.png',full_page=False)
 page.locator('.bl-week').nth(3).scroll_into_view_if_needed()
 page.screenshot(path='/mnt/data/DROP_LAB_v78_LAUNCH_WEEKS.png',full_page=False)
 page.locator('[data-bl-tab="checklist"]').click()
 assert page.locator('#bl-pane-checklist').is_visible();checks.append('checklist tab navigation')
 assert 'Zweryfikuj' in page.locator('#bl-pane-checklist').inner_text();checks.append('checklist content')
 page.locator('[data-bl-tab="resources"]').click()
 assert page.locator('#bl-resources .bl-resource').count()==4;checks.append('resources 4')
 assert 'Ryzyka' in page.locator('#bl-formalities').inner_text();checks.append('risk display')
 page.screenshot(path='/mnt/data/DROP_LAB_v78_LAUNCH_RESOURCES.png',full_page=False)
 page.locator('[data-bl-tab="readiness"]').click()
 assert page.locator('#bl-readiness .bl-readiness-item').count()==6;checks.append('readiness card count')
 assert 'DO WDROŻENIA' in page.locator('#bl-readiness').inner_text();checks.append('not auto completed')
 page.locator('#launch-back').click();page.locator('#fp-next').click()
 assert page.evaluate('window.__launchCalls')==1;checks.append('no regen on back')
 page.locator('#bl-final').click();assert page.locator('#final-blueprint-preview').is_visible();checks.append('8 stages summary')
 assert 'ośmiu etapach' in page.locator('#bl-final-intro').inner_text();checks.append('eight stages description')
 page.locator('#bl-final-back').click();assert page.locator('#launch-preview').is_visible();checks.append('return from summary')
 assert page.evaluate('window.__launchCalls')==1;checks.append('no call returning')
 failed=browser.new_page(viewport={'width':1300,'height':950},reduced_motion='reduce')
 failed.on('pageerror',lambda e:errs.append(str(e)))
 failed.set_content(html,wait_until='load');failed.wait_for_function('window.DROP_LAB_DEV_TEST')
 setup(failed)
 failed.evaluate('window.__failLaunch=true')
 failed.locator('#fp-next').click();failed.wait_for_function('document.querySelector("#bl-error").hidden===false',timeout=15000)
 assert failed.locator('#bl-output').is_hidden();checks.append('failed response no fake demo')
 assert 'Symulowany błąd' in failed.locator('#bl-error-text').inner_text();checks.append('error explained')
 assert failed.evaluate('window.DROP_LAB_LAUNCH_TEST.isReady()') is False;checks.append('error does not mark ready')
 failed.evaluate('window.__failLaunch=false');failed.locator('#bl-retry').click();failed.wait_for_function('window.DROP_LAB_LAUNCH_TEST.isReady()===true',timeout=15000)
 assert failed.evaluate('window.__launchCalls')==2;checks.append('retry only failed first')
 assert failed.locator('#bl-output').is_visible();checks.append('recovered after retry')
 failed.close()
 assert not errs,errs
 print('PASS',len(checks),'stage08 browser checks')
 browser.close()
