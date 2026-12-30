-- Run in one SQL session with a privileged test operator. ALWAYS rollback.
-- Choose an active member without a KYC case; do not create an account or contact anyone.
begin;
do $test$
declare member uuid; reviewer uuid; request_ref uuid; report_at timestamptz; previous_at timestamptz; payload jsonb;
begin
  select p.id into member from public.profiles p
    where p.account_status='active'
      and not exists(select 1 from public.user_roles r where r.id=p.id and r.role in ('admin','super_admin'))
      and not exists(select 1 from public.spl_kyc_cases c where c.user_id=p.id) limit 1;
  select p.id into reviewer from public.profiles p join public.user_roles r on r.id=p.id
    where p.account_status='active' and r.role in ('admin','super_admin') limit 1;
  if member is null or reviewer is null then raise exception 'Test needs eligible member and administrator'; end if;
  if has_table_privilege('authenticated','public.spl_kyc_cases','select') or
     has_table_privilege('authenticated','public.spl_kyc_cases','update') or
     has_function_privilege('anon','public.spl_kyc_admin_review(integer,text,text,uuid,timestamptz)','execute') or
     has_function_privilege('anon','public.spl_kyc_self(text)','execute') then
    raise exception 'Unexpected client permissions';
  end if;
  perform set_config('request.jwt.claim.sub',member::text,true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',member,'role','authenticated')::text,true);
  begin
    perform public.spl_kyc_admin_review();
    raise exception 'Non-admin unexpectedly accessed queue';
  exception when insufficient_privilege then null; end;
  begin
    perform public.spl_kyc_self('report_match');
    raise exception 'Report accepted without request';
  exception when sqlstate '55000' then null; end;
  payload:=public.spl_kyc_self('request');
  request_ref:=(payload->>'request_id')::uuid;
  if request_ref is null or payload->>'manual_review_status' <> 'not_submitted' then raise exception 'Request failed'; end if;
  payload:=public.spl_kyc_self('report_match');
  previous_at:=(payload->>'manual_reported_at')::timestamptz;
  if payload->>'manual_review_status' <> 'awaiting_review' or payload->>'manual_result' <> 'match_reported'
    or previous_at is null or payload->>'pan_status' <> 'required' or payload->>'face_status' <> 'locked' then raise exception 'Report changed identity status or invalid state'; end if;
  begin
    perform public.spl_kyc_self('report_issue');
    raise exception 'Duplicate report accepted';
  exception when sqlstate '55000' then null; end;
  begin
    perform public.spl_kyc_admin_review(0,'all','reviewed',request_ref,previous_at);
    raise exception 'Member reviewed own report';
  exception when insufficient_privilege then null; end;
  perform set_config('request.jwt.claim.sub',reviewer::text,true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',reviewer,'role','authenticated')::text,true);
  payload:=public.spl_kyc_admin_review(0,'awaiting_review');
  if not exists (select 1 from jsonb_array_elements(payload) e where e->>'request_id'=request_ref::text) then raise exception 'Pending filter missing report'; end if;
  begin
    perform public.spl_kyc_admin_review(0,'all','reviewed',request_ref,previous_at - interval '1 second');
    raise exception 'Stale review accepted';
  exception when sqlstate '55000' then null; end;
  perform public.spl_kyc_admin_review(0,'all','follow_up',request_ref,previous_at);
  perform set_config('request.jwt.claim.sub',member::text,true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',member,'role','authenticated')::text,true);
  payload:=public.spl_kyc_self('status');
  if payload->>'manual_review_status' <> 'follow_up' or payload->>'acknowledged_at' is null then raise exception 'Follow-up missing'; end if;
  payload:=public.spl_kyc_self('report_issue');
  report_at:=(payload->>'manual_reported_at')::timestamptz;
  if payload->>'manual_result' <> 'issue_reported' or payload->>'manual_review_status' <> 'awaiting_review'
    or report_at is null or report_at=previous_at or payload->>'manual_reviewed_at' is not null then raise exception 'Re-report failed'; end if;
  perform set_config('request.jwt.claim.sub',reviewer::text,true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',reviewer,'role','authenticated')::text,true);
  begin
    perform public.spl_kyc_admin_review(0,'all','reviewed',request_ref,previous_at);
    raise exception 'Old report timestamp accepted';
  exception when sqlstate '55000' then null; end;
  perform public.spl_kyc_admin_review(0,'all','reviewed',request_ref,report_at);
  perform set_config('request.jwt.claim.sub',member::text,true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',member,'role','authenticated')::text,true);
  payload:=public.spl_kyc_self('status');
  if payload->>'manual_review_status' <> 'reviewed' or payload->>'pan_status' <> 'required'
    or payload->>'face_status' <> 'locked' or payload->>'manual_reviewed_at' is null then raise exception 'Review changed trusted status'; end if;
  begin
    perform public.spl_kyc_self('report_match');
    raise exception 'Reviewed report overwritten';
  exception when sqlstate '55000' then null; end;
  raise notice 'PASS: permissions, request, report, duplicate, filters, stale review, follow-up, resubmission, review, trusted status invariants';
end $test$;
rollback;
select 'manual PAN review transaction rolled back' as result,
  count(*) as kyc_cases, count(*) filter(where pan_status='verified') as verified_pan,
  count(*) filter(where manual_review_status<>'not_submitted') as submitted_reports
from public.spl_kyc_cases;
