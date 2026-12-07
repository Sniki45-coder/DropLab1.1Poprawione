/** Actual HTTP server route /api/model/generate with mocked external AI calls.
 * It verifies the complete stage-3 path that caused Madison's undefined.amount.
 * No internet, no real provider credits, no browser automation needed. */
import assert from 'node:assert/strict';
const nativeFetch=globalThis.fetch;
process.env.DROP_LAB_TEST='1';
process.env.DROP_LAB_PLATFORM='0';
process.env.DROP_LAB_PUBLIC='0';
process.env.RENDER='false';
process.env.NODE_ENV='test';
process.env.DROP_LAB_PROVIDER='gemini';
process.env.GEMINI_API_KEY='test-only-placeholder-not-a-credential';
process.env.DROP_LAB_JUDGE_PROVIDER='gemini';
process.env.DROP_LAB_MAX_CALLS='200';
const makeRaw=()=>({recommended:'minimal',reason:'The minimal model keeps fixed costs and unconfirmed resources clearly separated, consistent with customer funding.',assumptions:['Availability of insurance and necessary equipment needs verification.'],variants:Object.fromEntries(['minimal','standard','ambitious'].map((key,i)=>[key,{revenue:`Customers pay for ceramic repairs after quote acceptance, depending on actual service requests and availability ${i}.`,pricing:`Prices use measured time and material costs, with no guaranteed income or market rates ${i}.`,costs:`${['Work on demand with essential safety equipment','Add optional workshop hours and more tools after demand evidence','Expand workshop operations only after extra capital and confirmed contracts'][i]}.`,channels:`${['Direct local enquiries and referrals','Direct enquiries plus an online portfolio and email enquiries','Online booking after confirmed additional personnel and site capacity'][i]}.`,operations:`${['Handle one repair at a time and document the condition','Use tracked work orders and appointment windows','Coordinate multiple independent bookings when new capacity exists'][i]}.`,resources:`${['Founder-only time with unconfirmed workshop access','Founder plus conditional additional tools','Additional insured staff and larger premises after funding'][i]}.`}]))});
let producerCalls=0,judgeCalls=0;
globalThis.fetch=async (url,options)=>{
 if(!String(url).startsWith('https://generativelanguage.googleapis.com/'))return nativeFetch(url,options);
 const payload=JSON.parse(options.body),system=String(payload.systemInstruction?.parts?.[0]?.text||'');
 const producer=system.includes('ETAP 03 BUSINESS MODEL');
 const data=producer?(producerCalls++,makeRaw()):(judgeCalls++,{winner:'A',decision:'accept',critical:false,reason:'The customer has 1500 USD budget and must preserve a 500 USD reserve; no foreign currency.',corrections:[]});
 return new Response(JSON.stringify({candidates:[{content:{parts:[{text:JSON.stringify(data)}]},finishReason:'STOP'}],usageMetadata:{promptTokenCount:200,candidatesTokenCount:300}}),{status:200,headers:{'Content-Type':'application/json'}});
};
const {server}=await import('./server.mjs');
await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
const root=`http://127.0.0.1:${server.address().port}`;
try{
 const answers={idea_business_type:{value:'Local physical ceramics workshop',informationStatus:'confirmed'},idea_industry:{value:'Ceramic repair',informationStatus:'confirmed'},idea_maturity:{value:'Planning, not launched',informationStatus:'confirmed'},idea_description:{value:'A small ceramic repair service in Madison, Wisconsin',informationStatus:'confirmed'},starting_budget:{value:'1500 USD',informationStatus:'confirmed'},cash_reserve:{value:'500 USD protected cash reserve',informationStatus:'confirmed'}};
 const input={language:'en',project:{businessCountry:'United States',answers},market:{approved:true,region:'Madison, Wisconsin, United States',scope:'local',report:{research:{summary:'Local providers may offer ceramic repair.'},customer:{summary:'Residents request repair quotations.'},opportunity:{summary:'Demand needs verification.'}}},assets:'No owned premises confirmed',budget:'1500 USD',team:'solo'};
 const result=await nativeFetch(root+'/api/model/generate',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input)});
 const json=await result.json();
 assert.equal(result.status,200,JSON.stringify(json));
 assert.equal(json.report.recommended,'minimal');
 assert.equal(json.review.judgeVerified,true);
 assert.equal(json.review.decision,'accept');
 assert.equal(producerCalls,1);
 assert.equal(judgeCalls,1);
 console.log('PASS HTTP stage 3 full route: customer budget, model producer, independent judge, validated report; no undefined.amount.');
}finally{
 globalThis.fetch=nativeFetch;
 await new Promise(resolve=>server.close(resolve));
}
