-- Apply after migration 003. Existing grants are preserved by CREATE OR REPLACE.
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
  and exists(select 1 from public.dl_projects p where p.id=j.project_id and p.user_id=p_user and p.status=case when p_route='/api/report/final-judge' then 'finalized' else 'active' end);
 return found;
end $$;

