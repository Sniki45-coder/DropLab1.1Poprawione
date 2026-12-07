import assert from 'node:assert/strict';
import {getContext,validateResult,INITIAL_IDS} from './quality.mjs';
import {superviseIdeaBatch,superviseStructuredStage} from './supervision_engine.mjs';
import {readFileSync} from 'node:fs';
const ids=[...INITIAL_IDS,'starting_budget',...Array.from({length:12},(_,i)=>'detail_'+i)];
const values=['Local service','Textile repair','Planning','Mend wool sweaters in Eugene','600 USD',...Array.from({length:12},(_,i)=>`Confirmed detail ${i}`)];
const questions=ids.map((id,i)=>({id,prompt:i===5?'How many repair hours can you work each week?':`Question for ${id}?`,status:'answered'}));
const answers=Object.fromEntries(ids.map((id,i)=>[id,{value:values[i]}]));
const project={questions,answers,language:'en',aiTargetCount:20,budgetRequired:true};
const context=getContext(project);
const review=async()=>({judgeVerified:true,decision:'accept',critical:false,judgeProvider:'test'});
const done={done:true,questions:[],understandingScore:82,explanation:'Sufficient information to plan; unknowns remain conditional.'};
assert.equal(context.asked,17);assert.equal(context.remaining,3);
const approved=await superviseIdeaBatch({context,produce:async()=>validateResult(done,context),review});
assert.equal(approved.done,true);assert.equal(approved.review.judgeVerified,true);
await assert.rejects(superviseIdeaBatch({context,produce:async()=>validateResult(done,context),review:async()=>({judgeVerified:false,reason:'Unavailable'})}),/unavailable/);
assert.throws(()=>validateResult(done,{...context,answers:{...context.answers,starting_budget:'unknown'}}),/budget/);
assert.throws(()=>validateResult(done,{...context,questions:context.questions.map((q,i)=>i===8?{...q,status:'open'}:q)}),/required answers/);
assert.throws(()=>validateResult({done:false,questions:[]},context),/explicitly mark/);
assert.throws(()=>validateResult({done:true,questions:[{}]},context),/empty questions/);
const repeated={prompt:'How many repair hours can you work each week?',type:'open'};
const useful={prompt:'Which methods of returning repaired garments are feasible?',type:'open'};
const partial=validateResult({done:false,questions:[repeated,useful]},context);
assert.equal(partial.questions.length,1);assert.equal(partial.questions[0].prompt,useful.prompt);
assert.throws(()=>validateResult({done:false,questions:[repeated]},context),e=>e.code==='IDEA_DUPLICATE_QUESTION');
assert.equal(getContext({...project,aiTargetCount:22}).remaining,5);
let calls=0;const feedback=[];
const recovered=await superviseIdeaBatch({context,produce:async f=>{feedback.push(f);if(++calls<=3)throw Object.assign(Error('Invalid JSON'),{code:'TEST_INVALID_JSON'});return validateResult(done,context);},review});
assert.equal(calls,4);assert.equal(recovered.done,true);assert.match(feedback[2],/Simplify/);assert.match(feedback[3],/fresh minimal/);
calls=0;await assert.rejects(superviseIdeaBatch({context,produce:async()=>{calls++;throw Object.assign(Error('Persistent format failure'),{code:'TEST_INVALID_JSON'});},review}),e=>e.code==='TEST_INVALID_JSON'&&/Persistent format failure/.test(e.message));assert.equal(calls,5);
calls=0;await assert.rejects(superviseIdeaBatch({context,produce:async()=>{calls++;throw Object.assign(Error('HTTP 403'),{code:'GEMINI_HTTP_403'});},review}),e=>e.code==='GEMINI_HTTP_403');assert.equal(calls,1);
let judgeCalls=0;calls=0;await assert.rejects(superviseStructuredStage({stage:'idea',context,produce:async()=>({report:{questions:[{prompt:`New question ${++calls}?`}],done:false}}),validate:()=>{},review:async()=>{judgeCalls++;return {judgeVerified:true,decision:'revise',critical:true,reason:'Critical unresolved problem'};}}),/did not approve/);assert.equal(judgeCalls,3);
const ui=readFileSync(new URL('./index.html',import.meta.url),'utf8');assert.match(ui,/function ideaQuestionTargetReached\(\)\{return data\.aiQuestionFinished===true\|\|/);assert.match(ui,/data\.aiQuestionFinished=response\.done===true&&!response\.questions\.length/);assert.match(ui,/if\(changed\|\|changeStatus\)\{data\.aiQuestionFinished=false/);
console.log('PASS v35: early finish (17 answers), mandatory budget, independent acceptance, partial duplicate filtering, extra batch limit, bounded recovery, billing stop, critical rejection, UI wiring.');
// Exercise actual /api/idea/next handler with simulated Gemini and Cerebras.
Object.assign(process.env,{DROP_LAB_TEST:'1',DROP_LAB_PLATFORM:'0',DROP_LAB_PUBLIC:'0',RENDER:'false',NODE_ENV:'test',DROP_LAB_PROVIDER:'gemini',GEMINI_API_KEY:'fixture',DROP_LAB_JUDGE_PROVIDER:'cerebras',CEREBRAS_API_KEY:'fixture',DROP_LAB_MAX_CALLS:'200'});
const nativeFetch=globalThis.fetch;let httpProducer=0,httpJudge=0;
globalThis.fetch=async(url,options)=>{
 if(String(url).startsWith('https://generativelanguage.googleapis.com/')){httpProducer++;return Response.json({candidates:[{content:{parts:[{text:httpProducer<=2?'{broken':JSON.stringify(done)}]},finishReason:'STOP'}],usageMetadata:{promptTokenCount:123,candidatesTokenCount:45}});}
 if(String(url).startsWith('https://api.cerebras.ai/')){httpJudge++;return Response.json({choices:[{finish_reason:'stop',message:{content:JSON.stringify({winner:'A',decision:'accept',critical:false,reason:'Synthetic independent acceptance',corrections:[]})}}]});}
 if(!String(url).startsWith('http://127.0.0.1:'))throw Error('Unexpected network request');return nativeFetch(url,options);
};
const {server}=await import('./server.mjs');await new Promise(r=>server.listen(0,'127.0.0.1',r));
try{
 const r=await nativeFetch(`http://127.0.0.1:${server.address().port}/api/idea/next`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({project})});
 const result=await r.json();assert.equal(r.status,200,JSON.stringify(result));assert.equal(result.done,true);assert.equal(result.review.judgeProvider,'cerebras');assert.equal(httpProducer,3);assert.equal(httpJudge,1);
 console.log('PASS HTTP: two malformed producer replies, successful adaptive completion at 17 answers, exactly one simulated Cerebras approval.');
}finally{globalThis.fetch=nativeFetch;await new Promise(r=>server.close(r));}
