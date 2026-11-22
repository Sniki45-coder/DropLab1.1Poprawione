from pathlib import Path
import os, subprocess, json, urllib.request, time, fitz
ROOT=Path(__file__).parent
PORT=8869
project={
 'meta':{'name':'Holenderskie Rowery u Tomasza','region':'Hrubieszów','generatedAt':'2026-11-22T15:00:00.000Z'},
 'idea':{'questions':[{'id':'idea_description','prompt':'Opisz pomysł'}], 'answers':{'idea_description':{'value':'Sklep rowerowy i serwis pogwarancyjny'}}},
 'market':{},'model':{'sections':{'revenue':'Sprzedaż rowerów'},'selected':'minimal'},
 'product':{'draft':{'name':'Rowery holenderskie'}},'brand':{'name':'Holenderskie Rowery u Tomasza'},
 'marketing':{'plan':{}},'finance':{'plan':{}},'launch':{'plan':{}}
}
proc=subprocess.Popen(['node','server.mjs'],cwd=ROOT,env={**os.environ,'PORT':str(PORT),'DROP_LAB_PROVIDER':'mock'},stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
try:
 for _ in range(60):
  if proc.poll() is not None:raise RuntimeError('Server exited')
  try:
   with urllib.request.urlopen(f'http://127.0.0.1:{PORT}/api/status', timeout=.7) as r:
    assert r.status==200
   break
  except Exception:time.sleep(.1)
 else:raise RuntimeError('Server failed to start')
 req=urllib.request.Request(f'http://127.0.0.1:{PORT}/api/report/pdf',method='POST',data=json.dumps({'project':project},ensure_ascii=False).encode(),headers={'Content-Type':'application/json','Origin':f'http://127.0.0.1:{PORT}'})
 with urllib.request.urlopen(req,timeout=45) as r:
  data=r.read(); assert r.status==200;assert r.headers.get_content_type()=='application/pdf'
  assert 'attachment' in r.headers['Content-Disposition']
  assert data[:5]==b'%PDF-' and b'%%EOF' in data[-1024:]
 path=Path('/mnt/data/DROP_LAB_v80_HTTP_TEST.pdf');path.write_bytes(data)
 doc=fitz.open(path)
 txt='\n'.join(p.get_text() for p in doc)
 assert len(doc)>=10
 assert 'Holenderskie Rowery u Tomasza' in txt
 for phrase in ['IDEA DISCOVERY','BUSINESS LAUNCH','MARKETING STRATEGY','FINANCIAL PLANNING']:
  assert phrase in txt,phrase
 assert 'file links are blocked' not in txt
 assert abs(doc[0].rect.width-595)<2 and abs(doc[0].rect.height-842)<2
 print(f'PASS direct PDF HTTP endpoint, {len(doc)} pages, {len(data)} bytes, PDF/A4 text valid')
 doc.close()
finally:
 proc.terminate()
 try:proc.wait(timeout=3)
 except subprocess.TimeoutExpired:proc.kill()
