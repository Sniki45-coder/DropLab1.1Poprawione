-- DROP LAB v5.26.69: atomic project credit + evidence. Apply after 006 before code deploy.
begin;
alter table public.dl_projects add column if not exists legal_receipt_pending boolean not null default false;
create table if not exists public.dl_project_legal_consents (
 user_id uuid not null references auth.users(id) on delete cascade,
 request_id uuid not null, project_id uuid not null unique,
 email text, evidence jsonb not null,
 created_at timestamptz not null default now(), receipt_sent_at timestamptz, receipt_provider_id text,
 primary key(user_id,request_id)
);
alter table public.dl_project_legal_consents enable row level security;
revoke all on public.dl_project_legal_consents from public,anon,authenticated;
grant select on public.dl_project_legal_consents to service_role;
-- Existing project creation has wallet row lock and stable request ID. Same transaction includes evidence.
create or replace function public.dl_create_project_with_consent(p_user uuid,p_title text,p_language text,p_request uuid,p_email text,p_evidence jsonb)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare v_created jsonb; v_record public.dl_project_legal_consents; v_existing boolean;
begin
 if p_user is null or p_request is null or p_evidence is null or jsonb_typeof(p_evidence)<>'object'
 or coalesce(p_evidence->>'termsVersion','')='' or coalesce(p_evidence->>'consentVersion','')=''
 or coalesce(p_evidence->>'terms','')='' or coalesce(p_evidence->>'early','')='' or coalesce(p_evidence->>'loss','')=''
 or coalesce(p_evidence->>'termsText','')='' or coalesce(p_evidence->>'locale','') not in ('pl','en')
 or p_evidence->'accepted' is distinct from '{"terms":true,"early":true,"loss":true}'::jsonb
 or coalesce(p_evidence->>'mode','') not in ('preview','commercial') then raise exception 'INVALID_LEGAL_EVIDENCE';end if;
 -- Same lock as the existing idempotent debit, including concurrent retries.
 insert into public.dl_wallets(user_id) values(p_user) on conflict do nothing;
 perform 1 from public.dl_wallets where user_id=p_user for update;
 select exists(select 1 from public.dl_project_creation_requests where user_id=p_user and request_id=p_request) into v_existing;
 v_created:=public.dl_create_project_once(p_user,p_title,p_language,p_request);
 select * into v_record from public.dl_project_legal_consents where user_id=p_user and request_id=p_request;
 if not found and not v_existing then
  insert into public.dl_project_legal_consents(user_id,request_id,project_id,email,evidence)
  values(p_user,p_request,(v_created->>'id')::uuid,p_email,p_evidence) returning * into v_record;
  if p_evidence->>'mode'='commercial' then
   update public.dl_projects set legal_receipt_pending=true where id=v_record.project_id and user_id=p_user;
  end if;
 elsif found and v_record.evidence is distinct from p_evidence then
  raise exception 'LEGAL_REQUEST_MISMATCH';
 end if;
 -- Legacy retries never retroactively invent consent.
 return jsonb_build_object('project',v_created,'receipt',case when v_record.project_id is null then null else to_jsonb(v_record) end);
end $$;
revoke all on function public.dl_create_project_with_consent(uuid,text,text,uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.dl_create_project_with_consent(uuid,text,text,uuid,text,jsonb) to service_role;
-- Marking receipt and unblocking the project occur in the same transaction.
create or replace function public.dl_mark_legal_receipt_sent(p_user uuid,p_project uuid,p_provider_id text)
returns boolean language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if p_user is null or p_project is null or length(coalesce(p_provider_id,'')) not between 1 and 200 then raise exception 'INVALID_LEGAL_RECEIPT';end if;
 update public.dl_project_legal_consents set receipt_sent_at=coalesce(receipt_sent_at,now()),receipt_provider_id=coalesce(receipt_provider_id,p_provider_id) where user_id=p_user and project_id=p_project;
 if not found then return false;end if;
 update public.dl_projects set legal_receipt_pending=false where user_id=p_user and id=p_project;
 return true;
end $$;
revoke all on function public.dl_mark_legal_receipt_sent(uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.dl_mark_legal_receipt_sent(uuid,uuid,text) to service_role;
commit;
