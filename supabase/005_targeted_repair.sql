-- v5.26.32: atomic repair commit fenced by the final-audit lease and project revision.
create or replace function public.dl_commit_final_repair(p_user uuid,p_project uuid,p_revision integer,p_token uuid,p_snapshot jsonb)
returns boolean language plpgsql security definer set search_path=public,pg_temp as $$
begin
 perform 1 from public.dl_ai_jobs where project_id=p_project and route='/api/report/final-judge' and status='running' and lease_token=p_token and lease_until>clock_timestamp() for update;
 if not found then return false;end if;
 update public.dl_projects set snapshot=p_snapshot,revision=revision+1,updated_at=clock_timestamp()
 where id=p_project and user_id=p_user and status='finalized' and revision=p_revision
 and snapshot->'answers' is not distinct from p_snapshot->'answers'
 and snapshot->'language' is not distinct from p_snapshot->'language'
 and snapshot->'financialPlanning' is not distinct from p_snapshot->'financialPlanning';
 return found;
end $$;
revoke all on function public.dl_commit_final_repair(uuid,uuid,integer,uuid,jsonb) from public,anon,authenticated;
grant execute on function public.dl_commit_final_repair(uuid,uuid,integer,uuid,jsonb) to service_role;

-- A reservation is consumed before each optional quality request, even on failure.
-- Counter is per project and independent of revision or HTTP retries.
alter table public.dl_ai_jobs add column if not exists quality_requests integer not null default 0 check (quality_requests between 0 and 3);
create or replace function public.dl_reserve_final_quality(p_user uuid,p_project uuid,p_revision integer,p_token uuid)
returns boolean language plpgsql security definer set search_path=public,pg_temp as $$
begin
 update public.dl_ai_jobs j set quality_requests=quality_requests+1
 where j.project_id=p_project and j.route='/api/report/final-judge' and j.status='running' and j.lease_token=p_token and j.lease_until>clock_timestamp() and j.quality_requests<3
 and exists(select 1 from public.dl_projects p where p.id=p_project and p.user_id=p_user and p.revision=p_revision and p.status='finalized');
 return found;
end $$;
revoke all on function public.dl_reserve_final_quality(uuid,uuid,integer,uuid) from public,anon,authenticated;
grant execute on function public.dl_reserve_final_quality(uuid,uuid,integer,uuid) to service_role;
