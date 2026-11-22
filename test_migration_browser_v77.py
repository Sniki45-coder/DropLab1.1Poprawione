from pathlib import Path
from playwright.sync_api import sync_playwright
p=Path(__file__).parent
exec((p/'test_finance_browser_v76.py').read_text('utf8').split('errors=[];checks=[]')[0])
html=html.replace('window.DROP_LAB_MARKETING_TEST=', "window.DROP_LAB_MIGRATION_TEST={stale:()=>{data.marketingStrategy.plan.version=2;persist();},revert:()=>{data.marketingStrategy.plan.version=3;persist();}};window.DROP_LAB_MARKETING_TEST=",1)
html=html.replace('window.__financeCalls=0;window.__failFinance=false;window.__marketingCalls=0;', 'window.__financeCalls=0;window.__failFinance=false;window.__marketingCalls=0;window.__failMarketing=false;')
html=html.replace('window.__marketingCalls++;return new Response(', "window.__marketingCalls++;if(window.__failMarketing)return new Response(JSON.stringify({error:'Brak odpowiedzi Gemini w teście'}),{status:503});return new Response(", 1)
# Note: interceptor replacement is performed above on original string; compare after rendering for no mistakes.
assert 'window.DROP_LAB_MIGRATION_TEST' in html
assert 'window.__failMarketing' in html
checks=[];errors=[]
with sync_playwright() as pw:
 browser=pw.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
 page=browser.new_page(viewport={'width':1440,'height':900},reduced_motion='reduce')
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content(html,wait_until='load')
 page.wait_for_function('window.DROP_LAB_DEV_TEST && window.DROP_LAB_FINANCE_TEST && window.DROP_LAB_MIGRATION_TEST')
 page.evaluate('window.DROP_LAB_DEV_TEST.fillAll()')
 page.locator('#bd-name').fill('ROWERY TOMASZA')
 page.locator('#bd-ai-generate').click();page.wait_for_function('window.DROP_LAB_BRAND_TEST.getState().aiResult!==null')
 page.locator('#bd-approve').click();page.wait_for_function('window.DROP_LAB_BRAND_TEST.getState().approved===true')
 page.locator('#bd-showcase-next').click();page.wait_for_function('window.DROP_LAB_MARKETING_TEST.isReady()===true')
 page.locator('#ms-next').click();page.wait_for_function('window.DROP_LAB_FINANCE_TEST.isReady()===true')
 assert page.evaluate('window.__marketingCalls')==1;checks.append('initial marketing ready')
 assert page.evaluate('window.__financeCalls')==1;checks.append('initial finance ready')
 page.evaluate('window.DROP_LAB_MIGRATION_TEST.stale()')
 assert page.evaluate('window.DROP_LAB_MARKETING_TEST.isReady()') is False;checks.append('old plan marked stale')
 page.evaluate('window.DROP_LAB_FINANCE_TEST.enter()')
 page.wait_for_function('window.__marketingCalls===2 && window.__financeCalls===2 && window.DROP_LAB_FINANCE_TEST.isReady()===true',timeout=15000)
 assert page.locator('#finance-preview').is_visible();checks.append('auto open finance')
 assert page.locator('#fp-output').is_visible();checks.append('finance shows updated results')
 page.locator('#fp-back').click();page.locator('#ms-next').click()
 assert page.evaluate('window.__marketingCalls')==2;checks.append('no duplicate marketing calls')
 assert page.evaluate('window.__financeCalls')==2;checks.append('no duplicate finance calls')
 # Failure then retry should stay on stage 06 and finish the same requested flow
 page.evaluate('window.DROP_LAB_MIGRATION_TEST.stale()')
 page.evaluate('window.__failMarketing=true')
 page.evaluate('window.DROP_LAB_FINANCE_TEST.enter()')
 page.wait_for_function('document.querySelector("#ms-error").hidden===false',timeout=12000)
 assert page.locator('#marketing-preview').is_visible();checks.append('error stays on marketing')
 assert page.evaluate('window.__financeCalls')==2;checks.append('finance not generated on error')
 page.evaluate('window.__failMarketing=false')
 page.locator('#ms-retry').click();page.wait_for_function('window.DROP_LAB_FINANCE_TEST.isReady()===true && window.__financeCalls===3',timeout=12000)
 assert page.locator('#finance-preview').is_visible();checks.append('retry resumes to finance')
 assert page.evaluate('window.__marketingCalls')==4;checks.append('one extra marketing retry')
 assert not errors,errors
 print('PASS',len(checks),'migration browser checks')
 browser.close()
