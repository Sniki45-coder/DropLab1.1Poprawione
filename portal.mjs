const $=(s)=>document.querySelector(s);
const sections=['loading','setup','authPanel','dashboard','resetView'];
const show=(name)=>sections.forEach(x=>$('#'+x).hidden=x!==name);
const message=(t)=>{$('#authMessage').textContent=t||'';};
let supabase,config,user,authMode='signin',busy=false;
const fmt=d=>new Date(d).toLocaleString('pl-PL',{day:'numeric',month:'short',year:'numeric'});
async function api(path,opts={}){
 const {data:{session}}=await supabase.auth.getSession();
 if(!session?.access_token)throw Error('Sesja wygasła — zaloguj się ponownie.');
 const r=await fetch('/api/platform/'+path,{...opts,headers:{...opts.headers,'Authorization':'Bearer '+session.access_token,...(opts.body?{'Content-Type':'application/json'}:{})}});
 const data=await r.json().catch(()=>({}));if(!r.ok)throw Error(data.error||'Błąd połączenia z serwerem.');return data;
}
async function setup(){
 show('loading');
 try{const r=await fetch('/api/platform/config');config=await r.json();}
 catch{show('setup');$('#setupDetail').textContent='Nie można połączyć się z lokalnym serwerem.';return;}
 if(!config.enabled||!config.configured){show('setup');$('#setupDetail').textContent=config.enabled?'Serwer nie widzi wymaganych kluczy Supabase.':'Włącz DROP_LAB_PLATFORM=1 w .env i uruchom serwer ponownie.';return;}
 try{const {createClient}=await import('https://esm.sh/@supabase/supabase-js@2.49.8');supabase=createClient(config.supabaseUrl,config.supabasePublishableKey,{auth:{persistSession:true,detectSessionInUrl:true,autoRefreshToken:true}});}catch{show('setup');$('#setupDetail').textContent='Brak połączenia z biblioteką logowania. Podłącz internet i odśwież stronę.';return;}
 const {data:{session}}=await supabase.auth.getSession();user=session?.user||null;
 supabase.auth.onAuthStateChange((_event,s)=>{if(_event==='PASSWORD_RECOVERY'){show('resetView');return;}if((_event==='SIGNED_IN'||_event==='SIGNED_OUT')&&s?.user?.id!==user?.id){user=s?.user||null;setTimeout(()=>void renderSession(),0);}});
 if(location.hash.includes('type=recovery')||new URLSearchParams(location.search).get('type')==='recovery')show('resetView');
 else await renderSession();
}
async function renderSession(){
 if(!user){show('authPanel');return;}
 show('dashboard');$('#topStatus').textContent=user.email||'MY ACCOUNT';
 await refresh();
}
let projectPendingDeletion=null,deleteBusy=false;
const deleteDialog=$('#deleteDialog');
function hideDeleteDialog(){if(deleteBusy)return;deleteDialog.hidden=true;projectPendingDeletion=null;$('#deleteError').textContent='';}
function showDeleteDialog(project){
 projectPendingDeletion=project;
 $('#deleteProjectName').textContent=project.title;
 $('#deleteError').textContent='';
 deleteDialog.hidden=false;
 $('#cancelDelete').focus();
}
async function clearProjectBackups(id){
 try{localStorage.removeItem('dl_cloud_pending_'+id);localStorage.removeItem('dl_cloud_confirmed_'+id);}catch{}
 try{const req=indexedDB.open('drop_lab_recovery',1);
  req.onsuccess=()=>{const db=req.result;try{const tx=db.transaction('pending','readwrite');tx.objectStore('pending').delete(id);tx.objectStore('pending').delete('confirmed:'+id);tx.oncomplete=()=>db.close();tx.onerror=()=>db.close();}catch{db.close();}};
 }catch{}
}
$('#cancelDelete').addEventListener('click',hideDeleteDialog);
deleteDialog.addEventListener('click',e=>{if(e.target===deleteDialog)hideDeleteDialog();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!deleteDialog.hidden){e.preventDefault();hideDeleteDialog();}});
$('#confirmDelete').addEventListener('click',async()=>{
 if(!projectPendingDeletion||deleteBusy)return;
 deleteBusy=true;$('#confirmDelete').disabled=true;$('#cancelDelete').disabled=true;$('#deleteError').textContent='Usuwanie projektu…';
 const project=projectPendingDeletion;
 try{
  const result=await api('projects/'+encodeURIComponent(project.id),{method:'DELETE'});
  if(!result.deleted)throw Error('Serwer nie potwierdził usunięcia.');
  await clearProjectBackups(project.id);
  deleteBusy=false;hideDeleteDialog();await refresh();
 }catch(e){$('#deleteError').textContent='Nie udało się usunąć projektu: '+String(e.message||e);}
 finally{deleteBusy=false;$('#confirmDelete').disabled=false;$('#cancelDelete').disabled=false;}
});
async function refresh(){
 // Zawsze pokaż kredyty testowe zgodnie z konfiguracją serwera — również gdy odczyt portfela/projektów się nie uda.
 $('#devCredit').hidden=!config.localCredit;
 $('#buyCredit').textContent=config.stripeEnabled?'Kup kredyt':'Płatności w przygotowaniu';
 $('#buyCredit').disabled=!config.stripeEnabled;
 try{const [w,p]=await Promise.all([api('me'),api('projects')]);$('#balance').textContent=w.balance;$('#projectCount').textContent=p.projects.length;
 $('#adminPanel').hidden=!w.isAdmin;
 const box=$('#projects');box.replaceChildren();
 if(!p.projects.length){const empty=document.createElement('div');empty.className='empty';empty.innerHTML='<div style="font-size:30px">✧</div><strong>Jeszcze nie masz projektu</strong><p>Utwórz pierwszy biznesplan, aby zacząć pracę z DROP LAB.</p>';box.append(empty);}
 for(const x of p.projects){const btn=document.createElement('button');btn.className='project';btn.type='button';const div=document.createElement('div');const meta=document.createElement('div');meta.className='project-meta';const tag=document.createElement('span');tag.className='tag'+(x.status==='finalized'?' done':'');tag.textContent=x.status==='finalized'?'Ukończony':'W trakcie';const date=document.createElement('span');date.className='muted';date.style.fontSize='10px';date.textContent='Aktualizacja: '+fmt(x.updated_at);meta.append(tag,date);const title=document.createElement('h3');title.textContent=x.title;const desc=document.createElement('p');desc.textContent=x.status==='finalized'?'11 etapów • raport do pobrania':`Etap ${String(x.stage).padStart(2,'0')} / 11`;div.append(meta,title,desc);const action=document.createElement('span');action.className='action';action.textContent=x.status==='finalized'?'Otwórz raport ↗':'Kontynuuj ↗';btn.append(div,action);btn.addEventListener('click',()=>{window.location.href='/studio?project='+encodeURIComponent(x.id);});
 const row=document.createElement('div');row.className='project-row';row.append(btn);
 const remove=document.createElement('button');remove.type='button';remove.className='project-delete';remove.textContent='Usuń';remove.title='Usuń projekt „'+x.title+'”';remove.setAttribute('aria-label','Usuń projekt: '+x.title);
 remove.addEventListener('click',()=>showDeleteDialog(x));row.append(remove);box.append(row);}
 const ledger=$('#ledger');ledger.replaceChildren();if(!w.history.length){const p=document.createElement('p');p.className='muted';p.textContent='Brak operacji.';ledger.append(p);}else for(const x of w.history.slice(0,6)){const row=document.createElement('div');row.className='ledger-row';const span=document.createElement('span');span.textContent=x.reference?.startsWith('admin-test:')?'Kredyt testowy':x.kind==='purchase'?'Zakup kredytu':'Rozpoczęcie raportu';const strong=document.createElement('strong');strong.textContent=(x.credits>0?'+':'')+x.credits;row.append(span,strong);ledger.append(row);}
 }catch(e){alert('Nie udało się odczytać projektów: '+e.message);}
}
$('#recoverForm').addEventListener('submit',async(e)=>{
 e.preventDefault();const input=$('#newPassword');const out=$('#recoverMessage');out.textContent='Zapisywanie…';
 const {error}=await supabase.auth.updateUser({password:input.value});
 if(error){out.textContent=error.message;return;}
 out.textContent='Hasło zostało zmienione.';history.replaceState({},'',location.pathname);await renderSession();
});
$('#authForm').addEventListener('submit',async(e)=>{e.preventDefault();if(busy)return;busy=true;$('#submitAuth').disabled=true;message('');const email=$('#email').value.trim(),password=$('#password').value;try{
 if(authMode==='signin'){const {error}=await supabase.auth.signInWithPassword({email,password});if(error)throw error;user=(await supabase.auth.getUser()).data.user;await renderSession();}
 else if(authMode==='signup'){const {data,error}=await supabase.auth.signUp({email,password,options:{emailRedirectTo:location.origin+'/'}});if(error)throw error;if(data.session){user=data.user;await renderSession();}else message('Sprawdź skrzynkę e-mail i potwierdź rejestrację.');}
 else if(authMode==='reset'){const {error}=await supabase.auth.resetPasswordForEmail(email,{redirectTo:location.origin+'/'});if(error)throw error;message('Jeśli konto istnieje, wysłaliśmy wiadomość umożliwiającą reset hasła.');}
 }catch(e){message(e.message||'Nie udało się zalogować.');}finally{busy=false;$('#submitAuth').disabled=false;}});
function mode(m){authMode=m;$('#authTitle').textContent=m==='signup'?'Utwórz konto':m==='reset'?'Przypomnij hasło':'Zaloguj się';$('#authSubtitle').textContent=m==='signup'?'Twoje biznesplany, zawsze pod ręką.':m==='reset'?'Wyślemy link resetowania hasła.':'Wróć do swoich biznesplanów.';$('#password').required=m!=='reset';$('#password').hidden=m==='reset';$('#passwordLabel').hidden=m==='reset';$('#submitAuth').textContent=m==='signup'?'Zarejestruj się':m==='reset'?'Wyślij link':'Zaloguj się';$('#toggleMode').textContent=m==='signin'?'Nie masz konta? Zarejestruj się':'Masz konto? Zaloguj się';$('#resetPassword').hidden=m==='reset';message('');}
$('#toggleMode').addEventListener('click',()=>mode(authMode==='signin'?'signup':'signin'));
$('#resetPassword').addEventListener('click',()=>mode('reset'));
$('#googleLogin').addEventListener('click',async()=>{message('');const {error}=await supabase.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin+'/'}});if(error)message(error.message);});
$('#signOut').addEventListener('click',async()=>{await supabase.auth.signOut();user=null;show('authPanel');});
$('#createProject').addEventListener('click',async()=>{if(busy)return;const title=prompt('Nazwa nowego projektu (możesz ją później zmienić):','Nowy biznesplan');if(title===null)return;busy=true;$('#createProject').disabled=true;try{const data=await api('projects',{method:'POST',body:JSON.stringify({title:title||'Nowy biznesplan'})});window.location.href='/studio?project='+encodeURIComponent(data.project.id);}catch(e){alert(e.message);}finally{busy=false;$('#createProject').disabled=false;}});
let adminPendingRequest=null;
$('#adminGrantForm').addEventListener('submit',async e=>{
 e.preventDefault();
 const emails=$('#adminEmails').value.split(/[\n,;]+/).map(x=>x.trim()).filter(Boolean);
 const amount=Number($('#adminAmount').value);
 const output=$('#adminGrantResult'),button=$('#adminGrantButton');
 if(!emails.length||emails.length>25||!Number.isInteger(amount)||amount<1||amount>10){output.textContent='Podaj od 1 do 25 e-maili i liczbę kredytów 1–10.';return;}
 const fingerprint=emails.map(x=>x.toLowerCase()).sort().join('|')+'|'+amount;
 if(!adminPendingRequest||adminPendingRequest.fingerprint!==fingerprint)adminPendingRequest={fingerprint,id:crypto.randomUUID()};
 button.disabled=true;output.textContent='Przyznawanie kredytów…';
 try{
  const r=await api('admin/grant-credits',{method:'POST',body:JSON.stringify({emails,amount,requestId:adminPendingRequest.id})});
  const lines=[`Dodano kredyty: ${r.added.length}.`];
  if(r.added.length)lines.push(r.added.map(x=>`${x.email}: saldo ${x.balance}`).join(' | '));
  if(r.notFound.length)lines.push('Nie znaleziono kont: '+r.notFound.join(', ')+'. Osoby muszą najpierw się zarejestrować.');
  if(r.failed.length)lines.push('Nie udało się przyznać kredytów: '+r.failed.map(x=>x.email).join(', ')+'.');
  output.textContent=lines.join(' ');adminPendingRequest=null;
  await refresh();
 }catch(err){output.textContent=err.message+' Ponowne kliknięcie przy niezmienionych danych nie naliczy drugi raz już przyznanych kredytów.';}
 finally{button.disabled=false;}
});
$('#devCredit').addEventListener('click',async()=>{try{await api('dev-credit',{method:'POST',body:'{}'});await refresh();}catch(e){alert(e.message);}});
$('#buyCredit').addEventListener('click',async()=>{try{const result=await api('checkout',{method:'POST',body:'{}'});if(result.url)location.href=result.url;}catch(e){alert(e.message);}});
void setup();
