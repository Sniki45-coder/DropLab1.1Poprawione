-- DROP LAB platform v5.0 | run once in Supabase SQL Editor.
-- Production policy: only the server-side secret role may write wallets, ledgers, projects.
create extension if not exists pgcrypto;

create table if not exists public.dl_wallets (
 user_id uuid primary key references auth.users(id) on delete cascade,
 balance integer not null default 0 check (balance >= 0),
 updated_at timestamptz not null default now()
);
create table if not exists public.dl_wallet_ledger (
 id bigint generated always as identity primary key,
 user_id uuid not null references auth.users(id) on delete cascade,
 credits integer not null,
 kind text not null,
 reference text not null unique,
 created_at timestamptz not null default now()
);
create index if not exists dl_wallet_ledger_user_time on public.dl_wallet_ledger(user_id,created_at desc);
create table if not exists public.dl_projects (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 title text not null default 'Nowy biznesplan',
 status text not null default 'active' check (status in ('active','finalized')),
 stage integer not null default 1 check (stage between 1 and 11),
 snapshot jsonb not null default '{}'::jsonb,
 revision integer not null default 0 check (revision >= 0),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 finalized_at timestamptz
);
create index if not exists dl_projects_user_updated on public.dl_projects(user_id,updated_at desc);

alter table public.dl_wallets enable row level security;
alter table public.dl_wallet_ledger enable row level security;
alter table public.dl_projects enable row level security;

revoke all on public.dl_wallets,public.dl_wallet_ledger,public.dl_projects from anon,authenticated;
grant select on public.dl_wallets,public.dl_wallet_ledger,public.dl_projects to authenticated;

drop policy if exists dl_wallets_own_read on public.dl_wallets;
create policy dl_wallets_own_read on public.dl_wallets for select to authenticated using (user_id=(select auth.uid()));
drop policy if exists dl_ledger_own_read on public.dl_wallet_ledger;
create policy dl_ledger_own_read on public.dl_wallet_ledger for select to authenticated using (user_id=(select auth.uid()));
drop policy if exists dl_projects_own_read on public.dl_projects;
create policy dl_projects_own_read on public.dl_projects for select to authenticated using (user_id=(select auth.uid()));

-- Mutations execute as service role via trusted HTTP backend only.
create or replace function public.dl_credit_grant(p_user uuid,p_amount integer,p_reference text)
returns integer language plpgsql security definer set search_path=public,pg_temp as $$
declare v_balance integer;
begin
 if p_amount not between 1 and 1000 then raise exception 'Invalid credit amount'; end if;
 if length(p_reference)<5 then raise exception 'Missing credit reference'; end if;
 insert into public.dl_wallets(user_id) values(p_user) on conflict do nothing;
 select balance into v_balance from public.dl_wallets where user_id=p_user for update;
 insert into public.dl_wallet_ledger(user_id,credits,kind,reference) values(p_user,p_amount,'purchase',p_reference)
 on conflict (reference) do nothing;
 if found then
  update public.dl_wallets set balance=balance+p_amount,updated_at=now() where user_id=p_user returning balance into v_balance;
 end if;
 return v_balance;
end $$;

create or replace function public.dl_create_project(p_user uuid,p_title text)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare v_balance integer; v_row public.dl_projects;
begin
 insert into public.dl_wallets(user_id) values(p_user) on conflict do nothing;
 select balance into v_balance from public.dl_wallets where user_id=p_user for update;
 if v_balance < 1 then raise exception 'NO_CREDITS' using errcode='P0001'; end if;
 update public.dl_wallets set balance=balance-1,updated_at=now() where user_id=p_user;
 insert into public.dl_projects(user_id,title)
 values(p_user,left(coalesce(nullif(trim(p_title),''),'Nowy biznesplan'),110)) returning * into v_row;
 insert into public.dl_wallet_ledger(user_id,credits,kind,reference)
 values(p_user,-1,'report_start','project:'||v_row.id::text);
 return jsonb_build_object('id',v_row.id,'title',v_row.title,'status',v_row.status,'stage',v_row.stage,'revision',v_row.revision);
end $$;

create or replace function public.dl_save_project(p_user uuid,p_id uuid,p_snapshot jsonb,p_revision integer,p_title text,p_stage integer)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare v_row public.dl_projects;
begin
 if jsonb_typeof(p_snapshot)<>'object' or pg_column_size(p_snapshot)>4000000 then raise exception 'INVALID_SNAPSHOT'; end if;
 update public.dl_projects set snapshot=p_snapshot,revision=revision+1,
 title=left(coalesce(nullif(trim(p_title),''),'Nowy biznesplan'),110),
 stage=greatest(1,least(11,coalesce(p_stage,1))),updated_at=now()
 where id=p_id and user_id=p_user and status='active' and revision=p_revision
 returning * into v_row;
 if not found then raise exception 'STALE_OR_FINALIZED' using errcode='P0001'; end if;
 return jsonb_build_object('id',v_row.id,'revision',v_row.revision,'updated_at',v_row.updated_at);
end $$;

create or replace function public.dl_finalize_project(p_user uuid,p_id uuid,p_revision integer,p_snapshot jsonb)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare v_row public.dl_projects;
begin
 if jsonb_typeof(p_snapshot)<>'object' or not (p_snapshot ? 'finalizedAt') then
  raise exception 'FINALIZATION_REQUIRES_REPORT';
 end if;
 update public.dl_projects set status='finalized',stage=11,snapshot=p_snapshot,
 revision=revision+1,updated_at=now(),finalized_at=now()
 where id=p_id and user_id=p_user and status='active' and revision=p_revision
 returning * into v_row;
 if not found then raise exception 'STALE_OR_FINALIZED' using errcode='P0001'; end if;
 return jsonb_build_object('id',v_row.id,'status',v_row.status,'revision',v_row.revision);
end $$;

revoke execute on function public.dl_credit_grant(uuid,integer,text), public.dl_create_project(uuid,text),
 public.dl_save_project(uuid,uuid,jsonb,integer,text,integer),public.dl_finalize_project(uuid,uuid,integer,jsonb)
 from public,anon,authenticated;
grant execute on function public.dl_credit_grant(uuid,integer,text), public.dl_create_project(uuid,text),
 public.dl_save_project(uuid,uuid,jsonb,integer,text,integer),public.dl_finalize_project(uuid,uuid,integer,jsonb) to service_role;
