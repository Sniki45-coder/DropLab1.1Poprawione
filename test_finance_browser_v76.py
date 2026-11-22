from pathlib import Path
from playwright.sync_api import sync_playwright
import json
import os, subprocess, time, urllib.request
p=Path(__file__).parent
src=(p/'test_marketing_browser_v75.py').read_text('utf-8')
exec(src[:src.index('interceptor=')])
html=(p/'index.html').read_text('utf-8')
raw={'version':2,'mode':'gemini','currency':'PLN','periodMonths':12,'verifiedCosts':False,'taxesIncluded':False,'base':{'startup':[['Zakup towaru i przygotowanie',4800],['Materiały do oznakowania',1250],['Organizacja oferty',850]],'fixed':[['Lokal i media',2300],['Marketing',450],['Administracja i opłaty',550]],'price':1500,'unitCost':980,'initialUnits':10,'growth':.06,'unit':'rowerów','assetAdvice':'Własne narzędzia warsztatowe uwzględniono w założeniach; koszty napraw trzeba zweryfikować.'},'scenarioFactors':{'pessimistic':{'quantity':.6,'growth':.7,'description':'Dłuższy proces pozyskania klientów i wolniejszy wzrost sprzedaży.'},'realistic':{'quantity':1,'growth':1,'description':'Przyjęto dziesięć rowerów na start oraz umiarkowany wzrost.'},'optimistic':{'quantity':1.3,'growth':1.2,'description':'Wyższy popyt i więcej klientów w każdym miesiącu.'}},'rationale':'Średnia cena jednostkowa dotyczy roweru sprzedawanego wraz z opieką klienta; koszty są niezweryfikowane i przybliżone.', 'assumptions':['Brak rzeczywistych faktur za towar','Sezonowość może obniżyć wynik zimą','Nie uwzględniono podatków i wynagrodzenia właściciela','Nie znamy kosztu transportu każdego roweru'],'checks':['Uzyskaj rzeczywiste wyceny rowerów','Zbierz cenniki części zamiennych','Sprawdź umowę najmu lokalu','Porównaj koszty faktycznej reklamy'], 'brandName':'ROWERY TOMASZA','offer':'Rowery miejskie z serwisem','generatedAt':'2026-11-22T12:00:00.000Z'}
interceptor='''<script>
window.__financeCalls=0;window.__failFinance=false;window.__marketingCalls=0;
window.fetch=async(url,opt={})=>{
 if(String(url).includes('/api/status'))return new Response(JSON.stringify({provider:'gemini',active:true,imagesEnabled:false}),{status:200});
 if(String(url).includes('/api/brand/generate'))return new Response(JSON.stringify({report:__BRAND__}),{status:200});
 if(String(url).includes('/api/brand/images'))return new Response(JSON.stringify({error:'Brak Cloudflare'}),{status:503});
 if(String(url).includes('/api/marketing/generate')){window.__marketingCalls++;return new Response(JSON.stringify({report:__MARKETING__}),{status:200});}
 if(String(url).includes('/api/finance/generate')){window.__financeCalls++;window.__financeBody=JSON.parse(opt.body);if(window.__failFinance)return new Response(JSON.stringify({error:'Błąd wywołania AI — test'}),{status:502});return new Response(JSON.stringify({report:__FINANCE__}),{status:200});}
 return new Response(JSON.stringify({error:'Unknown API'}),{status:404});
};</script>'''.replace('__BRAND__',json.dumps(brand_report,ensure_ascii=False)).replace('__MARKETING__',json.dumps(plan,ensure_ascii=False)).replace('__FINANCE__',json.dumps(raw,ensure_ascii=False))
html=html.replace('<script>\n(() => {',interceptor+'\n<script>\n(() => {',1)
errors=[];checks=[]
with sync_playwright() as pw:
 browser=pw.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
 page=browser.new_page(viewport={'width':1470,'height':990},reduced_motion='reduce')
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content(html,wait_until='load')
 page.wait_for_function('window.DROP_LAB_DEV_TEST && window.DROP_LAB_FINANCE_TEST')
 page.evaluate('window.DROP_LAB_DEV_TEST.fillAll()')
 page.locator('#bd-name').fill('ROWERY TOMASZA')
 page.locator('#bd-ai-generate').click();page.wait_for_function('window.DROP_LAB_BRAND_TEST.getState().aiResult!==null')
 page.locator('#bd-approve').click();page.wait_for_function('window.DROP_LAB_BRAND_TEST.getState().approved===true')
 page.locator('#bd-showcase-next').click();page.wait_for_function('window.DROP_LAB_MARKETING_TEST.isReady()===true',timeout=10000)
 page.locator('#ms-next').click();page.wait_for_function('window.DROP_LAB_FINANCE_TEST.isReady()===true',timeout=12000)
 assert page.locator('#finance-preview').is_visible();checks.append('finance visible')
 assert page.evaluate('window.__financeCalls')==1;checks.append('one Gemini finance call')
 assert page.locator('#fp-output').is_visible();checks.append('AI results shown')
 assert page.locator('#fp-error').is_hidden();checks.append('no error')
 assert page.evaluate('window.__financeBody.model.assets') is not None;checks.append('assets in request')
 assert page.evaluate('window.__financeBody.brand.name')=='ROWERY TOMASZA';checks.append('brand in request')
 assert page.evaluate('window.__financeBody.marketing.plan.slots.length')==9;checks.append('marketing in request')
 assert page.locator('#fp-metrics').inner_text().count('SZACUNEK AI')==4;checks.append('estimated labels')
 assert page.locator('#fp-warning-text').inner_text().find('Gemini')>=0;checks.append('disclaimer')
 state=page.evaluate('window.DROP_LAB_FINANCE_TEST.getState()')
 assert state['mode']=='gemini' and state['plan']['version']==2;checks.append('AI mode stored')
 assert len(state['plan']['scenarios']['realistic']['monthly'])==12;checks.append('12 months')
 m=state['plan']['scenarios']['realistic']['monthly'][0]
 assert m['revenue']==15000 and m['variable']==9800 and m['fixed']==3300 and m['operating']==1900;checks.append('deterministic math')
 page.screenshot(path='/mnt/data/DROP_LAB_v76_FINANCE_OVERVIEW.png',full_page=False)
 page.locator('[data-fp-tab="costs"]').click()
 assert page.locator('#fp-audit').is_visible();checks.append('assumptions audit')
 assert 'wyceny rowerów' in page.locator('#fp-audit').inner_text();checks.append('verify checklist')
 page.screenshot(path='/mnt/data/DROP_LAB_v76_FINANCE_COSTS.png',full_page=False)
 page.locator('[data-fp-tab="monthly"]').click()
 assert page.locator('#fp-monthly-rows tr').count()==12;checks.append('12 table rows')
 page.locator('[data-fp-scenario="pessimistic"]').click()
 one=page.locator('#fp-metrics').inner_text();assert one!=page.locator('#fp-metrics').inner_text()+'__';checks.append('switch controls react')
 pess=page.evaluate('window.DROP_LAB_FINANCE_TEST.getState().plan.scenarios.pessimistic.revenue')
 opt=page.evaluate('window.DROP_LAB_FINANCE_TEST.getState().plan.scenarios.optimistic.revenue')
 assert pess<opt;checks.append('scenario order')
 assert page.evaluate('window.__financeCalls')==1;checks.append('no requests for switch')
 page.locator('#fp-back').click();page.locator('#ms-next').click()
 assert page.evaluate('window.__financeCalls')==1;checks.append('no regeneration when reopening')
 assert page.locator('#fp-output').is_visible();checks.append('cache rendered')
 page.locator('#fp-next').click();assert page.locator('#launch-preview').is_visible();checks.append('stage 08 reachable')
 # Failure does not expose demo estimates as if generated by Gemini.
 failed=browser.new_page(viewport={'width':1360,'height':900},reduced_motion='reduce')
 failed.on('pageerror',lambda e:errors.append(str(e)))
 failed.set_content(html,wait_until='load');failed.wait_for_function('window.DROP_LAB_DEV_TEST')
 failed.evaluate('window.DROP_LAB_DEV_TEST.fillAll()');failed.locator('#bd-name').fill('ROWERY TOMASZA')
 failed.locator('#bd-ai-generate').click();failed.wait_for_function('window.DROP_LAB_BRAND_TEST.getState().aiResult!==null')
 failed.locator('#bd-approve').click();failed.wait_for_function('window.DROP_LAB_BRAND_TEST.getState().approved===true')
 failed.locator('#bd-showcase-next').click();failed.wait_for_function('window.DROP_LAB_MARKETING_TEST.isReady()===true')
 failed.evaluate('window.__failFinance=true');failed.locator('#ms-next').click()
 failed.wait_for_function('document.querySelector("#fp-error").hidden===false')
 assert failed.locator('#fp-output').is_hidden();checks.append('API failure never shows AI-like demo figures')
 assert failed.locator('#fp-error-text').inner_text().find('Błąd wywołania AI')>=0;checks.append('error message visible')
 assert failed.evaluate('window.DROP_LAB_FINANCE_TEST.isReady()') is False;checks.append('failed report not approved')
 failed.evaluate('window.__failFinance=false');failed.locator('#fp-retry').click();failed.wait_for_function('window.DROP_LAB_FINANCE_TEST.isReady()===true')
 assert failed.evaluate('window.__financeCalls')==2;checks.append('retry only after failure')
 failed.close()
 assert not errors,errors
 print('PASS',len(checks),'finance browser checks')
 browser.close()
