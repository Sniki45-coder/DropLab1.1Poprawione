-- v5.26.44: allow server-validated finance correction before first PDF issue. Apply after 006.
begin;
create or replace function public.dl_commit_final_pdf(p_user uuid,p_project uuid,p_revision integer,p_token uuid,p_snapshot jsonb,p_pdf text,p_sha256 text,p_verdict jsonb)
returns boolean language plpgsql security definer set search_path=public,pg_temp as $$
declare v_pdf bytea; v_revision integer;
begin
 if p_user is null or p_project is null or p_revision is null or p_token is null or p_snapshot is null or p_pdf is null or length(p_pdf)>11184812 or p_verdict is null or p_verdict->>'version' is distinct from '1' or p_verdict->>'approved' is distinct from 'true' or p_verdict->>'decision' is distinct from 'accept' or p_verdict->'issues' is distinct from '[]'::jsonb then return false; end if;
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
 -- Preserve confirmed inputs; allow only generated finance to be recalculated by the server.
 and snapshot->'questions' is not distinct from p_snapshot->'questions'
 and snapshot->'businessCountry' is not distinct from p_snapshot->'businessCountry'
 and snapshot #> '{financialPlanning,plan,currency}' is not distinct from p_snapshot #> '{financialPlanning,plan,currency}'
 and (coalesce(snapshot #> '{financialPlanning,plan,base,confirmedProtectedReserve}', 'null'::jsonb) = 'null'::jsonb or
      (snapshot #> '{financialPlanning,plan,base,confirmedProtectedReserve}' is not distinct from p_snapshot #> '{financialPlanning,plan,base,confirmedProtectedReserve}'
       and p_snapshot #> '{financialPlanning,plan,base,cashReserve}' = snapshot #> '{financialPlanning,plan,base,confirmedProtectedReserve,amount}'
       and p_snapshot #> '{financialPlanning,plan,base,cashReserveFloor}' = snapshot #> '{financialPlanning,plan,base,confirmedProtectedReserve,amount}'))
 and (coalesce(snapshot #> '{financialPlanning,plan,base,confirmedSingleService}', 'null'::jsonb) = 'null'::jsonb or
      (p_snapshot #> '{financialPlanning,plan,base,price}' = snapshot #> '{financialPlanning,plan,base,confirmedSingleService,price}'
       and p_snapshot #> '{financialPlanning,plan,base,serviceMinutes}' = snapshot #> '{financialPlanning,plan,base,confirmedSingleService,serviceMinutes}'))
 and (coalesce(snapshot #> '{financialPlanning,plan,base,serviceContract}', 'null'::jsonb) = 'null'::jsonb or
      snapshot #> '{financialPlanning,plan,base,serviceContract}' is not distinct from p_snapshot #> '{financialPlanning,plan,base,serviceContract}')
 returning revision into v_revision;
 if not found then return false;end if;
 insert into public.dl_final_pdfs(project_id,revision,pdf,sha256,verdict) values(p_project,v_revision,v_pdf,p_sha256,p_verdict);
 update public.dl_ai_jobs set status='complete',response_payload=p_verdict,last_http_status=200,lease_token=null,lease_until=null,repeated=0,last_error_fingerprint=null,next_retry_after=null,updated_at=clock_timestamp() where project_id=p_project and route='/api/report/final-judge';
 return true;
end; $$;
revoke all on function public.dl_commit_final_pdf(uuid,uuid,integer,uuid,jsonb,text,text,jsonb) from public,anon,authenticated;
grant execute on function public.dl_commit_final_pdf(uuid,uuid,integer,uuid,jsonb,text,text,jsonb) to service_role;
commit;
