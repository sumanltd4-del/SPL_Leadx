-- Read one member-owned wallet entry and its related milestones.
create function public.spl_wallet_transaction_detail(p_id uuid)
returns jsonb language plpgsql stable security definer set search_path=pg_catalog,pg_temp as $$
declare
  owner_id uuid := auth.uid();
  tx public.wallet_transactions%rowtype;
  source_data jsonb;
begin
  if owner_id is null or public.is_account_active() is not true then
    raise exception 'Active account required' using errcode='42501';
  end if;
  select * into tx from public.wallet_transactions t where t.id=p_id and t.user_id=owner_id;
  if not found then return null; end if;
  if tx.category in ('withdrawal','withdrawal_refund') then
    select jsonb_build_object(
      'started_at',w.created_at,'state',w.status,'method',w.payout_method,
      'paid_at',w.paid_at,'refunded_at',w.refunded_at,
      'payout_reference',case when w.status='paid' then w.payout_reference end,
      'processing_at',(select min(e.created_at) from public.spl_withdrawal_events e
        where e.request_id=w.id and e.member_id=owner_id and e.status='processing'),
      'related_id',(select t.id from public.wallet_transactions t
        where t.user_id=owner_id and t.reference_id=w.id and t.category=
          case when tx.category='withdrawal' then 'withdrawal_refund' else 'withdrawal' end
        order by t.created_at,t.id limit 1)
    ) into source_data from public.withdrawal_requests w
    where w.id=tx.reference_id and w.user_id=owner_id;
  elsif tx.category='task_reward' then
    select jsonb_build_object('started_at',l.created_at,'reviewed_at',l.reviewed_at)
    into source_data from public.lead_submissions l
    where l.id=tx.reference_id and l.partner_user_id=owner_id;
  elsif tx.category='referral_reward' then
    select jsonb_build_object('started_at',r.created_at,'eligible_at',r.eligible_at,'reviewed_at',r.reviewed_at)
    into source_data from public.referral_relationships r
    where r.id=tx.reference_id and r.referrer_user_id=owner_id;
  end if;
  return jsonb_strip_nulls(jsonb_build_object(
    'id',tx.id,'type',tx.transaction_type,'category',tx.category,'amount',tx.amount,
    'status',tx.status,'description',tx.description,'created_at',tx.created_at,
    'reference_id',tx.reference_id,'source',source_data,'as_of',now()
  ));
end $$;
revoke all on function public.spl_wallet_transaction_detail(uuid) from public,anon,authenticated;
grant execute on function public.spl_wallet_transaction_detail(uuid) to authenticated;
