from playwright.sync_api import sync_playwright
from pathlib import Path
import json
html=Path(__file__).with_name('index.html').read_text(encoding='utf-8')
interceptor=r'''<script>
window.fetch=async(url,opts={})=>{
 if(String(url).includes('/api/status'))return new Response(JSON.stringify({provider:'gemini',active:true,model:'mock-test'}),{status:200,headers:{'Content-Type':'application/json'}});
 if(String(url).includes('/api/idea/next')){
   const project=JSON.parse(opts.body).project;
   const count=project.questions.filter(q=>q.status!=='archived').length;
   const left=project.aiTargetCount-count;
   const questions=Array.from({length:Math.min(3,left)},(_,i)=>({id:'dynamic_'+(count+i+1),prompt:'W jaki sposób planujesz zorganizować obszar działalności numer '+(count+i+1)+' swojej piekarni?',type:'open',options:[],dependsOn:['idea_description']}));
   return new Response(JSON.stringify({mode:'gemini',questions,done:left===0,understandingScore:90,usage:{inputTokens:100,outputTokens:50}}),{status:200,headers:{'Content-Type':'application/json'}});
 }
 return new Response('Not Found',{status:404});
};
</script>'''
assert '<script>\n(() => {' in html
html=html.replace('<script>\n(() => {',interceptor+'\n<script>\n(() => {',1)
checks=0
issues=[]
with sync_playwright() as p:
 browser=p.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
 page=browser.new_page(viewport={'width':1440,'height':900},reduced_motion='reduce')
 page.on('pageerror',lambda e:issues.append(str(e)))
 page.set_content(html,wait_until='load')
 page.wait_for_function("document.querySelector('#mode-status').textContent.includes('DROP LAB AI')",timeout=12000);checks+=1
 for i in range(4):
  page.locator('#question-body .question-title').wait_for(timeout=4000)
  if page.locator('#question-body .choice').count():page.locator('#question-body .choice').first.click()
  else:page.locator('#question-body textarea').fill('Piekarnia produkująca pieczywo na miejscu na małą skalę w Lublinie')
  page.locator('#question-bottom .button-primary').click();checks+=1
 page.wait_for_function("document.querySelectorAll('#map-nodes .map-node').length>=7",timeout=7000);checks+=1
 # complete exactly 20 questions
 for i in range(16):
  page.locator('#question-body .question-title').wait_for(timeout=10000)
  page.locator('#question-body textarea').fill('Odpowiedź do etapu piekarni '+str(i+1))
  page.locator('#question-bottom .button-primary').click()
  checks+=1
  page.wait_for_timeout(80)
 page.wait_for_function("document.querySelector('#question-bottom').textContent.includes('kolejne 5 pytań')",timeout=15000);checks+=1
 count=page.evaluate("window.DROP_LAB_TEST.getState().questions.filter(q=>q.status!=='archived').length")
 assert count==20,count;checks+=1
 assert not page.locator('#summary-overlay').evaluate('(el)=>el.classList.contains("show")'),'summary appeared without consent';checks+=1
 page.locator('#question-bottom button',has_text='kolejne 5 pytań').click()
 page.wait_for_function("document.querySelectorAll('#map-nodes .map-node').length>=23",timeout=7000);checks+=1
 target=page.evaluate("window.DROP_LAB_TEST.getState().aiTargetCount")
 assert target==25,target;checks+=1
 for i in range(5):
  page.locator('#question-body .question-title').wait_for(timeout=10000)
  page.locator('#question-body textarea').fill('Dodatkowa odpowiedź piekarni '+str(i+1))
  page.locator('#question-bottom .button-primary').click();checks+=1
  page.wait_for_timeout(80)
 page.wait_for_function("document.querySelector('#question-bottom').textContent.includes('kolejne 5 pytań')",timeout=15000);checks+=1
 assert page.evaluate("window.DROP_LAB_TEST.getState().questions.filter(q=>q.status!=='archived').length")==25;checks+=1
 page.locator('#question-bottom button',has_text='Zobacz podsumowanie').click()
 page.locator('#summary-overlay.show').wait_for(timeout=10000);checks+=1
 assert not issues,issues;checks+=1
 print('BROWSER PASS:',checks,'checks, 20 + 5, end prompt, no page errors')
 browser.close()
