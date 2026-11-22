from pathlib import Path
from playwright.sync_api import sync_playwright
import json
p=Path(__file__).parent
html=(p/'index.html').read_text(encoding='utf-8')
report={
 'research':{'summary':'Analiza lokalnej piekarni; duże znaczenie mają godziny zakupów i świeżość.','signals':['Poranne zakupy'],'competition':['Inne piekarnie']},
 'customer':{'summary':'Potrzeby regularnych klientów','segments':[{'name':'Klienci poranni','need':'Świeży chleb'}]},
 'opportunity':{'summary':'Odbiory na zamówienie','directions':['Zamówienia z odbiorem']},
 'swot':{'strengths':['Własna receptura'], 'weaknesses':['Brak lokalu'], 'opportunities':['Poranne zakupy'], 'threats':['Straty pieczywa']},
 'limitations':['Wstępna analiza bez badań.']
}
domains=['revenue','pricing','costs','channels','operations','resources']
variant=lambda k: {d: {'revenue':'Sprzedaż wypiekanego chleba na zakwasie w piekarni i w ramach odbiorów zamówień.',
 'pricing':'Cena zależna od surowców, kosztów energii, strat i testowanej marży.',
 'costs':'Mąka i składniki, energia, lokal, opakowania i obsługa zamówień.',
 'channels':'Piekarnia w dzielnicy i odbiór zarezerwowanych zamówień.',
 'operations':'Wypiek poranny, kontrola świeżości, przyjmowanie rezerwacji i ograniczanie strat.',
 'resources':'Piec, rzemieślnicza wiedza, założyciel; koszty lokalu do sprawdzenia.'}[d]+' Opcja '+k+'.' for d in domains}
model={'recommended':'minimal','reason':'Minimalny wariant pasuje do piekarni dzięki krótkim seriom chleba i ograniczonym stratom, dopóki lokal i budżet nie są znane.', 'assumptions':['Koszty energii i lokalu są nieznane.'], 'variants':{k:variant(k) for k in ['minimal','standard','ambitious']}}
interceptor='''<script>
window.__modelCalls=0;
window.fetch=async(url,opts={})=>{
 if(String(url).includes('/api/status'))return new Response(JSON.stringify({provider:'gemini',active:true,marketSearchEnabled:false}),{status:200});
 if(String(url).includes('/api/market/analyze'))return new Response(JSON.stringify({report:window.__marketReport,mode:'gemini_no_search',sources:[],searchUsed:false}),{status:200});
 if(String(url).includes('/api/model/generate')){window.__modelCalls++;window.__modelPayload=JSON.parse(opts.body);if(window.__failModel)return new Response(JSON.stringify({error:'Model nie zwrócił pełnej struktury'}),{status:502});return new Response(JSON.stringify({report:window.__modelReport,mode:'gemini'}),{status:200});}
 if(String(url).includes('/api/idea/next'))return new Response(JSON.stringify({mode:'gemini',questions:[],done:true,understandingScore:90}),{status:200});
 return new Response(JSON.stringify({error:'Not Found'}),{status:404});
}
window.__marketReport=__MARKET__;
window.__modelReport=__MODEL__;
</script>'''.replace('__MARKET__',json.dumps(report,ensure_ascii=False)).replace('__MODEL__',json.dumps(model,ensure_ascii=False))
html=html.replace('window.DROP_LAB_MODEL_TEST={getState:', 'window.DROP_LAB_MODEL_TEST={resetForTest:()=>{const m=getModel();m.generated=false;m.approved=false;m.mode=undefined;m.aiVariants=null;m.sections={};m.sources={};m.edited={};m.reviewNeeded=[];persist();renderModel();},getState:', 1)
assert '<script>\n(() => {' in html
html=html.replace('<script>\n(() => {',interceptor+'\n<script>\n(() => {',1)
checks=0
errors=[]
with sync_playwright() as playwright:
 browser=playwright.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
 page=browser.new_page(viewport={'width':1370,'height':900},reduced_motion='reduce')
 page.on('pageerror',lambda error:errors.append(str(error)))
 page.set_content(html,wait_until='load')
 page.wait_for_function("window.DROP_LAB_DEV_TEST && document.querySelector('#mode-status')",timeout=10000)
 page.evaluate('window.DROP_LAB_DEV_TEST.fillAll()')
 assert page.evaluate("window.DROP_LAB_DEV_TEST.getState().events.some(e=>e.action==='developer_autofill_all')"), 'DEV autofill failed'
 page.evaluate("document.querySelector('#dev-autofill-panel').style.display='none'")
 page.evaluate('window.DROP_LAB_MODEL_TEST.resetForTest()')
 page.evaluate('window.DROP_LAB_MARKET_TEST.enter()')
 page.locator('#market-run').click()
 page.wait_for_function('window.DROP_LAB_MARKET_TEST.getState().analysis?.report?.research',timeout=10000)
 page.locator('#market-approve').click()
 page.locator('#model-view:visible').wait_for(timeout=10000)
 assert page.evaluate('window.__modelCalls')==0, 'AI generated before user click'
 assert page.locator('#model-alternatives').is_visible(), 'Variant choice not visible before generate'
 assert page.evaluate('document.querySelector("#model-alternatives").compareDocumentPosition(document.querySelector("#model-generate")) & Node.DOCUMENT_POSITION_FOLLOWING'), 'Generate button should be BELOW variant choice'
 page.locator('[data-model-variant="standard"]').click()
 assert page.evaluate('window.DROP_LAB_MODEL_TEST.getState().preferredVariant')=='standard', 'Preference not saved'
 page.locator('[data-model-variant="standard"]').click()
 assert page.evaluate('window.DROP_LAB_MODEL_TEST.getState().preferredVariant') is None, 'Preference not cleared'
 assert page.locator('#model-results').is_hidden(), 'Preliminary model shown before generation'
 page.screenshot(path='/mnt/data/DROP_LAB_v68_BEFORE_GENERATE.png',full_page=False)
 assert page.locator('#model-generate').count()==1, 'Duplicated generation button'
 assert page.evaluate("document.querySelector('#model-context-details').compareDocumentPosition(document.querySelector('#model-generate')) & Node.DOCUMENT_POSITION_FOLLOWING"), 'Generation not below user inputs'
 checks+=4
 page.locator('#model-generate').click()
 page.wait_for_function("window.DROP_LAB_MODEL_TEST.getState().mode==='gemini'",timeout=10000)
 m=page.evaluate('window.DROP_LAB_MODEL_TEST.getState()')
 assert m['selected']=='minimal' and m['sections']['operations'].startswith('Wypiek poranny');checks+=1
 assert 'Minimalny' in page.locator('#model-selected-pill').inner_text();checks+=1
 assert 'stratom' in page.locator('#model-assumptions').inner_text();checks+=1
 assert page.evaluate('window.__modelCalls')==1;checks+=1
 assert len(page.evaluate('window.__modelPayload.market.report.research.summary'))>10;checks+=1
 assert page.locator('#model-results').is_visible(), 'Results not displayed after generation';checks+=1
 assert page.evaluate("document.querySelector('#model-generate').compareDocumentPosition(document.querySelector('#model-results')) & Node.DOCUMENT_POSITION_FOLLOWING"), 'Results must be below generate';checks+=1
 assert page.evaluate("document.querySelector('#model-alternatives').compareDocumentPosition(document.querySelector('#model-approve')) & Node.DOCUMENT_POSITION_FOLLOWING"), 'Next button not at end';checks+=1
 page.screenshot(path='/mnt/data/DROP_LAB_v68_BUSINESS_MODEL_preview.png',full_page=False)
 assert page.locator('#model-alternatives').evaluate('(el)=>el.open'), 'Alternatives not expanded by default'
 checks+=1
 page.locator('[data-model-variant="standard"]').click()
 assert page.evaluate('window.__modelCalls')==1;checks+=1
 assert page.evaluate('window.DROP_LAB_MODEL_TEST.getState().selected')=='standard';checks+=1
 page.locator('#model-context-details summary').click()
 page.locator('#model-budget').fill('2000 PLN')
 assert page.evaluate('window.DROP_LAB_MODEL_TEST.getState().needsRefresh')==True;checks+=1
 assert page.locator('#model-approve').is_disabled(), 'Stale model should disable approval'; checks+=1
 page.locator('#model-generate').click()
 page.wait_for_function('window.__modelCalls===2',timeout=10000)
 page.wait_for_function('window.DROP_LAB_MODEL_TEST.getState().needsRefresh===false',timeout=10000)
 checks+=1
 page.evaluate('window.__failModel=true')
 page.locator('#model-generate').click()
 page.wait_for_function('window.__modelCalls===3',timeout=10000)
 page.wait_for_function('document.querySelector("#model-status").textContent.includes("Model nie zwrócił")',timeout=10000)
 assert page.evaluate('window.DROP_LAB_MODEL_TEST.getState().selected')=='standard';checks+=1
 page.evaluate('window.__failModel=false')
 page.locator('#model-approve').click()
 page.locator('#product-preview:visible').wait_for(timeout=10000)
 checks+=1
 assert not errors, errors
 print('PASS browser model:',checks,'tests; no JavaScript errors; real AI mock response; variant switching; stale data; failure preservation; navigation.')
 browser.close()
