from pathlib import Path
from playwright.sync_api import sync_playwright
import json
p=Path(__file__).parent
html=(p/'index.html').read_text(encoding='utf8')
def direction(title,accent,background,tagline):
 return dict(title=title,description='Spokojne, czytelne rozwiązanie dla lokalnego biznesu. Podkreśla wiarygodność i łatwe rozpoznanie w okolicy.',rationale='Ten kierunek wyróżnia markę i pozwala dopasować materiały do wybranych odbiorców.',positioning='Dostępna i lokalna oferta z jasno zdefiniowanymi wartościami dla klienta.',tagline=tagline,values='Uczciwe podejście, jasna obsługa i prostota komunikacji.',font='sans',tone='friendly',logoStyle='round',palette={'accent':accent,'secondary':'#fffbf1','surface':background},applications=['Opakowania i etykiety','Strona internetowa','Materiały dla klientów'])
report={'recommended':'clean','reason':'Rekomendujemy czytelny styl marki, ponieważ zwiększa rozpoznawalność pierwszych produktów. Trzy kierunki różnią się przeznaczeniem i komunikacją.', 'nameIdeas':['Przystań','Splot Natury'], 'directions':{'luxe':direction('Wytworna Linia','#cf9454','#27211d','Jakość i prostota w jednym miejscu.'),'clean':direction('Blisko Ciebie','#4b805c','#1b2c26','Lokalnie i z charakterem.'),'bold':direction('Odwaga Codzienności','#b4567c','#291b28','Rób rzeczy po swojemu.')}}
interceptor='''<script>
window.__brandCalls=0;window.__brandFail=false;window.__brandReport=__REPORT__;
window.fetch=async(url,options={})=>{
 if(String(url).includes('/api/status'))return new Response(JSON.stringify({provider:'gemini',active:true,marketSearchEnabled:true}),{status:200});
 if(String(url).includes('/api/brand/generate')){
  window.__brandCalls++;window.__brandInput=JSON.parse(options.body);
  if(window.__brandFail)return new Response(JSON.stringify({error:'Błąd testowy modelu'}),{status:502});
  return new Response(JSON.stringify({report:window.__brandReport,mode:'gemini'}),{status:200});
 }
 return new Response(JSON.stringify({error:'Brak testowego endpointu'}),{status:404});
};</script>'''.replace('__REPORT__',json.dumps(report,ensure_ascii=False))
html=html.replace('<script>\n(() => {',interceptor+'\n<script>\n(() => {',1)
checks=[];errors=[]
with sync_playwright() as pw:
 browser=pw.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
 page=browser.new_page(viewport={'width':1360,'height':900},reduced_motion='reduce')
 page.on('pageerror',lambda err:errors.append(str(err)))
 page.set_content(html,wait_until='load')
 page.wait_for_function('window.DROP_LAB_DEV_TEST && window.DROP_LAB_BRAND_TEST')
 page.evaluate('window.DROP_LAB_DEV_TEST.fillAll()')
 page.evaluate("document.querySelector('#dev-autofill-panel').style.display='none'")
 assert page.locator('#brand-preview').is_visible();checks.append('Brand visible')
 assert page.locator('#bd-ai-control').is_visible();checks.append('AI generation visible')
 assert page.locator('#bd-concepts').is_hidden();checks.append('Results hidden until generated')
 assert page.evaluate('window.__brandCalls')==0;checks.append('No automatic AI')
 page.screenshot(path='/mnt/data/DROP_LAB_v70_BRAND_BEFORE.png',full_page=False)
 page.locator('#bd-name').fill('MÓJ ZNAK')
 assert page.locator('#bd-ai-name-ideas').is_hidden();checks.append('No unsolicited name options')
 page.locator('#bd-ai-brief').fill('Zachowaj obecną nazwę i logo; podkreśl lokalność')
 page.locator('#bd-ai-generate').click()
 page.wait_for_function('window.__brandCalls===1',timeout=10000)
 page.wait_for_function('window.DROP_LAB_BRAND_TEST.getState().aiResult!==null',timeout=10000)
 b=page.evaluate('window.DROP_LAB_BRAND_TEST.getState()')
 assert b['name']=='MÓJ ZNAK';checks.append('Existing name preserved')
 assert b['concept']=='clean';checks.append('AI recommended chosen')
 assert b['accent']=='#4b805c';checks.append('Recommended palette applied')
 assert page.locator('#bd-concepts').is_visible();checks.append('3 choices visible')
 assert page.locator('#bd-ai-detail').is_visible();checks.append('Strategy detail visible')
 assert page.locator('#bd-preview-name').inner_text()=='MÓJ ZNAK';checks.append('Live preview uses existing name')
 assert page.evaluate('window.__brandInput.brand.logoData===false');checks.append('No logo bytes sent')
 page.screenshot(path='/mnt/data/DROP_LAB_v70_BRAND_AFTER.png',full_page=False)
 page.locator('[data-bd-concept="bold"]').click()
 assert page.evaluate('window.__brandCalls')==1;checks.append('Switch without API')
 assert page.evaluate('window.DROP_LAB_BRAND_TEST.getState().accent')=='#b4567c';checks.append('Selected palette applied')
 page.locator('#bd-color-primary').evaluate('(el)=>{el.value="#334455";el.dispatchEvent(new Event("input",{bubbles:true}));el.dispatchEvent(new Event("change",{bubbles:true}));}')
 assert page.evaluate('window.DROP_LAB_BRAND_TEST.getState().accent')=='#334455';checks.append('Custom color persists')
 # Upload a tiny logo through the actual file input; this must survive subsequent AI calls.
 page.locator('#bd-logo-file').set_input_files({'name':'logo.png','mimeType':'image/png','buffer':__import__('base64').b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScL5DwAAAABJRU5ErkJggg==')})
 page.wait_for_function('window.DROP_LAB_BRAND_TEST.getState().logoData.startsWith("data:image/png")')
 assert page.evaluate('window.DROP_LAB_BRAND_TEST.getState().name')=='MÓJ ZNAK';checks.append('Logo uploaded')
 page.evaluate('window.__brandFail=true')
 page.locator('#bd-ai-generate').click()
 page.wait_for_function('window.__brandCalls===2')
 page.wait_for_function('document.querySelector("#bd-ai-state").textContent.includes("Błąd testowy")')
 assert page.evaluate('window.DROP_LAB_BRAND_TEST.getState().aiResult.recommended')=='clean';checks.append('Failed generation preserves earlier result')
 assert page.evaluate('window.DROP_LAB_BRAND_TEST.getState().logoData.startsWith("data:image/png")');checks.append('Failed generation preserves uploaded logo')
 page.locator('#bd-approve').click()
 page.locator('#brand-showcase:visible').wait_for(timeout=10000)
 assert page.locator('#bd-gallery-grid > *').count()==6;checks.append('Six brand mockups')
 page.locator('#bd-showcase-next').click()
 page.locator('#marketing-preview:visible').wait_for(timeout=10000)
 checks.append('Stage 06 navigation')
 assert not errors,errors
 mobile=browser.new_page(viewport={'width':390,'height':844},device_scale_factor=1,reduced_motion='reduce')
 mobile.on('pageerror',lambda e:errors.append(str(e)))
 mobile.set_content(html,wait_until='load')
 mobile.wait_for_function('window.DROP_LAB_DEV_TEST && window.DROP_LAB_BRAND_TEST')
 mobile.evaluate('window.DROP_LAB_DEV_TEST.fillAll()')
 assert mobile.locator('#bd-ai-generate').is_visible();checks.append('Mobile generate button')
 width=mobile.evaluate('document.documentElement.scrollWidth - window.innerWidth')
 assert width<=1, f'Mobile overflow: {width}'
 checks.append('Mobile no horizontal overflow')
 assert not errors,errors
 print(f'PASS: {len(checks)} browser checks. No JS errors.')
 for item in checks: print('✓',item)
 browser.close()
