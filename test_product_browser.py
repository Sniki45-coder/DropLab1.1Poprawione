from pathlib import Path
import json
from playwright.sync_api import sync_playwright
p=Path(__file__).parent
html=(p/'index.html').read_text(encoding='utf-8')
def draft(label):
 return {'name':f'Kolorowe bochenki — wariant {label}', 'description':f'Propozycja lokalnej piekarni z kolorowymi chlebami. Wariant {label} skupia się na pierwszych klientów.', 'benefits':['Dobry wybór dla klientów piekarni','Odbiór zamówień na miejscu','Kolory pieczywa zgodne z pomysłem'], 'variants':f'{label}: konkretny zakres wypieków, małe partie i zamówienia.', 'pricing':'Koszt składników, robocizny, strat, energii i opakowania do przeliczenia; brak zmyślonych cen.', 'delivery':'Próbki receptur, plan wypieku, próba jakości, sprzedaż, odbiór.', 'resources':'Lokal i piec do sprawdzenia, surowce i opakowania do znalezienia.', 'tasks':['Opracuj próbny bochenek','Sprawdź dostępność surowców','Przelicz koszt wypieku','Przetestuj odbiór zamówień'], 'unknowns':['Koszty mąki i energii','Dostępność odpowiedniego lokalu','Rzeczywisty popyt']}
report={'recommended':'balanced','reason':'Zrównoważony zakres jest dobrym punktem startowym, bo klient chce testować kolory pieczywa. Liczba pozycji musi odpowiadać możliwościom produkcji.', 'variants':{n:draft(n) for n in ['focused','balanced','extended']}}
interceptor='''<script>
window.__productCalls=0;
window.__productFail=false;
window.fetch=async(url,opts={})=>{
 if(String(url).includes('/api/status'))return new Response(JSON.stringify({provider:'gemini',active:true,marketSearchEnabled:false}),{status:200});
 if(String(url).includes('/api/product/generate')) { window.__productCalls++; window.__productPayload=JSON.parse(opts.body); if(window.__productFail)return new Response(JSON.stringify({error:'Testowy błąd modelu'}),{status:502}); return new Response(JSON.stringify({report:window.__productReport,mode:'gemini'}),{status:200}); }
 return new Response(JSON.stringify({error:'Unknown endpoint'}),{status:404});
};
window.__productReport=__REPORT__;
</script>'''.replace('__REPORT__',json.dumps(report,ensure_ascii=False))
html=html.replace('window.DROP_LAB_PRODUCT_TEST={getState:', '''window.DROP_LAB_PRODUCT_TEST={resetForTest:()=>{const p=getProduct();p.generated=false;p.approved=false;p.mode=undefined;p.aiVariants=null;p.aiReason='';p.variant='focused';p.scopeChosenByUser=false;p.draft={};p.edits={};p.tasks={};persist();renderProduct();},getState:''',1)
assert '<script>\n(() => {' in html
html=html.replace('<script>\n(() => {',interceptor+'\n<script>\n(() => {',1)
checks=[];errors=[]
with sync_playwright() as pw:
 browser=pw.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
 page=browser.new_page(viewport={'width':1320,'height':900},reduced_motion='reduce')
 page.on('pageerror',lambda error:errors.append(str(error)))
 page.set_content(html,wait_until='load')
 page.wait_for_function('window.DROP_LAB_PRODUCT_TEST && window.DROP_LAB_DEV_TEST',timeout=10000)
 page.evaluate('window.DROP_LAB_DEV_TEST.fillAll()')
 page.evaluate("document.querySelector('#dev-autofill-panel').style.display='none'")
 page.evaluate('window.DROP_LAB_PRODUCT_TEST.resetForTest()')
 page.evaluate('window.DROP_LAB_PRODUCT_TEST.enter()')
 page.locator('#product-preview:visible').wait_for(timeout=10000)
 assert page.locator('#pd-main').is_hidden();checks.append('no initial output')
 assert page.locator('#pd-footer').is_hidden();checks.append('no approval before generation')
 assert page.evaluate('window.__productCalls')==0;checks.append('no automatic call')
 page.screenshot(path='/mnt/data/DROP_LAB_v69_PRODUCT_before.png',full_page=False)
 page.locator('#pd-generate').click()
 page.wait_for_function('window.__productCalls===1',timeout=10000)
 page.wait_for_function("window.DROP_LAB_PRODUCT_TEST.getState().mode==='gemini'",timeout=10000)
 assert page.locator('#pd-main').is_visible();checks.append('output appears')
 assert page.locator('#pd-footer').is_visible();checks.append('approval appears')
 state=page.evaluate('window.DROP_LAB_PRODUCT_TEST.getState()')
 assert state['variant']=='balanced';checks.append('AI recommendation selected')
 assert state['draft']['name']==report['variants']['balanced']['name'];checks.append('recommended draft')
 assert page.locator('#pd-unknowns li').count()==3;checks.append('unknowns displayed')
 assert page.locator('#pd-tasks .pd-task').count()==4;checks.append('tasks displayed')
 page.screenshot(path='/mnt/data/DROP_LAB_v69_PRODUCT_after.png',full_page=False)
 page.locator('[data-pd-variant="focused"]').click()
 assert page.evaluate('window.__productCalls')==1;checks.append('switch without second call')
 assert page.locator('#pd-offer-name').inner_text()==report['variants']['focused']['name'];checks.append('scope changes output')
 page.locator('#pd-edit-toggle').click()
 page.locator('#pd-edit-name').fill('Kolorowy chleb ziołowy — moja wersja')
 page.locator('#pd-save-edit').click()
 assert page.locator('#pd-offer-name').inner_text().startswith('Kolorowy chleb ziołowy');checks.append('manual edit')
 page.locator('[data-pd-variant="balanced"]').click()
 page.locator('[data-pd-variant="focused"]').click()
 assert page.locator('#pd-offer-name').inner_text().startswith('Kolorowy chleb ziołowy');checks.append('edits restored')
 page.locator('#pd-tasks [data-pd-task="0"]').click()
 assert page.locator('#pd-tasks [data-pd-task="0"]').get_attribute('aria-pressed')=='true';checks.append('graphic task toggle')
 page.evaluate('window.__productFail=true')
 page.on('dialog',lambda dialog:dialog.accept())
 page.locator('#pd-generate').click()
 page.wait_for_function('window.__productCalls===2',timeout=10000)
 page.wait_for_function("document.querySelector('#pd-ai-message').textContent.includes('Testowy błąd')",timeout=10000)
 assert page.locator('#pd-offer-name').inner_text().startswith('Kolorowy chleb ziołowy');checks.append('failure preserves edits')
 page.evaluate('window.__productFail=false')
 page.locator('#pd-approve').click()
 page.locator('#brand-preview:visible').wait_for(timeout=10000)
 checks.append('approval navigates to stage 05')
 assert not errors,errors
 # On mobile
 mobile=browser.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,reduced_motion='reduce')
 mobile.on('pageerror',lambda e: errors.append(str(e)))
 mobile.set_content(html,wait_until='load')
 mobile.wait_for_function('window.DROP_LAB_DEV_TEST && window.DROP_LAB_PRODUCT_TEST',timeout=10000)
 mobile.evaluate('window.DROP_LAB_DEV_TEST.fillAll()')
 mobile.evaluate('window.DROP_LAB_PRODUCT_TEST.resetForTest()')
 mobile.evaluate('window.DROP_LAB_PRODUCT_TEST.enter()')
 assert mobile.locator('#pd-generate').is_visible();checks.append('mobile CTA available')
 assert not errors,errors
 print('PASS browser PRODUCT DEVELOPMENT:',len(checks),'checks.')
 for item in checks:print(' ✓',item)
 browser.close()
