-- Dates are inclusive calendar days in India. Read access remains subject to wallet RLS.
create function public.spl_wallet_history(
  p_search text default '', p_from date default null, p_to date default null,
  p_type text default null, p_before timestamptz default null, p_before_id uuid default null,
  p_month date default null
) returns jsonb language plpgsql stable security invoker set search_path=pg_catalog,pg_temp as $$
declare
  member uuid := auth.uid();
  needle text := lower(btrim(coalesce(p_search,'')));
  first_day date := p_from;
  after_day date := p_to+1;
  items jsonb;
  pending numeric;
begin
  if member is null or public.is_account_active() is not true then
    raise exception 'Active account required' using errcode='42501';
  end if;
  if p_month is not null then
    first_day := date_trunc('month',p_month::timestamp)::date;
    after_day := (first_day + interval '1 month')::date;
    needle := ''; p_type := null; p_before := null; p_before_id := null;
  end if;
  if first_day >= after_day or length(needle)>100 or p_type not in ('credit','debit')
     or (p_before is null) <> (p_before_id is null) then
    raise exception 'Invalid wallet filters' using errcode='22023';
  end if;
  select coalesce(jsonb_agg(x order by x.created_at desc,x.id desc),'[]'::jsonb) into items
  from (
    select t.id,t.created_at,t.category,t.transaction_type,t.status,t.amount,
           case when p_month is null then t.description end as description
    from public.wallet_transactions t
    where t.user_id=member
      and (first_day is null or t.created_at >= (first_day::timestamp at time zone 'Asia/Kolkata'))
      and (after_day is null or t.created_at < (after_day::timestamp at time zone 'Asia/Kolkata'))
      and (p_type is null or t.transaction_type=p_type)
      and (p_before is null or (t.created_at,t.id)<(p_before,p_before_id))
      and (needle='' or strpos(lower(concat_ws(' ',t.id,t.reference_id,t.description,t.category,
                 replace(t.category,'_',' '),t.status,t.amount)),needle)>0)
    order by t.created_at desc,t.id desc
    limit case when p_month is null then 51 else null end
  ) x;
  select coalesce(sum(amount),0) into pending from public.wallet_transactions
    where user_id=member and transaction_type='credit' and status='pending';
  return jsonb_build_object('items',items,'pending',pending,'as_of',now());
end $$;
revoke all on function public.spl_wallet_history(text,date,date,text,timestamptz,uuid,date) from public,anon;
grant execute on function public.spl_wallet_history(text,date,date,text,timestamptz,uuid,date) to authenticated;