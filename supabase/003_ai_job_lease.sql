-- DROP LAB v5.26.29 — persistent per-project, per-stage lease and anti-loop state.
-- APPLY ONCE in Supabase SQL Editor BEFORE deploying 5.26.29.
-- Server-side service_role only; no direct access for authenticated/anon clients.
create extension if not exists pgcrypto;

create table if not exists public.dl_ai_jobs (
 project_id uuid not null references public.dl_projects(id) on delete cascade,
 route text not null,
 fingerprint text not null,
 status text not null default 'idle' check (status in ('idle','running','retry','complete','diagnostics')),
 lease_token uuid,
 lease_until timestamptz,
 attempts integer not null default 0,
 repeated integer not null default 0,
 last_error_fingerprint text,
 next_retry_after timestamptz,
 response_payload jsonb,
 last_http_status integer,
 reset_count integer not null default 0,
 last_reset_at timestamptz,
 last_reset_reason text,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 primary key (project_id,route),
 constraint dl_ai_jobs_route_length check (length(route) between 5 and 90),
 constraint dl_ai_jobs_response_size check (response_payload is null or pg_column_size(response_payload)<=1600000)
);
create index if not exists dl_ai_jobs_status_lease on public.dl_ai_jobs(status,lease_until);
alter table public.dl_ai_jobs enable row level security;
revoke all on public.dl_ai_jobs from public,anon,authenticated;
grant select,insert,update,delete on public.dl_ai_jobs to service_role;

create or replace function public.dl_ai_job_begin(
 p_user uuid,p_project uuid,p_route text,p_fingerprint text,p_token uuid,p_lease_seconds integer default 600
) returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare v public.dl_ai_jobs; v_now timestamptz:=clock_timestamp(); v_stale boolean;
begin
 if p_user is null or p_project is null or p_token is null or p_route not in (
  '/api/idea/next','/api/market/analyze','/api/model/generate','/api/product/generate',
  '/api/brand/generate','/api/marketing/generate','/api/finance/generate',
  '/api/launch/generate','/api/deep/reality','/api/deep/optimization','/api/deep/guide'
 ) or p_fingerprint !~ '^[a-f0-9]{64}$' or p_lease_seconds not between 120 and 900 then
  raise exception 'INVALID_AI_JOB_ARGUMENTS';
 end if;
 if not exists(select 1 from public.dl_projects where id=p_project and user_id=p_user and status='active') then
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

create or replace function public.dl_ai_job_heartbeat(
 p_user uuid,p_project uuid,p_route text,p_token uuid,p_lease_seconds integer default 600
) returns boolean language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if p_lease_seconds not between 120 and 900 then return false;end if;
 update public.dl_ai_jobs j set lease_until=clock_timestamp()+make_interval(secs=>p_lease_seconds),updated_at=clock_timestamp()
 where j.project_id=p_project and j.route=p_route and j.lease_token=p_token and j.status='running'
  and j.lease_until>clock_timestamp()
  and exists(select 1 from public.dl_projects p where p.id=j.project_id and p.user_id=p_user and p.status='active');
 return found;
end $$;

create or replace function public.dl_ai_job_finish(
 p_user uuid,p_project uuid,p_route text,p_token uuid,
 p_success boolean,p_response jsonb,p_http_status integer,p_error_fingerprint text
) returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare v public.dl_ai_jobs;v_now timestamptz:=clock_timestamp();v_repeats integer;
begin
 select j.* into v from public.dl_ai_jobs j where j.project_id=p_project and j.route=p_route for update;
 if not found or v.status<>'running' or v.lease_token is distinct from p_token
   or v.lease_until<=v_now
   or not exists(select 1 from public.dl_projects where id=p_project and user_id=p_user) then
  return jsonb_build_object('state','stale');
 end if;
 if p_success and p_response is not null and pg_column_size(p_response)<=1500000 then
  update public.dl_ai_jobs set status='complete',response_payload=p_response,
   last_http_status=coalesce(p_http_status,200),lease_token=null,lease_until=null,
   repeated=0,last_error_fingerprint=null,next_retry_after=null,updated_at=v_now
   where project_id=p_project and route=p_route;
  return jsonb_build_object('state','complete','attempts',v.attempts);
 end if;
 v_repeats:=case when v.last_error_fingerprint=coalesce(p_error_fingerprint,'UNKNOWN') then v.repeated+1 else 1 end;
 update public.dl_ai_jobs set status=case when v_repeats>=3 then 'diagnostics' else 'retry' end,
  repeated=v_repeats,last_error_fingerprint=coalesce(p_error_fingerprint,'UNKNOWN'),
  last_http_status=coalesce(p_http_status,503),response_payload=null,
  next_retry_after=case when v_repeats>=3 then null else v_now+make_interval(secs=>case v_repeats when 1 then 5 when 2 then 25 else 60 end) end,
  lease_token=null,lease_until=null,updated_at=v_now
 where project_id=p_project and route=p_route;
 return jsonb_build_object('state',case when v_repeats>=3 then 'diagnostics' else 'retry' end,
   'attempts',v.attempts,'repeated',v_repeats);
end $$;

-- Explicit operator recovery only, after reading the diagnostics. Never reset
-- a still-active lease. This function is not available to the customer.
create or replace function public.dl_ai_job_admin_reset(p_project uuid,p_route text,p_reason text)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare v public.dl_ai_jobs;
begin
 if length(trim(coalesce(p_reason,'')))<10 or length(p_reason)>500 then raise exception 'AI_JOB_RESET_REASON_REQUIRED'; end if;
 select * into v from public.dl_ai_jobs where project_id=p_project and route=p_route for update;
 if not found then raise exception 'AI_JOB_NOT_FOUND'; end if;
 if not exists(select 1 from public.dl_projects where id=p_project and status='active') then raise exception 'AI_JOB_PROJECT_NOT_ACTIVE'; end if;
 if v.status='running' and v.lease_until>clock_timestamp() then raise exception 'AI_JOB_STILL_RUNNING'; end if;
 update public.dl_ai_jobs set status='idle',lease_token=null,lease_until=null,attempts=0,repeated=0,
  last_error_fingerprint=null,next_retry_after=null,response_payload=null,last_http_status=null,
  reset_count=reset_count+1,last_reset_at=clock_timestamp(),last_reset_reason=left(p_reason,400),updated_at=clock_timestamp()
 where project_id=p_project and route=p_route;
 return jsonb_build_object('state','reset','route',p_route,'projectId',p_project);
end $$;

-- Optional upkeep, executed ONLY by a deliberate admin/scheduled maintenance call:
-- delete from public.dl_ai_jobs where status='complete' and updated_at<now()-interval '30 days';
-- Clearing a completed row can allow duplicate billing if a client retries an
-- old unsaved stage: check the project snapshot before any cleanup.
revoke execute on function public.dl_ai_job_begin(uuid,uuid,text,text,uuid,integer),
 public.dl_ai_job_heartbeat(uuid,uuid,text,uuid,integer),
 public.dl_ai_job_finish(uuid,uuid,text,uuid,boolean,jsonb,integer,text),
 public.dl_ai_job_admin_reset(uuid,text,text)
 from public,anon,authenticated;
grant execute on function public.dl_ai_job_begin(uuid,uuid,text,text,uuid,integer),
 public.dl_ai_job_heartbeat(uuid,uuid,text,uuid,integer),
 public.dl_ai_job_finish(uuid,uuid,text,uuid,boolean,jsonb,integer,text),
 public.dl_ai_job_admin_reset(uuid,text,text) to service_role;
notify pgrst, 'reload schema';
