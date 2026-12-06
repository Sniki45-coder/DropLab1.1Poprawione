/** DROP LAB v4.5 — independent judge via GroqCloud. Server-side only. */
const DEFAULT_GROQ_JUDGE_MODEL = 'openai/gpt-oss-120b';
export {DEFAULT_GROQ_JUDGE_MODEL};
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const verdictSchema={
 type:'object',
 properties:{winner:{type:'string',enum:['A','B']},decision:{type:'string',enum:['accept','revise','reject']},reason:{type:'string'},critical:{type:'boolean'},corrections:{type:'array',items:{type:'object',properties:{path:{type:'string'},issue:{type:'string'},evidence:{type:'string'}},required:['path','issue','evidence'],additionalProperties:false}}},
 required:['winner','decision','reason','critical','corrections'],
 additionalProperties:false
};
export async function queryGroqJudge({apiKey,model=DEFAULT_GROQ_JUDGE_MODEL,system,prompt,fetchFn=fetch,reserveRetry=()=>false,delay=wait,timeoutMs=80000}={}){
 if(!apiKey)throw Error('Groq: brak GROQ_API_KEY.');
 if(!model)throw Error('Groq: brak GROQ_JUDGE_MODEL.');
 let previous;
 for(let i=0;i<3;i++){
  const ctrl=new AbortController();const timer=setTimeout(()=>ctrl.abort(),timeoutMs);
  try{
   const payload=JSON.stringify({model,messages:[{role:'system',content:system},{role:'user',content:prompt}],
     response_format:{type:'json_schema',json_schema:{name:'drop_lab_judge',strict:true,schema:verdictSchema}},
     reasoning_effort:'low',max_completion_tokens:2000});
   const response=await fetchFn('https://api.groq.com/openai/v1/chat/completions',{
    method:'POST',signal:ctrl.signal,
    headers:{'Content-Type':'application/json','Authorization':`Bearer ${apiKey}`},
    body:payload
   });
   const raw=await response.json().catch(()=>({}));
   if(!response.ok){if(response.status===413)console.warn('[DROP LAB judge 413] provider=groq requestBytes='+Buffer.byteLength(payload,'utf8'));const e=Error(`Groq HTTP ${response.status}`);e.status=response.status;throw e;}
   const content=raw?.choices?.[0]?.message?.content;
   let parsed;try{parsed=JSON.parse(content||'');}catch{throw Error('Groq: nieprawidłowy JSON sędziego.');}
   if(!['A','B'].includes(parsed?.winner)||typeof parsed.reason!=='string'||!parsed.reason.trim())throw Error('Groq: niepoprawny werdykt.');
   return {...parsed,reason:parsed.reason.slice(0,300),_judgeProvider:'groq',_judgeModel:model};
  }catch(e){
   previous=e;
   const retryable=[502,503,504].includes(e?.status)||e?.name==='AbortError';
   if(i===2||!retryable||!reserveRetry())throw e;
   await delay(i===0?850:1800);
  }finally{clearTimeout(timer);}
 }
 throw previous||Error('Groq: brak odpowiedzi.');
}
