/** v5.26.68: Final Judge checkpoint store. The process-memory cache stays first; with
 * DROP_LAB_FINAL_CHECKPOINT_DB=1 (after supabase/008_final_checkpoint.sql) every checkpoint is
 * also written to Supabase, so an export interrupted by a restart or failure resumes from
 * the saved review state. A database error never fails the export (memory still works). */
import {createHash} from 'node:crypto';
export const checkpointKeyHash=key=>createHash('sha256').update(String(key)).digest('hex');
export class FinalCheckpointStore{
 constructor({memory,rpc,enabled=false,log=console}){this.memory=memory;this.rpc=rpc;this.enabled=!!enabled&&typeof rpc==='function';this.log=log;this.pending=new Map();this.running=new Map();}
 async get({key,user,project,revision}){
  const local=this.memory.get(key);if(local)return local;
  if(!this.enabled)return null;
  try{
   const state=await this.rpc('dl_final_checkpoint_get',{p_user:user,p_project:project,p_revision:revision,p_key:checkpointKeyHash(key)});
   if(state&&typeof state==='object'&&!Array.isArray(state)&&Number.isInteger(state.version)){this.memory.put(key,state);this.log.info('[DROP LAB FINAL CHECKPOINT RESTORED]',JSON.stringify({projectId:project,revision,version:state.version}));return state;}
  }catch(e){this.log.warn('[DROP LAB FINAL CHECKPOINT READ FAILED]',JSON.stringify({projectId:project,code:String(e?.code||e?.message||e).slice(0,120)}));}
  return null;
 }
 // Synchronous for the judge; database writes are serialized per key and only the
 // newest pending state is written (older intermediate states are skipped).
 put({key,user,project,revision,token},state){
  this.memory.put(key,state);
  if(!this.enabled)return;
  this.pending.set(key,{args:{p_user:user,p_project:project,p_revision:revision,p_token:token,p_key:checkpointKeyHash(key)},state:structuredClone(state)});
  if(!this.running.has(key))this.running.set(key,this.#flush(key));
 }
 async #flush(key){
  try{
   while(this.pending.has(key)){
    const {args,state}=this.pending.get(key);this.pending.delete(key);
    try{const ok=await this.rpc('dl_final_checkpoint_put',{...args,p_state:state});if(ok!==true)this.log.warn('[DROP LAB FINAL CHECKPOINT NOT SAVED]',JSON.stringify({projectId:args.p_project}));}
    catch(e){this.log.warn('[DROP LAB FINAL CHECKPOINT WRITE FAILED]',JSON.stringify({projectId:args.p_project,code:String(e?.code||e?.message||e).slice(0,120)}));}
   }
  }finally{this.running.delete(key);}
 }
 /** Wait for queued writes (call before the lease is released). */
 async idle(key){while(this.running.has(key))await this.running.get(key);}
 async delete({key,user,project}){
  this.pending.delete(key);await this.idle(key);this.memory.delete(key);
  if(!this.enabled)return;
  try{await this.rpc('dl_final_checkpoint_delete',{p_user:user,p_project:project});}
  catch(e){this.log.warn('[DROP LAB FINAL CHECKPOINT DELETE FAILED]',JSON.stringify({projectId:project,code:String(e?.code||e?.message||e).slice(0,120)}));}
 }
}
