/** DROP LAB v5.26.25 — Burlington judge JSON regression.
 * All model/provider responses are controlled fixtures; no real API calls.
 */
import assert from 'node:assert/strict';
import {chooseWinner,geminiGeneric,isJudgeFormatError,GEMINI_JUDGE_RESPONSE_SCHEMA} from './comparative_ai.mjs';
import {queryGroqJudge} from './groq_judge.mjs';

let tests=0;
async function test(label,fn){await fn();console.log('PASS',++tests,label);}
const accepted={winner:'A',decision:'accept',critical:false,reason:'Evidence checked and consistent.',corrections:[]};
const base={stage:'model',context:{language:'en',currency:'USD',confirmedStartupBudget:{amount:1200,currency:'USD'}},A:{headline:'Solo camera repair studio',summary:'No unsupported claims.'},B:null};
const invalidBurlington=(pos=1048)=>new SyntaxError(`Expected ',' or ']' after array element in JSON at position ${pos} (line 16 column 6)`);

await test('Burlington stage 3 recovers from native JSON.parse SyntaxError without regenerating model',async()=>{
 let calls=0;
 const result=await chooseWinner({...base,judge:async()=>{calls++;if(calls===1)throw invalidBurlington();return {...accepted,_judgeProvider:'gemini-fallback'};}});
 assert.equal(calls,2);assert.equal(result.judgeVerified,true);assert.equal(result.judgeProvider,'gemini-fallback');assert.equal(result.decision,'accept');
});
await test('Burlington stage 2 uses identical bounded JSON recovery',async()=>{
 let calls=0;const result=await chooseWinner({...base,stage:'market',judge:async()=>{calls++;if(calls===1)throw invalidBurlington(879);return accepted;}});
 assert.equal(calls,2);assert.equal(result.judgeVerified,true);
});
await test('Two malformed judge responses never produce approval',async()=>{
 let calls=0;
 const result=await chooseWinner({...base,judge:async()=>{calls++;throw invalidBurlington();}});
 assert.equal(calls,2);assert.equal(result.judgeVerified,false);assert.match(result.reason,/expected|independent judge unavailable/i);
});
await test('Quota and billing errors are not retried as JSON errors',async()=>{
 let calls=0;const result=await chooseWinner({...base,judge:async()=>{calls++;const e=Error('Groq HTTP 429');e.status=429;e.provider='groq';throw e;}});
 assert.equal(calls,1);assert.equal(result.judgeVerified,false);
});
await test('A judge rejection is preserved, not reinterpreted as a formatting error',async()=>{
 let calls=0;const result=await chooseWinner({...base,judge:async()=>{calls++;return{...accepted,decision:'revise',critical:true,reason:'Price conflict',corrections:[{path:'summary',issue:'Unverified financial claim',evidence:'Client answers'}]};}});
 assert.equal(calls,1);assert.equal(result.judgeVerified,true);assert.equal(result.decision,'revise');assert.equal(result.critical,true);
});
await test('Malformed correction entries cannot be silently ignored',async()=>{
 let calls=0;const result=await chooseWinner({...base,judge:async()=>{calls++;return{...accepted,decision:'revise',corrections:[{path:'summary',issue:'',evidence:'Client answers'}]};}});
 assert.equal(calls,2);assert.equal(result.judgeVerified,false);
});
const geminiResponse=(text,finishReason='STOP')=>({ok:true,status:200,json:async()=>({candidates:[{finishReason,content:{parts:[{text}]}}]})});
await test('Gemini judge uses structured response schema, low thinking, and separate output budget',async()=>{
 let config=null;
 const response=await geminiGeneric({apiKey:'fixture',model:'gemini-3-flash-preview',system:'independent judge',prompt:'evaluate',judgeMode:true,fetchFn:async(_url,options)=>{config=JSON.parse(options.body).generationConfig;return geminiResponse(JSON.stringify(accepted));}});
 assert.equal(response.decision,'accept');assert.equal(config.maxOutputTokens,12000);assert.equal(config.responseMimeType,'application/json');assert.deepEqual(config.responseSchema,GEMINI_JUDGE_RESPONSE_SCHEMA);assert.equal(config.thinkingConfig.thinkingLevel,'low');
});
await test('Non-judge Gemini producer remains unchanged',async()=>{
 let config;
 await geminiGeneric({apiKey:'fixture',model:'gemini-3-flash-preview',system:'producer',prompt:'answer',fetchFn:async(_url,options)=>{config=JSON.parse(options.body).generationConfig;return geminiResponse('{"ok":true}');}});
 assert.equal(config.maxOutputTokens,7000);assert.equal('responseSchema' in config,false);assert.equal('thinkingConfig' in config,false);
});
await test('Gemini MAX_TOKENS has dedicated diagnostics and no attempt to parse truncated JSON',async()=>{
 await assert.rejects(geminiGeneric({apiKey:'fixture',model:'gemini-3-flash-preview',system:'judge',prompt:'check',judgeMode:true,fetchFn:async()=>geminiResponse('{"winner":"A","reason":', 'MAX_TOKENS')}),e=>e.code==='JUDGE_MAX_TOKENS'&&e.provider==='gemini'&&e.finishReason==='MAX_TOKENS');
});
await test('Gemini malformed JSON is tagged with provider, without dumping model content',async()=>{
 await assert.rejects(geminiGeneric({apiKey:'fixture',model:'gemini-3-flash-preview',system:'judge',prompt:'check',judgeMode:true,fetchFn:async()=>geminiResponse('{"winner":"A","corrections":[{"path":"x"} BOOM SECRET')}),e=>e.code==='JUDGE_INVALID_JSON'&&e.provider==='gemini'&&!e.message.includes('BOOM SECRET'));
});
await test('Groq broken JSON has independent provider diagnostics',async()=>{
 await assert.rejects(queryGroqJudge({apiKey:'fixture',system:'judge',prompt:'check',rateMinGapMs:0,fetchFn:async()=>({ok:true,json:async()=>({choices:[{finish_reason:'stop',message:{content:'{broken JSON'}}]})})}),e=>e.code==='JUDGE_INVALID_JSON'&&e.provider==='groq');
});
await test('Provider error classification does not mistake HTTP 400 for malformed verdict',()=>{
 assert.equal(isJudgeFormatError(invalidBurlington()),true);
 assert.equal(isJudgeFormatError({code:'JUDGE_INVALID_JSON',message:'format error'}),true);
 assert.equal(isJudgeFormatError({status:400,message:'HTTP 400 schema unsupported'}),false);
 assert.equal(isJudgeFormatError({status:402,message:'HTTP 402 no credits'}),false);
 assert.equal(isJudgeFormatError({message:'Groq HTTP 429'}),false);
});
console.log('BURLINGTON JUDGE JSON:',tests,'tests passed');
