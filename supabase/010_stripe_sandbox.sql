-- v5.26.71. Apply after 009. Existing numbered SQL convention; no live payment activation.
begin;
create table if not exists public.dl_credit_prices (
 pack text not null check(pack in ('starter','founder','entrepreneur')),
 currency text not null check(currency in ('pln','usd')),
 amount integer not null check(amount between 100 and 1000000),
 primary key(pack,currency)
);
insert into public.dl_credit_prices values ('starter','pln',7999),('founder','pln',19999),('entrepreneur','pln',29999),('starter','usd',1999),('founder','usd',4999),('entrepreneur','usd',7499) on conflict do nothing;
create table if not exists public.dl_stripe_purchases (
 session_id text primary key check(session_id like 'cs_test_%'),
 payment_intent text unique,
 request_id uuid not null,
 user_id uuid not null,
 pack text not null,
 credits integer not null check(credits in (1,3,5)),
 currency text not null check(currency in ('pln','usd')),
 list_amount integer not null check(list_amount between 100 and 1000000),
 paid_amount integer not null check(paid_amount between 0 and list_amount),
 livemode boolean not null default false check(not livemode),
 created_at timestamptz not null default now(),
 unique(user_id,request_id),
 check((pack='starter' and credits=1) or (pack='founder' and credits=3) or (pack='entrepreneur' and credits=5)),
 check((paid_amount=0 and payment_intent is null) or (paid_amount>0 and payment_intent is not null))
);
create table if not exists public.dl_stripe_credit_units (
 session_id text not null references public.dl_stripe_purchases(session_id),
 unit_number integer not null check(unit_number between 1 and 5),
 user_id uuid not null,
 amount integer not null check(amount>=0),
 project_id uuid unique,
 primary key(session_id,unit_number)
);
create index if not exists dl_stripe_units_available on public.dl_stripe_credit_units(user_id,session_id,unit_number) where project_id is null;
create index if not exists dl_stripe_purchase_user on public.dl_stripe_purchases(user_id,created_at desc);
alter table public.dl_credit_prices enable row level security;
alter table public.dl_stripe_purchases enable row level security;
alter table public.dl_stripe_credit_units enable row level security;
revoke all on public.dl_credit_prices,public.dl_stripe_purchases,public.dl_stripe_credit_units from public,anon,authenticated,service_role;
grant select,update on public.dl_credit_prices to service_role;
grant select,insert on public.dl_stripe_purchases to service_role;
grant select,insert,update on public.dl_stripe_credit_units to service_role;
-- Existing wallet lock serializes both credit grants and project starts.
create or replace function public.dl_stripe_book_sandbox(p_user uuid,p_session text,p_intent text,p_request uuid,p_pack text,p_credits integer,p_currency text,p_list_amount integer,p_paid_amount integer)
returns integer language plpgsql security invoker set search_path=public,pg_temp as $$
declare v_old public.dl_stripe_purchases; v_balance integer;
begin
 if p_user is null or p_request is null or p_session is null or p_session not like 'cs_test_%' then raise exception 'INVALID_SANDBOX_PURCHASE';end if;
 -- Existing wallet and ledger explicitly granted to service_role below; no anonymous RPC.
 insert into public.dl_wallets(user_id) values(p_user) on conflict do nothing;
 select balance into v_balance from public.dl_wallets where user_id=p_user for update;
 select * into v_old from public.dl_stripe_purchases where session_id=p_session;
 if found then
  if (v_old.user_id,v_old.payment_intent,v_old.request_id,v_old.pack,v_old.credits,v_old.currency,v_old.list_amount,v_old.paid_amount) is distinct from (p_user,p_intent,p_request,p_pack,p_credits,p_currency,p_list_amount,p_paid_amount) then raise exception 'PURCHASE_MISMATCH';end if;
  return v_balance;
 end if;
 if exists(select 1 from public.dl_wallet_ledger where reference='stripe-test:'||p_session) then raise exception 'LEDGER_MISMATCH';end if;
 insert into public.dl_stripe_purchases(session_id,payment_intent,request_id,user_id,pack,credits,currency,list_amount,paid_amount) values(p_session,p_intent,p_request,p_user,p_pack,p_credits,p_currency,p_list_amount,p_paid_amount);
 insert into public.dl_stripe_credit_units(session_id,unit_number,user_id,amount) select p_session,n,p_user,p_paid_amount/p_credits+case when n<=p_paid_amount%p_credits then 1 else 0 end from generate_series(1,p_credits) n;
 return public.dl_credit_grant(p_user,p_credits,'stripe-test:'||p_session);
end $$;
grant select,insert on public.dl_wallets to service_role;
grant select,update on public.dl_wallets to service_role;
grant select on public.dl_wallet_ledger to service_role;
revoke all on function public.dl_stripe_book_sandbox(uuid,text,text,uuid,text,integer,text,integer,integer) from public,anon,authenticated;
grant execute on function public.dl_stripe_book_sandbox(uuid,text,text,uuid,text,integer,text,integer,integer) to service_role;
-- Allocate a specific unit on debit, free/legacy credits first, then oldest tracked credit.
-- Project IDs intentionally survive project deletion for accounting/reconciliation.
create or replace function public.dl_assign_stripe_unit()
returns trigger language plpgsql security invoker set search_path=public,pg_temp as $$
declare v_balance integer; v_count integer; v_session text; v_unit integer;
begin
 if new.kind<>'report_start' or new.credits<>-1 or new.reference not like 'project:%' then return new;end if;
 select balance into v_balance from public.dl_wallets where user_id=new.user_id for update;
 select count(*) into v_count from public.dl_stripe_credit_units where user_id=new.user_id and project_id is null;
 if v_count>v_balance+1 then raise exception 'TRACKED_CREDIT_BALANCE_MISMATCH';end if;
 if v_count=0 or v_balance+1>v_count then return new;end if;
 select u.session_id,u.unit_number into v_session,v_unit from public.dl_stripe_credit_units u join public.dl_stripe_purchases p on p.session_id=u.session_id where u.user_id=new.user_id and u.project_id is null order by p.created_at,u.session_id,u.unit_number limit 1 for update of u;
 if not found then raise exception 'TRACKED_CREDIT_MISSING';end if;
 update public.dl_stripe_credit_units set project_id=substring(new.reference from 9)::uuid where session_id=v_session and unit_number=v_unit;
 return new;
end $$;
revoke all on function public.dl_assign_stripe_unit() from public,anon,authenticated;
-- Existing project creation runs as trusted owner of dl_create_project; trigger is not exposed as RPC.
drop trigger if exists dl_stripe_unit_on_debit on public.dl_wallet_ledger;
create trigger dl_stripe_unit_on_debit after insert on public.dl_wallet_ledger for each row execute function public.dl_assign_stripe_unit();
commit;
