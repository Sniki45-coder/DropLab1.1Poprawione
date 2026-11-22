from pathlib import Path, PurePath
import base64
import io
from reportlab.pdfgen import canvas
buffer=io.BytesIO()
c=canvas.Canvas(buffer,pagesize=(595,842));c.drawString(70,750,'DROP LAB test PDF');c.save()
fake_pdf_b64=base64.b64encode(buffer.getvalue()).decode()
from playwright.sync_api import sync_playwright
import json,base64
p=Path(__file__).parent
s=(p/'test_launch_browser_v78.py').read_text('utf8')
exec(s[:s.index("interceptor='''")])
module=(p/'report_print.mjs').read_bytes()
html=(p/'index.html').read_text('utf8')
module_url='data:text/javascript;base64,'+base64.b64encode(module).decode()
html=html.replace("import('./report_print.mjs')", "import('"+module_url+"')")
html=html.replace('download:downloadBlueprintPDF,isReady:isLaunchReady};','download:downloadBlueprintPDF,isReady:isLaunchReady,source:blueprintReportSource};')
interceptor='''<script>
window.__counts={brand:0,marketing:0,finance:0,launch:0};
window.fetch=async(url,opt={})=>{
 if(String(url).includes('/api/report/pdf')){const bytes=Uint8Array.from(atob('__PDF_B64__'),x=>x.charCodeAt(0));return new Response(bytes,{status:200,headers:{'Content-Type':'application/pdf'}});}
 if(String(url).includes('/api/status'))return new Response(JSON.stringify({provider:'gemini',active:true,imagesEnabled:false}),{status:200});
 if(String(url).includes('/api/brand/generate')){window.__counts.brand++;return new Response(JSON.stringify({report:__BRAND__}),{status:200});}
 if(String(url).includes('/api/brand/images'))return new Response(JSON.stringify({error:'Brak Cloudflare'}),{status:503});
 if(String(url).includes('/api/marketing/generate')){window.__counts.marketing++;return new Response(JSON.stringify({report:__MARKETING__}),{status:200});}
 if(String(url).includes('/api/finance/generate')){window.__counts.finance++;return new Response(JSON.stringify({report:__FINANCE__}),{status:200});}
 if(String(url).includes('/api/launch/generate')){window.__counts.launch++;return new Response(JSON.stringify({report:__LAUNCH__}),{status:200});}
 return new Response(JSON.stringify({error:'Unknown API'}),{status:404});
};</script>'''.replace('__BRAND__',json.dumps(brand_report,ensure_ascii=False)).replace('__MARKETING__',json.dumps(plan,ensure_ascii=False)).replace('__FINANCE__',json.dumps(raw,ensure_ascii=False)).replace('__LAUNCH__',json.dumps(launch,ensure_ascii=False)).replace('__PDF_B64__',fake_pdf_b64)
html=html.replace('<script>\n(() => {',interceptor+'\n<script>\n(() => {',1)
checks=[];errs=[]
with sync_playwright() as pw:
 browser=pw.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
 page=browser.new_page(viewport={'width':1480,'height':980},reduced_motion='reduce',accept_downloads=True)
 page.on('pageerror',lambda e:errs.append(str(e)))
 page.set_content(html,wait_until='load');page.wait_for_function('window.DROP_LAB_DEV_TEST && window.DROP_LAB_PDF_TEST')
 page.evaluate('window.DROP_LAB_DEV_TEST.fillAll()')
 page.locator('#bd-name').fill('Holenderskie Rowery u Tomasza')
 page.locator('#bd-ai-generate').click()
 
 try: page.wait_for_function('window.DROP_LAB_BRAND_TEST.getState().aiResult!==null', timeout=7000)
 except Exception:
  print('DEBUG',page.locator('#bd-ai-status').inner_text() if page.locator('#bd-ai-status').count() else page.locator('#brand-preview').inner_text()[-1000:]);print('CALLS',page.evaluate('window.__counts'));print('ERRORS',errs);raise
 page.locator('#bd-approve').click()
 page.wait_for_function('window.DROP_LAB_BRAND_TEST.getState().approved===true')
 page.locator('#bd-showcase-next').click()
 page.wait_for_function('window.DROP_LAB_MARKETING_TEST.isReady()===true',timeout=18000)
 page.locator('#ms-next').click();page.wait_for_function('window.DROP_LAB_FINANCE_TEST.isReady()===true',timeout=18000)
 page.locator('#fp-next').click();page.wait_for_function('window.DROP_LAB_LAUNCH_TEST.isReady()===true',timeout=20000)
 page.locator('#bl-final').click()
 assert page.locator('#final-blueprint-preview').is_visible()
 assert page.locator('#bl-final-pdf').is_visible()
 Path('/mnt/data/DROP_LAB_v80_full_sample_project.json').write_text(json.dumps(page.evaluate('window.DROP_LAB_PDF_TEST.source()'),ensure_ascii=False),encoding='utf-8')
 checks.append('PDF button visible at finished project')
 with page.expect_download(timeout=15000) as dl_event:page.locator('#bl-final-pdf').click()
 dl=dl_event.value
 assert dl.suggested_filename.endswith('.pdf')
 import fitz
 downloaded=fitz.open(dl.path());assert 'DROP LAB test PDF' in downloaded[0].get_text();downloaded.close()
 assert 'Gotowy PDF' in page.locator('#bl-final-pdf-status').inner_text()
 checks.append('Direct PDF download creates usable PDF and success message')
 with page.expect_popup() as event:page.locator('#bl-final-preview').click()
 popup=event.value;popup.on('pageerror',lambda e:errs.append(str(e)))
 popup.wait_for_load_state('load')
 popup.wait_for_function("document.querySelectorAll('.chapter').length===9",timeout=12000)
 assert popup.locator('.chapter').count()==9
 assert popup.locator('.cover').inner_text().find('Holenderskie Rowery u Tomasza')>=0
 checks.append('cover with real project name')
 for word in ('IDEA DISCOVERY','MARKET INTELLIGENCE','BUSINESS MODEL','PRODUCT DEVELOPMENT','BRAND DEVELOPMENT','MARKETING STRATEGY','FINANCIAL PLANNING','BUSINESS LAUNCH'):
  assert word in popup.locator('body').inner_text(),word
 checks.append('all eight chapters in report')
 assert popup.locator('#chapter-7 table.numeric').count()>=4
 checks.append('three 12-month tables plus scenario comparison')
 assert popup.locator('#chapter-8 .week').count()==12
 checks.append('twelve detailed weeks')
 assert popup.locator('#chapter-6 .content-card').count()>=9
 checks.append('individual marketing copy and campaign plans')
 assert popup.locator('#chapter-7 .finance-graph svg').count()==1
 checks.append('real calculated financial chart')
 assert page.evaluate('window.__counts')=={'brand':1,'marketing':1,'finance':1,'launch':1},counts
 checks.append('report costs zero additional API calls')
 popup.screenshot(path='/mnt/data/DROP_LAB_v80_REPORT_PREVIEW.png',full_page=False)
 out='/mnt/data/DROP_LAB_v80_SAMPLE_BUSINESS_BLUEPRINT.pdf'
 popup.pdf(path=out,format='A4',print_background=True,prefer_css_page_size=True)
 import fitz
 pdf=fitz.open(out)
 assert len(pdf)>=12,len(pdf)
 content=' '.join(page.get_text() for page in pdf)
 for x in ('Holenderskie Rowery u Tomasza','MARKETING STRATEGY','FINANCIAL PLANNING','BUSINESS LAUNCH'):
  assert x in content,x
 assert '12 miesięcy' in content
 checks.append(f'PDF generated & text verified: {len(pdf)} pages')
 # No project changes after export, no second requests.
 assert page.evaluate('window.__counts')=={'brand':1,'marketing':1,'finance':1,'launch':1}
 assert not errs,errs
 pdf.close();browser.close()
print('PASS',len(checks),'PDF download + preview browser checks:',', '.join(checks))
