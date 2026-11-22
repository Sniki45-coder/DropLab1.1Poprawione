from pathlib import Path
from playwright.sync_api import sync_playwright
import json
p=Path(__file__).parent
html=(p/'index.html').read_text('utf8')
channels=[{'name':'Google','plan':'Wizytówka sklepu i zdjęcia','purpose':'Lokalni odbiorcy'},{'name':'Facebook','plan':'Posty informacyjne o rowerach','purpose':'Kontakt z mieszkańcami'}]
chosen_days=[2,5,9,12,16,20,23,27,30]
slots=[{'day':day,'time':'10:30' if i%2==0 else '18:45','timingReason':'Ten termin daje lokalnym klientom czas na zapoznanie się z poradą przed zakupem.','topic':f'Porada rowerowa {i+1}','channel':'Google' if i%2==0 else 'Facebook','contentType':'Post','headline':'Rower miejski w praktyce','script':'Najpierw pokaż rower, potem wyjaśnij szczegóły i zaproś do kontaktu.','caption':'Rowery miejskie i serwis to nasza specjalność. Zapytaj o dostępność konkretnego modelu.', 'cta':'Napisz do nas.','visual':'Fotografia autentycznego roweru.'} for i,day in enumerate(chosen_days)]
calendar=[{'day':d,'kind':'publication' if d in chosen_days else 'preparation','title':'Porada rowerowa' if d in chosen_days else 'Przygotuj ofertę','detail':'Opracuj materiał o rowerach holenderskich.','time':next((x['time'] for x in slots if x['day']==d),None),'channel':next((x['channel'] for x in slots if x['day']==d),None),'slotIndex':next((i for i,x in enumerate(slots) if x['day']==d),None)} for d in range(1,31)]
plan={'version':3,'scheduleReason':'Dziewięć publikacji jest wykonalne w jednoosobowym sklepie; godziny zostaną przetestowane na lokalnych odbiorcach.','mode':'gemini','name':'ROWERY TOMASZA','offer':'Rowery miejskie z serwisem','slots':slots,'calendar':calendar,'channels':channels,'campaigns':[{'title':'Wybierz rower','goal':'Pokaż ofertę','headline':'Rowery miejskie','copy':'Poznaj nasz sklep rowerowy','creative':'Zdjęcie witryny','measurement':'Liczba zapytań'}]*3,'budget':[['Treści',40],['Relacje',30],['Strona',20],['Testy',10]],'setup':['Zrób zdjęcia produktów','Zaktualizuj kontakt','Sprawdź godziny','Wybierz ujęcia'],'acquisition':'Zapytaj lokalnych klientów o potrzeby.'}
brand_report={'recommended':'clean','reason':'Wybór stylistyki lokalnej, ponieważ wspiera rozpoznawalność firmy i czytelną komunikację na określonym rynku.', 'nameIdeas':[], 'directions':{key:{'title':'Lokalna marka','description':'Profesjonalny charakter marki o czytelnej identyfikacji. Dostępna dla mieszkańców regionu.', 'rationale':'Dopasowanie do rowerów miejskich i lokalnego serwisu.', 'positioning':'Rowery holenderskie i serwis w jednym miejscu.', 'tagline':'Po prostu jedź', 'values':'Wiarygodność i wygoda dla każdego klienta.', 'font':'sans','tone':'friendly','logoStyle':'round','palette':{'accent':'#4674aa','secondary':'#eeeeee','surface':'#1b252e'},'applications':['Szyld sklepu','Karta serwisowa','Reklama lokalna']} for key in ('luxe','clean','bold')}}
interceptor='''<script>
window.__marketingCalls=0;window.__marketingFail=false;
window.fetch=async(url,opt={})=>{
 if(String(url).includes('/api/status'))return new Response(JSON.stringify({provider:'gemini',active:true,imagesEnabled:false}),{status:200});
 if(String(url).includes('/api/brand/generate'))return new Response(JSON.stringify({report:__BRAND__}),{status:200});
 if(String(url).includes('/api/brand/images'))return new Response(JSON.stringify({error:'Brak API Cloudflare - test'}),{status:503});
 if(String(url).includes('/api/marketing/generate')){
   window.__marketingCalls++;window.__marketingBody=JSON.parse(opt.body);
   if(window.__marketingFail)return new Response(JSON.stringify({error:'Błąd API na potrzeby testu'}),{status:502});
   return new Response(JSON.stringify({report:__PLAN__,mode:'gemini'}),{status:200});
 }
 return new Response(JSON.stringify({error:'unmocked API'}),{status:404});
};</script>'''.replace('__PLAN__',json.dumps(plan,ensure_ascii=False)).replace('__BRAND__',json.dumps(brand_report,ensure_ascii=False))
html=html.replace('<script>\n(() => {',interceptor+'\n<script>\n(() => {',1)
errors=[];checks=[]
with sync_playwright() as pw:
 browser=pw.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
 page=browser.new_page(viewport={'width':1360,'height':900},reduced_motion='reduce')
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content(html,wait_until='load')
 page.wait_for_function('window.DROP_LAB_DEV_TEST && window.DROP_LAB_MARKETING_TEST')
 page.evaluate('window.DROP_LAB_DEV_TEST.fillAll()')
 page.wait_for_timeout(100)
 page.locator('#bd-name').fill('ROWERY TOMASZA')
 # Demo brand AI gated: frontend might require proposal generated in Gemini mode. simulate approved brand using exposed DEV state?
 page.locator('#bd-ai-generate').click()
 page.wait_for_function('window.DROP_LAB_BRAND_TEST.getState().aiResult!==null')
 # Navigate through dev setup by setting approved in underlying state through clicks where possible
 page.locator('#bd-approve').click()
 page.wait_for_function('window.DROP_LAB_BRAND_TEST.getState().approved===true')
 page.locator('#bd-showcase-next').click()
 page.wait_for_function('window.__marketingCalls===1',timeout=8000)
 page.wait_for_function('window.DROP_LAB_MARKETING_TEST.isReady()===true',timeout=8000)
 assert page.locator('#marketing-preview').is_visible();checks.append('stage 06 visible')
 assert page.locator('#ms-error').is_hidden();checks.append('no error')
 assert page.locator('#ms-output').is_visible();checks.append('AI output shown')
 assert page.locator('#ms-daygrid button').count()==30;checks.append('30 days')
 page.screenshot(path='/mnt/data/DROP_LAB_v75_MARKETING_CALENDAR.png',full_page=False)
 assert page.locator('#ms-assets-nav button').count()==9;checks.append('9 AI-scheduled scripts')
 assert page.locator('#ms-daygrid [data-content=true]').count()==9;checks.append('9 publication days')
 assert page.locator('#ms-daygrid [data-ms-day="2"] small').inner_text()=='10:30';checks.append('day2 time visible')
 assert page.locator('#ms-daygrid [data-ms-day="1"]').get_attribute('data-content')=='false';checks.append('day1 not forced')
 page.locator('#ms-daygrid [data-ms-day="2"]').click()
 assert '10:30' in page.locator('#ms-day-detail').inner_text();checks.append('time and channel in day detail')
 assert 'Dziewięć publikacji' in page.locator('#ms-schedule-reason').inner_text();checks.append('AI rationale visible')
 assert page.evaluate('window.__marketingBody.brand.name')=='ROWERY TOMASZA';checks.append('brand submitted')
 assert page.evaluate('window.__marketingBody.product.draft.name')!='';checks.append('product submitted')
 assert page.evaluate('window.__marketingBody.brand.logoData') is False;checks.append('logo bytes not submitted')
 assert page.locator('#ms-warning-text').inner_text().startswith('PLAN WYGENEROWANY');checks.append('AI disclaimer')
 page.locator('[data-ms-tab="assets"]').click()
 assert page.locator('#ms-pane-assets').is_visible();checks.append('content tab')
 assert '10:30' in page.locator('#ms-script').inner_text();checks.append('hour in script')
 page.screenshot(path='/mnt/data/DROP_LAB_v75_MARKETING_CONTENT.png',full_page=False)
 page.locator('#ms-back-brand').click();page.locator('#bd-showcase-next').click()
 assert page.evaluate('window.__marketingCalls')==1;checks.append('no regeneration when reopening')
 page.locator('#ms-next').click()
 assert page.locator('#finance-preview').is_visible();checks.append('finance navigation')
 assert not errors,errors
 print('PASS',len(checks),'marketing browser checks')
 browser.close()
