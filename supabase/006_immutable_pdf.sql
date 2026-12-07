-- v5.26.33. Apply after 005. Private bytea keeps PDF, accepted snapshot and audit state atomic.
begin;
create table if not exists public.dl_final_pdfs (
 project_id uuid primary key references public.dl_projects(id) on delete cascade,
 revision integer not null,
 pdf bytea not null check(octet_length(pdf) between 10 and 8388608),
 sha256 text not null check(sha256 ~ '^[0-9a-f]{64}$'),
 verdict jsonb not null,
 created_at timestamptz not null default now()
);
alter table public.dl_final_pdfs enable row level security;
revoke all on public.dl_final_pdfs from public,anon,authenticated,service_role;
create or replace function public.dl_get_final_pdf(p_user uuid,p_project uuid)
returns jsonb language sql security definer set search_path=public,pg_temp as $$
 select jsonb_build_object('pdf',encode(f.pdf,'base64'),'sha256',f.sha256,'bytes',octet_length(f.pdf))
 from public.dl_final_pdfs f join public.dl_projects p on p.id=f.project_id
 where p.id=p_project and p.user_id=p_user and p.status='finalized' and p.revision=f.revision;
$$;
create or replace function public.dl_commit_final_pdf(p_user uuid,p_project uuid,p_revision integer,p_token uuid,p_snapshot jsonb,p_pdf text,p_sha256 text,p_verdict jsonb)
returns boolean language plpgsql security definer set search_path=public,pg_temp as $$
declare v_pdf bytea; v_revision integer;
begin
 if p_pdf is null or length(p_pdf)>11184812 or p_verdict is null or p_verdict->>'version' is distinct from '1' or p_verdict->>'approved' is distinct from 'true' or p_verdict->>'decision' is distinct from 'accept' or p_verdict->'issues' is distinct from '[]'::jsonb then return false; end if;
 v_pdf:=decode(p_pdf,'base64');
 if octet_length(v_pdf) not between 10 and 8388608 or substring(v_pdf from 1 for 5)<>convert_to('%PDF-','UTF8') or encode(sha256(v_pdf),'hex') is distinct from p_sha256 then return false;end if;
 perform 1 from public.dl_ai_jobs where project_id=p_project and route='/api/report/final-judge' and status='running' and lease_token=p_token and lease_until>clock_timestamp() for update;
 if not found then return false;end if;
 perform 1 from public.dl_projects where id=p_project and user_id=p_user and status='finalized' and revision=p_revision for update;
 if not found or exists(select 1 from public.dl_final_pdfs where project_id=p_project) then return false;end if;
 update public.dl_projects set snapshot=p_snapshot,revision=revision+1,updated_at=clock_timestamp()
 where id=p_project and user_id=p_user and revision=p_revision and status='finalized'
 and jsonb_typeof(p_snapshot)='object' and pg_column_size(p_snapshot)<=4000000
 and snapshot->'answers' is not distinct from p_snapshot->'answers'
 and snapshot->'language' is not distinct from p_snapshot->'language'
 and snapshot->'financialPlanning' is not distinct from p_snapshot->'financialPlanning'
 returning revision into v_revision;
 if not found then return false;end if;
 insert into public.dl_final_pdfs(project_id,revision,pdf,sha256,verdict) values(p_project,v_revision,v_pdf,p_sha256,p_verdict);
 update public.dl_ai_jobs set status='complete',response_payload=p_verdict,last_http_status=200,lease_token=null,lease_until=null,repeated=0,last_error_fingerprint=null,next_retry_after=null,updated_at=clock_timestamp() where project_id=p_project and route='/api/report/final-judge';
 return true;
end $$;
-- Prevent recovery/older code from modifying the snapshot of an issued report.
create or replace function public.dl_lock_issued_snapshot() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if exists(select 1 from public.dl_final_pdfs where project_id=old.id) and (new.snapshot is distinct from old.snapshot or new.revision is distinct from old.revision or new.status is distinct from old.status) then raise exception 'ISSUED_REPORT_IMMUTABLE';end if;
 return new;
end $$;
drop trigger if exists dl_lock_issued_snapshot on public.dl_projects;
create trigger dl_lock_issued_snapshot before update on public.dl_projects for each row execute function public.dl_lock_issued_snapshot();
revoke all on function public.dl_get_final_pdf(uuid,uuid),public.dl_commit_final_pdf(uuid,uuid,integer,uuid,jsonb,text,text,jsonb),public.dl_lock_issued_snapshot() from public,anon,authenticated;
grant execute on function public.dl_get_final_pdf(uuid,uuid),public.dl_commit_final_pdf(uuid,uuid,integer,uuid,jsonb,text,text,jsonb) to service_role;
-- Durable idempotency key for each explicit creation intent; keep even after deletion.
create table if not exists public.dl_project_creation_requests (
 user_id uuid not null references auth.users(id) on delete cascade,
 request_id uuid not null, project_id uuid not null, title text not null, language text not null,
 primary key(user_id,request_id)
);
alter table public.dl_project_creation_requests enable row level security;
revoke all on public.dl_project_creation_requests from public,anon,authenticated,service_role;
create or replace function public.dl_create_project_once(p_user uuid,p_title text,p_language text,p_request uuid)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare v_request public.dl_project_creation_requests; v_project public.dl_projects; v_created jsonb; v_title text;
begin
 if p_user is null or p_request is null or p_language is null or p_language not in ('pl','en') then raise exception 'INVALID_CREATION_REQUEST';end if;
 v_title:=left(coalesce(nullif(trim(p_title),''),'Nowy biznesplan'),110);
 insert into public.dl_wallets(user_id) values(p_user) on conflict do nothing;
 perform 1 from public.dl_wallets where user_id=p_user for update;
 select * into v_request from public.dl_project_creation_requests where user_id=p_user and request_id=p_request;
 if found then
  if v_request.title<>v_title or v_request.language<>p_language then raise exception 'CREATION_REQUEST_MISMATCH';end if;
  select * into v_project from public.dl_projects where id=v_request.project_id and user_id=p_user;
  if not found then raise exception 'CREATION_PROJECT_DELETED';end if;
 else
  v_created:=public.dl_create_project(p_user,v_title);
  update public.dl_projects set snapshot=jsonb_build_object('language',p_language),revision=revision+1 where id=(v_created->>'id')::uuid and user_id=p_user returning * into v_project;
  insert into public.dl_project_creation_requests(user_id,request_id,project_id,title,language) values(p_user,p_request,v_project.id,v_title,p_language);
 end if;
 return jsonb_build_object('id',v_project.id,'title',v_project.title,'status',v_project.status,'stage',v_project.stage,'revision',v_project.revision,'language',p_language);
end $$;
revoke all on function public.dl_create_project_once(uuid,text,text,uuid) from public,anon,authenticated;
grant execute on function public.dl_create_project_once(uuid,text,text,uuid) to service_role;
-- Preserve the existing function grants. Final-review budget is per fingerprint, not a global customer limit.
create or replace function public.dl_ai_job_begin(
 p_user uuid,p_project uuid,p_route text,p_fingerprint text,p_token uuid,p_lease_seconds integer default 600
) returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare v public.dl_ai_jobs; v_now timestamptz:=clock_timestamp(); v_stale boolean;
begin
 if p_user is null or p_project is null or p_token is null or p_route not in (
  '/api/idea/next','/api/market/analyze','/api/model/generate','/api/product/generate',
  '/api/brand/generate','/api/marketing/generate','/api/finance/generate',
  '/api/launch/generate','/api/deep/reality','/api/deep/optimization','/api/deep/guide','/api/report/final-judge'
 ) or p_fingerprint !~ '^[a-f0-9]{64}$' or p_lease_seconds not between 120 and 900 then
  raise exception 'INVALID_AI_JOB_ARGUMENTS';
 end if;
 if not exists(select 1 from public.dl_projects where id=p_project and user_id=p_user and status=case when p_route='/api/report/final-judge' then 'finalized' else 'active' end) then
  raise exception 'AI_JOB_PROJECT_NOT_ACTIVE';
 end if;
 insert into public.dl_ai_jobs(project_id,route,fingerprint)
 values(p_project,p_route,p_fingerprint) on conflict do nothing;
 select * into v from public.dl_ai_jobs where project_id=p_project and route=p_route for update;
 if v.status='running' and v.lease_until>v_now then
  return jsonb_build_object('state','busy','retryAfterSeconds',greatest(1,ceil(extract(epoch from (v.lease_until-v_now)))));
 end if;
 -- A process could have died while holding the lease; count that as an
 -- unresolved execution and require diagnosis after repeated expirations.
 v_stale:=v.status='running' and v.lease_until<=v_now;
 if v.fingerprint<>p_fingerprint then
  update public.dl_ai_jobs set fingerprint=p_fingerprint,status='idle',attempts=0,repeated=0,
   last_error_fingerprint=null,next_retry_after=null,response_payload=null,last_http_status=null,
   lease_token=null,lease_until=null,updated_at=v_now
  where project_id=p_project and route=p_route;
  select * into v from public.dl_ai_jobs where project_id=p_project and route=p_route;
  v_stale:=false;
 end if;
 if v.status='complete' then
  if v.response_payload is null then
   return jsonb_build_object('state','diagnostics','reason','COMPLETION_CACHE_MISSING');
  end if;
  return jsonb_build_object('state','cached','response',v.response_payload,'httpStatus',coalesce(v.last_http_status,200));
 end if;
 if v.status='diagnostics' then return jsonb_build_object('state','diagnostics','reason','REPEATED_FAILURE','attempts',v.attempts);end if;
 -- Bound a single final-review revision even if the failure fingerprint changes.
 if p_route='/api/report/final-judge' and v.attempts>=6 then
  update public.dl_ai_jobs set status='diagnostics',lease_token=null,lease_until=null,next_retry_after=null,updated_at=v_now where project_id=p_project and route=p_route;
  return jsonb_build_object('state','diagnostics','reason','FINAL_REVISION_ATTEMPT_BUDGET','attempts',v.attempts);
 end if;
 if v.next_retry_after is not null and v.next_retry_after>v_now then
  return jsonb_build_object('state','cooldown','retryAfterSeconds',greatest(1,ceil(extract(epoch from (v.next_retry_after-v_now)))));
 end if;
 if v_stale then
  update public.dl_ai_jobs set repeated=case when last_error_fingerprint='LEASE_EXPIRED' then repeated+1 else 1 end,
   last_error_fingerprint='LEASE_EXPIRED' where project_id=p_project and route=p_route;
  select * into v from public.dl_ai_jobs where project_id=p_project and route=p_route;
  if v.repeated>=3 then
   update public.dl_ai_jobs set status='diagnostics',lease_token=null,lease_until=null,updated_at=v_now
    where project_id=p_project and route=p_route;
   return jsonb_build_object('state','diagnostics','reason','REPEATED_LEASE_EXPIRY');
  end if;
 end if;
 update public.dl_ai_jobs set status='running',lease_token=p_token,
  lease_until=v_now+make_interval(secs=>p_lease_seconds),attempts=attempts+1,
  next_retry_after=null,updated_at=v_now
 where project_id=p_project and route=p_route;
 return jsonb_build_object('state','acquired','attempts',v.attempts+1);
end $$;

commit;
