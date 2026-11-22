import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {setTimeout as sleep} from 'node:timers/promises';
import {INITIAL_IDS, getContext, validateResult, mockResponse, SYSTEM_PROMPT, MIN_QUESTIONS} from './quality.mjs';
process.env.DROP_LAB_TEST='1';
const {queryGemini}=await import('./server.mjs');
let passed=0;
function check(value,msg){assert.ok(value,msg);passed++;}
const start={questions:INITIAL_IDS.map(id=>({id,status:'answered',kind:'initial',prompt:id})),answers:{
  idea_business_type:{value:'Stacjonarna / fizyczna'},idea_industry:{value:'Piekarnia'},
  idea_maturity:{value:'Mam tylko ogólny pomysł'},idea_description:{value:'Mała piekarnia, wypiek tradycyjnego chleba na miejscu'}},aiTargetCount:20};
const project=structuredClone(start);
check(getContext(project).asked===4,'4 startowe');
check(getContext(project).remaining===16,'16 do min 20');
check(SYSTEM_PROMPT.includes('ŁĄCZNIE musi być co najmniej 20'),'instrukcja minimum');
check(getContext({...project,aiTargetCount:25}).remaining===21,'partia +5');
check(getContext({...project,aiTargetCount:30}).remaining===26,'dwie partie +5');
check(getContext({...project,aiTargetCount:500}).target===80,'max 80 chroni budżet');
check(MIN_QUESTIONS===20,'minimum 20');
const badEarly={done:true,questions:[],understandingScore:99};
assert.throws(()=>validateResult(badEarly,getContext(project)),/Potrzebujemy/);passed++;
let rounds=0;
while(getContext(project).remaining){
 const c=getContext(project);
 const response=validateResult(mockResponse(c),c);
 check(response.questions.length>0 && response.questions.length<=3, 'pytania zgodne z porcją');
 for(const question of response.questions){
  project.questions.push({...question,status:'answered'});
  project.answers[question.id]={value:'Testowa odpowiedź piekarni'};
 }
 rounds++;
 if(rounds>10)throw Error('nieskończona pętla');
}
check(project.questions.length===20,'osiągnięto dokładnie 20');
check(getContext(project).remaining===0,'koniec przy 20');
project.aiTargetCount=25;
check(getContext(project).remaining===5,'po decyzji +5');
let requested=0;
while(getContext(project).remaining){
 const c=getContext(project);
 const res=validateResult(mockResponse(c),c);
 check(res.questions.length>0,'mock daje kolejne pytania');
 for(const q of res.questions){project.questions.push({...q,status:'answered'});project.answers[q.id]={value:'Kolejna odpowiedź'};}
 requested++;
 if(requested>3)throw Error('porcje +5 nie ukończone');
}
check(project.questions.length===25,'dokładnie 25 po dodatkowych');
const expectedEnd=validateResult({done:true,questions:[],understandingScore:96},getContext(project));
check(expectedEnd.done===true,'backend może zakończyć po limicie');
const invalidLong='Jak '+('bardzo '.repeat(80))+'piekarnia?';
assert.throws(()=>validateResult({done:false,questions:[{id:'bad',prompt:invalidLong}]},getContext(start)),/niepoprawnie/);passed++;
const example='Jaki produkt planujesz sprzedawać w piekarni?';
const badDuplicate={...start,questions:[...start.questions,{id:'history',prompt:example,status:'answered'}],answers:{...start.answers,history:{value:'chleb'}}};
assert.throws(()=>validateResult({done:false,questions:[{id:'again',prompt:example}]},getContext(badDuplicate)),/zbyt podobne/);passed++;
let requestUrl='', headers={};
const fake=async(url,opts)=>{requestUrl=url;headers=opts.headers;return{ok:true,async json(){return{candidates:[{content:{parts:[{text:JSON.stringify(mockResponse(getContext(start)))}]}}],usageMetadata:{promptTokenCount:500,candidatesTokenCount:110}};}}};
const answer=await queryGemini(getContext(start),{apiKey:'FAKE_UNIT_KEY',modelName:'test-model',fetchFn:fake});
check(requestUrl.includes('test-model:generateContent'),'Gemini url');
check(headers['x-goog-api-key']==='FAKE_UNIT_KEY','Gemini key header');
check(answer.usage.inputTokens===500,'usage');
check(validateResult(answer.raw,getContext(start)).questions.length===3,'Gemini mock response validated');
const child=spawn(process.execPath,['server.mjs'],{cwd:new URL('.',import.meta.url),env:{...process.env,DROP_LAB_PROVIDER:'mock',PORT:'18769',DROP_LAB_TEST:'0'},stdio:['ignore','pipe','pipe']});
try{
 let ready=false;
 for(let i=0;i<40;i++){try{const r=await fetch('http://127.0.0.1:18769/api/status');if(r.ok){ready=true;break;}}catch{}await sleep(100);}
 check(ready,'server ready');
 const r=await fetch('http://127.0.0.1:18769/api/idea/next',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({project:start})});
 check(r.ok,'API 200');const body=await r.json();
 check(body.questions.length===3,'API 3 questions');
 const capped={...start,aiTargetCount:20,questions:project.questions.slice(0,20),answers:Object.fromEntries(Object.entries(project.answers).slice(0,20))};
 const doneR=await fetch('http://127.0.0.1:18769/api/idea/next',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({project:capped})});
 check((await doneR.json()).done===true,'API done 20');
 const bad=await fetch('http://127.0.0.1:18769/api/idea/next',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});
 check(bad.status===400,'API invalid input rejected');
}finally{child.kill();}
console.log(`PASSED ${passed} testów automatycznych · bez zewnętrznych wywołań API`);
