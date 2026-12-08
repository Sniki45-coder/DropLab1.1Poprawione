import {snapshotWithProjectMemory} from './project_memory.mjs';
// Authenticated per-project cloud autosave with revision-safe recovery.
import {shouldRecover, progressScore} from './snapshot_recovery.mjs';

export async function createCloudBridge(){
 const config=await fetch('/api/platform/config').then(r=>r.json());
 if(!config.enabled)return null;
 if(!config.configured)throw Error('Brak konfiguracji Supabase na serwerze.');
 const id=new URLSearchParams(location.search).get('project');
 if(!id||!/^[0-9a-f-]{36}$/i.test(id)){location.replace('/?view=profile');throw Error('Wybierz projekt z zakładki Moje projekty.');}
 const {createClient}=await import('https://esm.sh/@supabase/supabase-js@2.49.8');
 const sb=createClient(config.supabaseUrl,config.supabasePublishableKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}});
 const {data:{session}}=await sb.auth.getSession();
 if(!session?.access_token){location.replace('/?view=profile');throw Error('Zaloguj się, aby otworzyć projekt.');}
 const rawFetch=window.fetch.bind(window);
 async function authed(url,options={}){
  const {data:{session:s}}=await sb.auth.getSession();
  if(!s?.access_token)throw Error('Sesja wygasła. Zaloguj się ponownie.');
  const headers=new Headers(options.headers||{});
  headers.set('Authorization','Bearer '+s.access_token);
  if(url.startsWith('/api/')&&!url.startsWith('/api/platform/'))headers.set('X-Drop-Lab-Project-Id',id);
  return rawFetch(url,{...options,headers});
 }
 window.fetch=(input,options={})=>{
  const target=typeof input==='string'?input:input?.url||'';
  let url;try{url=new URL(target,location.href);}catch{return rawFetch(input,options);}
  if(url.origin===location.origin && url.pathname.startsWith('/api/') && url.pathname!=='/api/status' && !url.pathname.startsWith('/api/platform/')){
   // Flush the newest stage decisions before AI reads its server-side Project Memory.
   if(/^\/api\/(?:idea\/next|market\/analyze|model\/generate|product\/generate|brand\/generate|marketing\/generate|finance\/generate|launch\/generate|deep\/)/.test(url.pathname)){
    return (async()=>{
     if((pending||processing)&&!(await flush()))throw Error('Project changes have not been saved in Supabase; generation was stopped to avoid using stale assumptions.');
     return authed(url.pathname+url.search,options);
    })();
   }
   return authed(url.pathname+url.search,options);
  }
  return rawFetch(input,options);
 };
 async function request(endpoint,opts){const r=await authed('/api/platform/'+endpoint,opts);const body=await r.json().catch(()=>({}));if(!r.ok)throw Error(body.error||`HTTP ${r.status}`);return body;}
 const loaded=await request('projects/'+id);
 const project=loaded.project;
 if(project?.id!==id||project?.user_id&&project.user_id!==session.user?.id)throw Error('PROJECT_IDENTITY_MISMATCH');
 const storedLanguage=project.snapshot?.language==='en'?'en':project.snapshot?.language==='pl'?'pl':(()=>{try{return localStorage.getItem('dl_project_language_'+id)==='en'?'en':'pl';}catch{return 'pl';}})();
 let revision=project.revision;
 let finalized=project.status==='finalized';
 let pending=null,processing=null,timeout=null,synced=true;
 let recovering=false,storageWarning=false,conflict=false;
 const status=document.createElement('div');status.id='dl-cloud-status';status.style.cssText='display:flex;align-items:center;gap:10px;font-size:10px;color:#d6bf91;white-space:nowrap';
 const back=document.createElement('a');back.href='/?view=profile';back.textContent='← Moje projekty';back.style.cssText='color:#e4c688;text-decoration:none;font-size:11px;font-weight:700';
 const toolbar=document.createElement('div');toolbar.style.cssText='display:flex;gap:14px;align-items:center;flex-wrap:wrap';toolbar.append(back,status);
 const top=document.querySelector('.top-actions')||document.querySelector('.topbar');if(top)top.prepend(toolbar);
 const text=s=>status.textContent=s;
 text(finalized?'Zakończono · tylko odczyt':'Zapisano w chmurze');
 const pendingKey='dl_cloud_pending_'+id;
 const legacyKey='drop_lab_dev_v60_ai_isolated';
 let snapshot=(project.snapshot&&Object.keys(project.snapshot).length)?project.snapshot:null;
 const readJSON=k=>{try{return JSON.parse(localStorage.getItem(k)||'null');}catch{return null;}};
 // Larger projects (e.g. with an uploaded logo) may exceed the 5 MB localStorage quota.
 // IndexedDB is a per-project fallback; it stores only pending/unsynced snapshots.
 async function idbBackup(op,payload,key=id){
  if(typeof indexedDB==='undefined')return null;
  try{
   const db=await new Promise((resolve,reject)=>{
    const req=indexedDB.open('drop_lab_recovery',1);
    req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains('pending'))req.result.createObjectStore('pending');};
    req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
   });
   try{
    return await new Promise((resolve,reject)=>{
     const tx=db.transaction('pending',op==='read'?'readonly':'readwrite');
     const store=tx.objectStore('pending');
     let result=null;
     const req=op==='read'?store.get(key):op==='delete'?store.delete(key):store.put(payload,key);
     req.onsuccess=()=>{result=req.result??null;};
     tx.oncomplete=()=>resolve(result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);
    });
   }finally{db.close();}
  }catch{return null;}
 }
 let backupOps=Promise.resolve();
 function scheduleBackup(op,value){backupOps=backupOps.then(()=>idbBackup(op,value)).catch(()=>null);}

 // Keep the last confirmed cloud snapshot in IndexedDB as a recovery journal.
 // Pending backups survive interrupted autosaves; confirmed backups survive successful saves.
 const backup=readJSON(pendingKey)||(await idbBackup('read'));
 const confirmed=(await idbBackup('read',null,'confirmed:'+id))||readJSON('dl_cloud_confirmed_'+id);
 // A global guest-mode snapshot must never be recovered into a cloud project.
 const candidates=[backup?.snapshot,confirmed?.snapshot].filter(x=>x?.version==='2.2');
 if(snapshot){
  for(const candidate of candidates){
   if(shouldRecover(snapshot,candidate)){
    snapshot=candidate;recovering=true;
    if(!finalized)pending=structuredClone(candidate);
   }
  }
 }else if(!finalized){
  const own=backup?.snapshot||confirmed?.snapshot;
  if(own?.version==='2.2'&&Array.isArray(own.questions)){
   snapshot=own;pending=structuredClone(own);recovering=true;
  }
 }
 if(finalized&&recovering&&snapshot){
  text('Odzyskano pełniejszy raport · zapis w Supabase…');
  try{
   const restored=await request('projects/'+id+'/recover-finalized',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({revision,snapshot})});
   revision=restored.project.revision;
   text('Przywrócono zapis ukończonego raportu w chmurze');
  }catch(e){
   text('Raport odzyskany lokalnie · niepotwierdzony zapis w chmurze');
   // Keep the old copy; do not throw away the recoverable finalized report.
  }
 }
 function record(value){
  const payload={revision,savedAt:new Date().toISOString(),snapshot:value};
  try{localStorage.setItem(pendingKey,JSON.stringify(payload));storageWarning=false;return true;}
  catch{
   storageWarning=true;
   text('Duży projekt · zapis kopii awaryjnej');
   scheduleBackup('write',payload);
   return false;
  }
 }
 function clearRecord(){try{localStorage.removeItem(pendingKey);}catch{}scheduleBackup('delete');}
 function queueSave(value){
  if(finalized||conflict)return false;
  pending=structuredClone(snapshotWithProjectMemory(value));synced=false;record(pending);clearTimeout(timeout);
  if(!storageWarning)text('Niezapisane zmiany…');
  timeout=setTimeout(()=>void sync(),250);
  return true;
 }
 async function sync(){
  if(processing)return processing;
  processing=(async()=>{
   while(pending&&!finalized&&!conflict){
    const value=pending;pending=null;
    text('Zapisywanie…');
    try{
     const title=String(project.title||'Nowy biznesplan').slice(0,110);
     const stage=Math.min(11,Math.max(1,Number(value.activeStage||0)+1));
     const result=await request('projects/'+id,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({revision,snapshot:value,title,stage})});
     revision=result.project.revision;
     // Durably remember every server-confirmed stage, not only unsynced data.
     const savedSnapshot={revision,savedAt:new Date().toISOString(),snapshot:value};
     const wrote=await idbBackup('write',savedSnapshot,'confirmed:'+id);
     if(!wrote){try{localStorage.setItem('dl_cloud_confirmed_'+id,JSON.stringify(savedSnapshot));}catch{}}
     if(value.finalizedAt){
      const done=await request('projects/'+id+'/finalize',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({revision,snapshot:value})});
      finalized=done.project.status==='finalized';revision=done.project.revision;
      // Revision advanced once more during finalization.
      await idbBackup('write',{revision,savedAt:new Date().toISOString(),snapshot:value},'confirmed:'+id);
      text('Raport zakończony · tylko odczyt');
     }else text('Zapisano w chmurze');
     if(!pending)clearRecord();else record(pending);
     // Legacy global backup contains duplicated project data and exhausts browser quota.
     // Only delete it after a confirmed cloud save of the same project.
     const legacy=readJSON(legacyKey);
     if(legacy?.id && legacy.id===value.id){try{localStorage.removeItem(legacyKey);}catch{}}
     synced=!pending;
     recovering=false;
    }catch(e){
     // A newer pending snapshot must never be replaced with this older failed one.
     pending=pending||value;synced=false;
     if(/zmienił się|został ukończony|409|423/i.test(e.message)){
      conflict=true;text('Konflikt zapisu · kopia lokalna zabezpieczona');
      alert('Projekt zmienił się w innej karcie lub został ukończony. Kopia niezapisanych zmian pozostała w tej przeglądarce. Nie generuj ponownie — wróć do Moich projektów.');
     }else{
      text('Nie zapisano w chmurze · ponów zapis');
     }
     record(pending);break;
    }
   }
  })();
  try{await processing;}finally{processing=null;}
  return synced;
 }
 async function flush(){clearTimeout(timeout);await sync();await backupOps;return synced&&!pending&&!conflict;}
 // Creating a fresh project is a separate, authenticated operation (cost: 1 credit).
 // The finished project is never deleted or overwritten by this operation.
 let nextCreation=null;
 async function createNewProject(title='Nowy biznesplan'){
  if(!finalized)throw Error('Zanim zaczniesz kolejny projekt, zakończ zapis bieżącego raportu.');
  const name=String(title||'Nowy biznesplan').slice(0,110);
  if(!nextCreation||nextCreation.title!==name)nextCreation={title:name,id:crypto.randomUUID()};
  const result=await request('projects',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({title:name,language:storedLanguage,requestId:nextCreation.id})});
  if(!result.project?.id)throw Error('Serwer nie zwrócił identyfikatora nowego projektu.');
  nextCreation=null;return result.project;
 }
 // Save explicitly before leaving the studio; no synchronous network request is assumed.
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')void flush();});
 window.addEventListener('online',()=>{if(pending&&!finalized&&!conflict)void flush();});
 window.addEventListener('beforeunload',e=>{if(pending&&!finalized){void flush();e.preventDefault();e.returnValue='';}});
 // No background task promise on page unload: the per-project backup is what ensures recovery.
 if(pending&&!finalized){text('Odzyskano lokalnie niezapisany postęp · synchronizacja…');setTimeout(()=>void sync(),0);}
 return {id,title:project.title,projectLanguage:storedLanguage,revision:()=>revision,finalized:()=>finalized,snapshot,queueSave,flush,createNewProject,synced:()=>synced&&!pending&&!conflict,recovered:()=>recovering,debugProgress:()=>progressScore(snapshot)};
}
