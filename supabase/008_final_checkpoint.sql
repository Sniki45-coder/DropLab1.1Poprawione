-- DROP LAB v5.26.68: durable Final Judge checkpoint (resume after a server restart or failure).
-- APPLY ONCE in Supabase SQL Editor AFTER 007, BEFORE setting DROP_LAB_FINAL_CHECKPOINT_DB=1 on Render.
-- Additive only: one new table and three functions. Existing tables and functions are not changed.
-- Server-side service_role only; no access for anon/authenticated clients.
-- A checkpoint is NOT an approval: it is the reviewer's working state for one exact
-- finalized revision and job fingerprint. It is never used after a PDF was issued.
begin;

create table if not exists public.dl_final_checkpoints (
 project_id uuid primary key references public.dl_projects(id) on delete cascade,
 user_id uuid not null,
 revision integer not null,
 checkpoint_key text not null,
 state jsonb not null,
 updated_at timestamptz not null default now(),
 constraint dl_final_checkpoints_key check (checkpoint_key ~ '^[a-f0-9]{64}$'),
 constraint dl_final_checkpoints_state check (jsonb_typeof(state)='object' and pg_column_size(state)<=4000000)
);
alter table public.dl_final_checkpoints enable row level security;
revoke all on public.dl_final_checkpoints from public,anon,authenticated;
grant select,insert,update,delete on public.dl_final_checkpoints to service_role;

-- Write only while holding the running final-judge lease of this exact project,
-- on the finalized revision, before any PDF was issued.
create or replace function public.dl_final_checkpoint_put(p_user uuid,p_project uuid,p_revision integer,p_token uuid,p_key text,p_state jsonb)
returns boolean language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if p_user is null or p_project is null or p_revision is null or p_token is null or p_key !~ '^[a-f0-9]{64}$'
   or p_state is null or jsonb_typeof(p_state)<>'object' or pg_column_size(p_state)>4000000 then return false; end if;
 perform 1 from public.dl_ai_jobs where project_id=p_project and route='/api/report/final-judge' and status='running'
   and lease_token=p_token and lease_until>clock_timestamp();
 if not found then return false; end if;
 perform 1 from public.dl_projects where id=p_project and user_id=p_user and status='finalized' and revision=p_revision;
 if not found or exists(select 1 from public.dl_final_pdfs where project_id=p_project) then return false; end if;
 insert into public.dl_final_checkpoints(project_id,user_id,revision,checkpoint_key,state,updated_at)
 values(p_project,p_user,p_revision,p_key,p_state,clock_timestamp())
 on conflict (project_id) do update set user_id=excluded.user_id,revision=excluded.revision,
   checkpoint_key=excluded.checkpoint_key,state=excluded.state,updated_at=excluded.updated_at;
 return true;
end $$;

-- Read only for the same owner, revision and job key, and only while no PDF exists.
create or replace function public.dl_final_checkpoint_get(p_user uuid,p_project uuid,p_revision integer,p_key text)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare v jsonb;
begin
 if exists(select 1 from public.dl_final_pdfs where project_id=p_project) then return null; end if;
 select c.state into v from public.dl_final_checkpoints c
  join public.dl_projects p on p.id=c.project_id
  where c.project_id=p_project and c.user_id=p_user and p.user_id=p_user and p.status='finalized'
    and c.revision=p_revision and p.revision=p_revision and c.checkpoint_key=p_key;
 return v;
end $$;

-- Remove after a successful issue (or by an operator). Returns true when a row was removed.
create or replace function public.dl_final_checkpoint_delete(p_user uuid,p_project uuid)
returns boolean language plpgsql security definer set search_path=public,pg_temp as $$
begin
 delete from public.dl_final_checkpoints where project_id=p_project and user_id=p_user;
 return found;
end $$;

revoke all on function public.dl_final_checkpoint_put(uuid,uuid,integer,uuid,text,jsonb),
 public.dl_final_checkpoint_get(uuid,uuid,integer,text),
 public.dl_final_checkpoint_delete(uuid,uuid) from public,anon,authenticated;
grant execute on function public.dl_final_checkpoint_put(uuid,uuid,integer,uuid,text,jsonb),
 public.dl_final_checkpoint_get(uuid,uuid,integer,text),
 public.dl_final_checkpoint_delete(uuid,uuid) to service_role;
commit;

-- Optional upkeep (manual): delete from public.dl_final_checkpoints where updated_at<now()-interval '30 days';
-- Rollback (manual, only if the feature is switched off on Render first):
-- drop function if exists public.dl_final_checkpoint_put(uuid,uuid,integer,uuid,text,jsonb);
-- drop function if exists public.dl_final_checkpoint_get(uuid,uuid,integer,text);
-- drop function if exists public.dl_final_checkpoint_delete(uuid,uuid);
-- drop table if exists public.dl_final_checkpoints;
