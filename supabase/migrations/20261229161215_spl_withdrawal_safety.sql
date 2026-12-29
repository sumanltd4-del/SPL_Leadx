-- Protect the paid transition against concurrent reuse of a payment reference.
CREATE UNIQUE INDEX spl_paid_reference_unique ON public.withdrawal_requests
(lower(btrim(payout_reference))) WHERE status='paid' AND payout_reference IS NOT NULL;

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

CREATE OR REPLACE FUNCTION public.admin_get_withdrawal_bank_details(p_request_id uuid)
RETURNS TABLE(account_holder_name text, account_number text, ifsc text, bank_name text, branch_name text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
DECLARE
v_req public.withdrawal_requests%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL OR public.is_account_active() IS NOT TRUE OR NOT EXISTS (
  SELECT 1 FROM public.user_roles r WHERE r.id = auth.uid() AND r.role IN ('admin','super_admin')
  ) THEN
    RAISE EXCEPTION 'Admin access required';
  END IF;
  SELECT *
  INTO v_req
  FROM public.withdrawal_requests
  WHERE id = p_request_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Withdrawal request not found';
  END IF;
  IF v_req.status NOT IN ('pending','processing') THEN
    RAISE EXCEPTION 'Bank details are restricted to open requests';
  END IF;
  IF v_req.payout_method <> 'bank_transfer'
  OR v_req.bank_account_id IS NULL THEN
    RAISE EXCEPTION 'No linked bank account found';
  END IF;
  RETURN QUERY
  SELECT
  b.account_holder_name,
  b.account_number,
  b.ifsc,
  b.bank_name,
  b.branch_name
  FROM public.user_bank_accounts b
  WHERE b.id = v_req.bank_account_id
  AND b.user_id = v_req.user_id
  AND b.status = 'approved';
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Linked bank account is not approved';
  END IF;
END;
$function$;

CREATE OR REPLACE FUNCTION public.admin_update_withdrawal(p_request_id uuid, p_status text, p_admin_note text DEFAULT NULL::text, p_payout_reference text DEFAULT NULL::text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
DECLARE
v_req public.withdrawal_requests%ROWTYPE;
v_bank_status text;
BEGIN
  IF auth.uid() IS NULL OR public.is_account_active() IS NOT TRUE OR NOT EXISTS (
  SELECT 1 FROM public.user_roles r WHERE r.id = auth.uid() AND r.role IN ('admin','super_admin')
  ) THEN
    RAISE EXCEPTION 'Admin access required';
  END IF;
  IF p_status IS NULL OR p_status NOT IN ('processing', 'paid', 'failed', 'rejected') THEN
    RAISE EXCEPTION 'Invalid withdrawal status';
  END IF;
  SELECT *
  INTO v_req
  FROM public.withdrawal_requests
  WHERE id = p_request_id
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Withdrawal request not found';
  END IF;
  -- Safe repeated same-status calls
  IF v_req.status IN ('paid', 'failed', 'rejected') THEN
    IF v_req.status = p_status THEN
      IF p_status = 'paid' AND lower(btrim(v_req.payout_reference)) IS DISTINCT FROM lower(btrim(p_payout_reference)) THEN
        RAISE EXCEPTION 'Payment already recorded with a different reference';
      END IF;
      RETURN v_req.id;
    END IF;
    RAISE EXCEPTION 'Withdrawal already finalized';
  END IF;
  IF v_req.status NOT IN ('pending', 'processing') THEN
    RAISE EXCEPTION 'Invalid current withdrawal state';
  END IF;
  -- Verify approved bank before processing or payout
  IF v_req.payout_method = 'bank_transfer'
  AND p_status IN ('processing', 'paid') THEN
    IF v_req.bank_account_id IS NULL THEN
      RAISE EXCEPTION
      'No linked approved bank account. Reject this request and ask the user to submit a new withdrawal.';
    END IF;
    SELECT status
    INTO v_bank_status
    FROM public.user_bank_accounts
    WHERE id = v_req.bank_account_id
    AND user_id = v_req.user_id
    FOR UPDATE;
    IF NOT FOUND OR v_bank_status <> 'approved' THEN
      RAISE EXCEPTION
      'Linked bank account is no longer approved. Payout blocked.';
    END IF;
  END IF;
  -- Processing: no wallet movement
  IF p_status = 'processing' THEN
    IF v_req.status = 'processing' THEN RETURN v_req.id; END IF;
    UPDATE public.withdrawal_requests
    SET
    status = 'processing',
    admin_note = p_admin_note,
    updated_at = now()
    WHERE id = p_request_id;
    RETURN p_request_id;
  END IF;
  -- Paid: update total withdrawn
  IF p_status = 'paid' THEN
    p_payout_reference := btrim(p_payout_reference);
    IF coalesce(p_payout_reference, '') = '' OR length(p_payout_reference) > 128 OR p_payout_reference ~ '[[:cntrl:]]' THEN
      RAISE EXCEPTION 'Actual payout reference required';
    END IF;
    UPDATE public.wallet_accounts
    SET
    total_withdrawn = total_withdrawn + v_req.amount,
    updated_at = now()
    WHERE user_id = v_req.user_id;
    IF NOT FOUND THEN RAISE EXCEPTION 'Wallet account not found for payout'; END IF;
    UPDATE public.withdrawal_requests
    SET
    status = 'paid',
    payout_reference = p_payout_reference,
    admin_note = p_admin_note,
    paid_at = now(),
    updated_at = now()
    WHERE id = p_request_id;
    RETURN p_request_id;
  END IF;
  -- Failed / rejected: refund exactly once
  IF p_status IN ('failed', 'rejected') THEN
    UPDATE public.wallet_accounts
    SET
    balance = balance + v_req.amount,
    updated_at = now()
    WHERE user_id = v_req.user_id;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Wallet account not found for refund';
    END IF;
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
    v_req.user_id,
    'credit',
    'withdrawal_refund',
    v_req.amount,
    'completed',
    'Withdrawal ' || p_status || ' - automatic wallet refund',
    v_req.id,
    'withdrawal-refund:' || v_req.id::text
    );
    UPDATE public.withdrawal_requests
    SET
    status = p_status,
    admin_note = p_admin_note,
    refunded_at = now(),
    updated_at = now()
    WHERE id = p_request_id;
    RETURN p_request_id;
  END IF;
  RETURN p_request_id;
END;
$function$;
