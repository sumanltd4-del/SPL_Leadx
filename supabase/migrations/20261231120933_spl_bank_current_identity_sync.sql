-- One authoritative name for bank forms and server validation. Do not mutate Auth metadata,
-- historic bank records, approved payouts, provider-verified fields or verification flags.
create schema if not exists spl_bank_private;
revoke all on schema spl_bank_private from public, anon, authenticated;
grant usage on schema spl_bank_private to authenticated;
create function spl_bank_private.normalize(p_name text) returns text
language sql immutable set search_path='pg_catalog','pg_temp' as $$
 select nullif(lower(regexp_replace(btrim(p_name),'[[:space:]]+',' ','g')),'')
$$;
create function spl_bank_private.identity(p_user uuid) returns jsonb
language sql stable security definer set search_path='pg_catalog','pg_temp' as $$
 select jsonb_build_object(
  'name',case when c.status='approved' then
    case when c.reviewed_at is not null and c.reviewer_id is not null and c.reviewer_id<>p.id
      and spl_bank_private.normalize(c.submitted_name)=spl_bank_private.normalize(coalesce(nullif(btrim(p.verified_legal_name),''),nullif(btrim(p.full_legal_name),'')))
      then c.submitted_name else null end
    else coalesce(nullif(btrim(p.verified_legal_name),''),nullif(btrim(p.full_legal_name),'')) end,
  'source',case when c.status='approved' then
    case when c.reviewed_at is not null and c.reviewer_id is not null and c.reviewer_id<>p.id
      and spl_bank_private.normalize(c.submitted_name)=spl_bank_private.normalize(coalesce(nullif(btrim(p.verified_legal_name),''),nullif(btrim(p.full_legal_name),'')))
    then 'manual_document' else 'identity_conflict' end
  when nullif(btrim(p.verified_legal_name),'') is not null then 'verified_profile'
  when nullif(btrim(p.full_legal_name),'') is not null then 'registered_profile' else 'unavailable' end)
 from public.profiles p
 left join lateral(select status,submitted_name,reviewed_at,reviewer_id from spl_document_private.cases
   where user_id=p.id order by created_at desc,id desc limit 1)c on true
 where p.id=p_user
$$;
create function spl_bank_private.matches(p_user uuid,p_holder text) returns boolean
language sql stable security definer set search_path='pg_catalog','pg_temp' as $$
 select coalesce(spl_bank_private.normalize(p_holder)=spl_bank_private.normalize(spl_bank_private.identity(p_user)->>'name'),false)
$$;
create function spl_bank_private.my_context() returns jsonb
language plpgsql stable security definer set search_path='pg_catalog','pg_temp' as $$
declare m uuid:=auth.uid(); v_identity jsonb;
begin
 if not spl_access_private.session_ok(false) then raise exception 'Active authenticated session required' using errcode='42501';end if;
 v_identity:=spl_bank_private.identity(m);
 return jsonb_build_object('user_id',m,'name',v_identity->>'name','source',coalesce(v_identity->>'source','unavailable'),
  'pending_change',exists(select 1 from public.bank_change_requests where user_id=m and status='pending'),
  'approved_bank_matches',(select spl_bank_private.matches(m,b.account_holder_name) from public.user_bank_accounts b where b.user_id=m and b.status='approved' limit 1));
end $$;
create function public.spl_my_bank_context() returns jsonb
language sql stable security invoker set search_path='pg_catalog','pg_temp' as $$
 select spl_bank_private.my_context()
$$;

-- Existing owner-only full bank review; scoped read-only staff use their own workspace.
create function spl_bank_private.admin_queue() returns jsonb
language plpgsql stable security definer set search_path='pg_catalog','pg_temp' as $$
begin
 if not spl_access_private.is_owner() or not spl_access_private.session_ok(true) then
  raise exception 'Super Admin MFA required' using errcode='42501';end if;
 return coalesce((select jsonb_agg(to_jsonb(q)||jsonb_build_object(
  'profile_name',spl_bank_private.identity(q.user_id)->>'name',
  'name_source',spl_bank_private.identity(q.user_id)->>'source',
  'name_matches',spl_bank_private.matches(q.user_id,q.account_holder_name)) order by q.created_at)
  from public.admin_get_bank_account_requests() q),'[]'::jsonb);
end $$;
create function public.spl_admin_bank_queue() returns jsonb
language sql stable security invoker set search_path='pg_catalog','pg_temp' as $$
 select spl_bank_private.admin_queue()
$$;
revoke all on all functions in schema spl_bank_private from public,anon,authenticated;
revoke all on function public.spl_my_bank_context(),public.spl_admin_bank_queue() from public,anon,authenticated;
grant execute on function spl_bank_private.my_context(),spl_bank_private.admin_queue(),public.spl_my_bank_context(),public.spl_admin_bank_queue() to authenticated;


CREATE OR REPLACE FUNCTION public.submit_user_bank_account(p_account_holder_name text, p_account_number text, p_ifsc text, p_bank_name text DEFAULT NULL::text, p_branch_name text DEFAULT NULL::text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
v_uid uuid := auth.uid();
v_id uuid;
v_account_number text :=
regexp_replace(coalesce(p_account_number, ''), '\s', '', 'g');
v_ifsc text := upper(trim(coalesce(p_ifsc, '')));
v_holder text := trim(coalesce(p_account_holder_name, ''));
v_verified_name text;
BEGIN
IF v_uid IS NULL OR NOT spl_access_private.session_ok(false) THEN
RAISE EXCEPTION 'Active authenticated session required' USING ERRCODE='42501';
END IF;

IF length(v_holder) < 2 THEN
RAISE EXCEPTION 'Valid account holder name required';
END IF;

-- Fetch the user's authoritative legal name.
PERFORM 1 FROM public.profiles WHERE id=v_uid FOR UPDATE;
v_verified_name:=spl_bank_private.identity(v_uid)->>'name';
IF v_verified_name IS NULL THEN
 RAISE EXCEPTION 'Current profile identity unavailable. Review your Personal Information or contact support.';
END IF;
IF NOT spl_bank_private.matches(v_uid,v_holder) THEN
 RAISE EXCEPTION 'Bank holder name must match the current profile name. Refresh Bank Details and try again.';
END IF;
IF v_account_number !~ '^[0-9]{6,30}$' THEN
RAISE EXCEPTION 'Valid bank account number required';
END IF;

IF v_ifsc !~ '^[A-Z]{4}0[A-Z0-9]{6}$' THEN
RAISE EXCEPTION 'Valid IFSC code required';
END IF;

IF EXISTS (
SELECT 1
FROM public.user_bank_accounts
WHERE user_id = v_uid
AND status = 'approved'
) THEN
RAISE EXCEPTION
'Approved bank account is locked. Contact customer care for a bank change';
END IF;

IF EXISTS (
SELECT 1
FROM public.user_bank_accounts
WHERE user_id = v_uid
AND status = 'pending'
) THEN
RAISE EXCEPTION
'A bank account submission is already pending';
END IF;

INSERT INTO public.user_bank_accounts (
user_id,
account_holder_name,
account_number,
ifsc,
bank_name,
branch_name,
status
)
VALUES (
v_uid,
v_holder,
v_account_number,
v_ifsc,
NULLIF(trim(coalesce(p_bank_name, '')), ''),
NULLIF(trim(coalesce(p_branch_name, '')), ''),
'pending'
)
RETURNING id INTO v_id;

RETURN v_id;
END;
$function$;


CREATE OR REPLACE FUNCTION public.submit_bank_change_request(p_account_holder_name text, p_account_number text, p_ifsc text, p_reason text, p_bank_name text DEFAULT NULL::text, p_branch_name text DEFAULT NULL::text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
v_uid uuid := auth.uid();
v_current_bank uuid;
v_request_id uuid;
v_account_number text :=
regexp_replace(coalesce(p_account_number, ''), '\s', '', 'g');
v_ifsc text := upper(trim(coalesce(p_ifsc, '')));
v_holder text := trim(coalesce(p_account_holder_name, ''));
v_reason text := trim(coalesce(p_reason, ''));
v_verified_name text;
BEGIN
IF v_uid IS NULL OR NOT spl_access_private.session_ok(false) THEN
RAISE EXCEPTION 'Active authenticated session required' USING ERRCODE='42501';
END IF;

IF length(v_holder) < 2 THEN
RAISE EXCEPTION 'Valid account holder name required';
END IF;

PERFORM 1 FROM public.profiles WHERE id=v_uid FOR UPDATE;
v_verified_name:=spl_bank_private.identity(v_uid)->>'name';
IF v_verified_name IS NULL THEN
 RAISE EXCEPTION 'Current profile identity unavailable. Review your Personal Information or contact support.';
END IF;
IF NOT spl_bank_private.matches(v_uid,v_holder) THEN
 RAISE EXCEPTION 'Bank holder name must match the current profile name. Refresh Bank Details and try again.';
END IF;
IF v_account_number !~ '^[0-9]{6,30}$' THEN
RAISE EXCEPTION 'Valid account number required';
END IF;

IF v_ifsc !~ '^[A-Z]{4}0[A-Z0-9]{6}$' THEN
RAISE EXCEPTION 'Valid IFSC required';
END IF;

IF length(v_reason) < 5 THEN
RAISE EXCEPTION 'Please provide a valid reason';
END IF;

SELECT id
INTO v_current_bank
FROM public.user_bank_accounts
WHERE user_id = v_uid
AND status = 'approved'
FOR UPDATE;

IF NOT FOUND THEN
RAISE EXCEPTION 'No approved bank account found';
END IF;

IF EXISTS (
SELECT 1
FROM public.bank_change_requests
WHERE user_id = v_uid
AND status = 'pending'
) THEN
RAISE EXCEPTION
'A bank change request is already pending';
END IF;

INSERT INTO public.bank_change_requests (
user_id,
current_bank_account_id,
requested_account_holder_name,
requested_account_number,
requested_ifsc,
requested_bank_name,
requested_branch_name,
reason
)
VALUES (
v_uid,
v_current_bank,
v_holder,
v_account_number,
v_ifsc,
NULLIF(trim(coalesce(p_bank_name, '')), ''),
NULLIF(trim(coalesce(p_branch_name, '')), ''),
v_reason
)
RETURNING id INTO v_request_id;

RETURN v_request_id;
END;
$function$;


CREATE OR REPLACE FUNCTION public.admin_get_bank_account_requests()
RETURNS TABLE(request_type text, request_id uuid, user_id uuid, account_holder_name text, account_number text, ifsc text, bank_name text, branch_name text, reason text, created_at timestamp with time zone)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
IF NOT spl_access_private.is_owner() OR NOT spl_access_private.session_ok(true) THEN
RAISE EXCEPTION 'Super Admin MFA required' USING ERRCODE='42501';
END IF;

RETURN QUERY

SELECT
'new_bank'::text,
b.id,
b.user_id,
b.account_holder_name,
b.account_number,
b.ifsc,
b.bank_name,
b.branch_name,
NULL::text,
b.submitted_at
FROM public.user_bank_accounts b
WHERE b.status = 'pending'

UNION ALL

SELECT
'bank_change'::text,
c.id,
c.user_id,
c.requested_account_holder_name,
c.requested_account_number,
c.requested_ifsc,
c.requested_bank_name,
c.requested_branch_name,
c.reason,
c.created_at
FROM public.bank_change_requests c
WHERE c.status = 'pending'

ORDER BY 10 ASC;
END;
$function$;


CREATE OR REPLACE FUNCTION public.admin_review_bank_account(p_bank_account_id uuid, p_decision text, p_rejection_reason text DEFAULT NULL::text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
v_admin uuid := auth.uid();
v_bank public.user_bank_accounts%ROWTYPE;
v_decision text := lower(trim(coalesce(p_decision, '')));
BEGIN
IF NOT spl_access_private.is_owner() OR NOT spl_access_private.session_ok(true) THEN
RAISE EXCEPTION 'Super Admin MFA required' USING ERRCODE='42501';
END IF;

IF v_decision NOT IN ('approved', 'rejected') THEN
RAISE EXCEPTION 'Decision must be approved or rejected';
END IF;

-- Match the profile lock order used by submissions and KYC approval.
PERFORM 1 FROM public.profiles p WHERE p.id=(select b.user_id from public.user_bank_accounts b where b.id=p_bank_account_id) FOR SHARE;
SELECT *
INTO v_bank
FROM public.user_bank_accounts
WHERE id = p_bank_account_id
FOR UPDATE;

IF NOT FOUND THEN
RAISE EXCEPTION 'Bank account not found';
END IF;

IF v_bank.status <> 'pending' THEN
RAISE EXCEPTION 'Only pending bank accounts can be reviewed';
END IF;

IF v_decision = 'approved' THEN
IF NOT spl_bank_private.matches(v_bank.user_id,v_bank.account_holder_name) THEN
 RAISE EXCEPTION 'Bank holder name no longer matches the current profile name. Reject with a reason and request resubmission.';
END IF;
IF EXISTS (
SELECT 1
FROM public.user_bank_accounts
WHERE user_id = v_bank.user_id
AND status = 'approved'
) THEN
RAISE EXCEPTION 'User already has an approved bank account';
END IF;

UPDATE public.user_bank_accounts
SET
status = 'approved',
reviewed_at = now(),
reviewed_by = v_admin,
rejection_reason = NULL,
updated_at = now()
WHERE id = p_bank_account_id;

ELSE
UPDATE public.user_bank_accounts
SET
status = 'rejected',
reviewed_at = now(),
reviewed_by = v_admin,
rejection_reason = NULLIF(trim(coalesce(p_rejection_reason, '')), ''),
updated_at = now()
WHERE id = p_bank_account_id;
END IF;

INSERT INTO public.bank_account_audit_logs (
user_id,
admin_user_id,
action,
new_bank_account_id,
reason
)
VALUES (
v_bank.user_id,
v_admin,
v_decision,
v_bank.id,
CASE
WHEN v_decision = 'rejected'
THEN NULLIF(trim(coalesce(p_rejection_reason, '')), '')
ELSE 'Initial bank account approval'
END
);

RETURN p_bank_account_id;
END;
$function$;


CREATE OR REPLACE FUNCTION public.admin_review_bank_change_request(p_request_id uuid, p_decision text, p_admin_note text DEFAULT NULL::text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
v_admin uuid := auth.uid();
v_request public.bank_change_requests%ROWTYPE;
v_old_bank public.user_bank_accounts%ROWTYPE;
v_new_bank_id uuid;
v_decision text := lower(trim(coalesce(p_decision, '')));
BEGIN
IF NOT spl_access_private.is_owner() OR NOT spl_access_private.session_ok(true) THEN
RAISE EXCEPTION 'Super Admin MFA required' USING ERRCODE='42501';
END IF;

IF v_decision NOT IN ('approved', 'rejected') THEN
RAISE EXCEPTION 'Decision must be approved or rejected';
END IF;

PERFORM 1 FROM public.profiles p WHERE p.id=(select c.user_id from public.bank_change_requests c where c.id=p_request_id) FOR SHARE;
SELECT *
INTO v_request
FROM public.bank_change_requests
WHERE id = p_request_id
FOR UPDATE;

IF NOT FOUND THEN
RAISE EXCEPTION 'Bank change request not found';
END IF;

IF v_request.status <> 'pending' THEN
RAISE EXCEPTION 'Request has already been reviewed';
END IF;

IF v_decision = 'rejected' THEN
UPDATE public.bank_change_requests
SET
status = 'rejected',
reviewed_at = now(),
reviewed_by = v_admin,
admin_note = p_admin_note
WHERE id = p_request_id;

INSERT INTO public.bank_account_audit_logs (
user_id,
admin_user_id,
action,
old_bank_account_id,
reason
)
VALUES (
v_request.user_id,
v_admin,
'rejected',
v_request.current_bank_account_id,
coalesce(p_admin_note, 'Bank change request rejected')
);

RETURN p_request_id;
END IF;

IF NOT spl_bank_private.matches(v_request.user_id,v_request.requested_account_holder_name) THEN
 RAISE EXCEPTION 'Bank holder name no longer matches the current profile name. Reject with a reason and request resubmission.';
END IF;
-- Lock the currently approved bank account.
SELECT *
INTO v_old_bank
FROM public.user_bank_accounts
WHERE id = v_request.current_bank_account_id
AND user_id = v_request.user_id
AND status = 'approved'
FOR UPDATE;

IF NOT FOUND THEN
RAISE EXCEPTION 'Current approved bank account not found';
END IF;

-- Block replacement while an associated payout is active.
IF EXISTS (
SELECT 1
FROM public.withdrawal_requests
WHERE bank_account_id = v_old_bank.id
AND user_id = v_request.user_id
AND status IN ('pending', 'processing')
) THEN
RAISE EXCEPTION
'Bank replacement blocked: an associated withdrawal is pending or processing. Resolve the withdrawal first.';
END IF;

-- Retire the old account; preserve its history.
UPDATE public.user_bank_accounts
SET
status = 'replaced',
replaced_at = now(),
replaced_by = v_admin,
updated_at = now()
WHERE id = v_old_bank.id;

-- Insert the replacement as approved.
INSERT INTO public.user_bank_accounts (
user_id,
account_holder_name,
account_number,
ifsc,
bank_name,
branch_name,
status,
reviewed_at,
reviewed_by
)
VALUES (
v_request.user_id,
v_request.requested_account_holder_name,
v_request.requested_account_number,
v_request.requested_ifsc,
v_request.requested_bank_name,
v_request.requested_branch_name,
'approved',
now(),
v_admin
)
RETURNING id INTO v_new_bank_id;

UPDATE public.bank_change_requests
SET
status = 'approved',
reviewed_at = now(),
reviewed_by = v_admin,
admin_note = p_admin_note
WHERE id = p_request_id;

INSERT INTO public.bank_account_audit_logs (
user_id,
admin_user_id,
action,
old_bank_account_id,
new_bank_account_id,
reason
)
VALUES (
v_request.user_id,
v_admin,
'replaced',
v_old_bank.id,
v_new_bank_id,
coalesce(p_admin_note, v_request.reason)
);

RETURN p_request_id;
END;
$function$;


CREATE OR REPLACE FUNCTION public.get_my_bank_accounts()
RETURNS TABLE(id uuid, account_holder_name text, masked_account_number text, ifsc text, bank_name text, branch_name text, status text, submitted_at timestamp with time zone, rejection_reason text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
v_uid uuid := auth.uid();
BEGIN
IF v_uid IS NULL OR NOT spl_access_private.session_ok(false) THEN
RAISE EXCEPTION 'Active authenticated session required' USING ERRCODE='42501';
END IF;

RETURN QUERY
SELECT
b.id,
b.account_holder_name,
'•••• ' || right(b.account_number, 4),
b.ifsc,
b.bank_name,
b.branch_name,
b.status,
b.submitted_at,
b.rejection_reason
FROM public.user_bank_accounts b
WHERE b.user_id = v_uid
ORDER BY b.created_at DESC;
END;
$function$;


CREATE OR REPLACE FUNCTION public.create_withdrawal_request(p_amount numeric, p_method text, p_payout_details jsonb, p_idempotency_key text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
DECLARE
v_uid uuid := auth.uid();
v_balance numeric;
v_request_id uuid;
v_existing_id uuid;
v_method text;
v_bank_id uuid;
v_bank_details jsonb;
v_bank_record record;
BEGIN
IF v_uid IS NULL OR public.is_account_active() IS NOT TRUE THEN
RAISE EXCEPTION 'Authentication required';
END IF;
IF p_amount IS NULL OR p_amount < 50 THEN
RAISE EXCEPTION 'Minimum withdrawal amount is INR 50';
END IF;
IF p_amount::text IN ('NaN','Infinity','-Infinity') OR p_amount <> round(p_amount, 2) THEN
RAISE EXCEPTION 'Invalid withdrawal amount';
END IF;
v_method := lower(trim(p_method));
IF v_method IS NULL OR v_method NOT IN ('upi', 'bank_transfer', 'google_play') THEN
RAISE EXCEPTION 'Invalid payout method';
END IF;
IF coalesce(jsonb_typeof(p_payout_details), '') <> 'object' THEN
RAISE EXCEPTION 'Valid payout details required';
END IF;
IF p_idempotency_key IS NULL
OR length(trim(p_idempotency_key)) < 10
OR length(trim(p_idempotency_key)) > 128 THEN
RAISE EXCEPTION 'Valid idempotency key required';
END IF;
-- Validate non-bank payout methods
IF v_method = 'upi'
AND coalesce(p_payout_details->>'upi_id', '') !~ '^[A-Za-z0-9_.-]+@[A-Za-z0-9_.-]+$' THEN
RAISE EXCEPTION 'UPI ID required';
END IF;
IF v_method = 'google_play'
AND coalesce(p_payout_details->>'recipient_email', '') !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$' THEN
RAISE EXCEPTION 'Redeem code recipient email required';
END IF;
IF v_method = 'upi' THEN
p_payout_details := jsonb_build_object('upi_id',p_payout_details->>'upi_id');
ELSIF v_method = 'google_play' THEN
p_payout_details := jsonb_build_object('recipient_email',p_payout_details->>'recipient_email');
END IF;
-- Lock wallet
SELECT balance
INTO v_balance
FROM public.wallet_accounts
WHERE user_id = v_uid
FOR UPDATE;
IF NOT FOUND THEN
RAISE EXCEPTION 'Wallet account not found';
END IF;
-- Return existing request before checking current bank
SELECT id
INTO v_existing_id
FROM public.withdrawal_requests
WHERE user_id = v_uid
AND idempotency_key = p_idempotency_key;
IF FOUND THEN
IF NOT EXISTS (SELECT 1 FROM public.withdrawal_requests w WHERE w.id=v_existing_id
AND w.amount=p_amount AND w.payout_method=v_method
AND (v_method='bank_transfer' OR w.payout_details=p_payout_details)) THEN
RAISE EXCEPTION 'Request key already used for a different withdrawal';
END IF;
RETURN v_existing_id;
END IF;
IF v_balance < p_amount THEN
RAISE EXCEPTION 'Insufficient wallet balance';
END IF;
-- Use only the approved bank account
IF v_method = 'bank_transfer' THEN
PERFORM 1 FROM public.profiles WHERE id=v_uid FOR SHARE;
SELECT
id,
user_id,
account_holder_name,
account_number,
ifsc,
bank_name,
branch_name,
status
INTO v_bank_record
FROM public.user_bank_accounts
WHERE user_id = v_uid
AND status = 'approved'
FOR UPDATE;
IF NOT FOUND THEN
RAISE EXCEPTION
'No approved bank account found. Please submit your bank details and wait for admin approval.';
END IF;
IF NOT spl_bank_private.matches(v_uid,v_bank_record.account_holder_name) THEN
 RAISE EXCEPTION 'Approved bank holder name no longer matches your profile. Request a bank change before new bank withdrawals.';
END IF;
v_bank_id := v_bank_record.id;
-- Store only masked bank details in withdrawal history
v_bank_details := jsonb_build_object(
'account_holder_name', v_bank_record.account_holder_name,
'account_number',
'********' || right(v_bank_record.account_number, 4),
'ifsc', v_bank_record.ifsc,
'bank_name', v_bank_record.bank_name,
'branch_name', v_bank_record.branch_name
);
ELSE
v_bank_id := NULL;
v_bank_details := p_payout_details;
END IF;
-- Create withdrawal request
INSERT INTO public.withdrawal_requests (
user_id,
amount,
payout_method,
payout_details,
bank_account_id,
status,
idempotency_key
)
VALUES (
v_uid,
p_amount,
v_method,
v_bank_details,
v_bank_id,
'pending',
p_idempotency_key
)
RETURNING id INTO v_request_id;
-- Debit wallet
UPDATE public.wallet_accounts
SET
balance = balance - p_amount,
updated_at = now()
WHERE user_id = v_uid;
-- Record debit transaction
INSERT INTO public.wallet_transactions (
user_id,
transaction_type,
category,
amount,
status,
description,
reference_id,
idempotency_key
)
VALUES (
v_uid,
'debit',
'withdrawal',
p_amount,
'completed',
'Withdrawal request submitted',
v_request_id,
'withdrawal-debit:' || v_request_id::text
);
RETURN v_request_id;
END;
$function$;


revoke execute on function public.get_my_bank_accounts(),public.submit_user_bank_account(text,text,text,text,text),public.submit_bank_change_request(text,text,text,text,text,text),public.admin_get_bank_account_requests(),public.admin_review_bank_account(uuid,text,text),public.admin_review_bank_change_request(uuid,text,text),public.create_withdrawal_request(numeric,text,jsonb,text) from public,anon;
grant execute on function public.get_my_bank_accounts(),public.submit_user_bank_account(text,text,text,text,text),public.submit_bank_change_request(text,text,text,text,text,text),public.admin_get_bank_account_requests(),public.admin_review_bank_account(uuid,text,text),public.admin_review_bank_change_request(uuid,text,text),public.create_withdrawal_request(numeric,text,jsonb,text) to authenticated;
