-- Digital SPL LEADX partner membership credential. No DOB, PAN, contact, address or avatar in the card.
create schema spl_partner_private;
revoke all on schema spl_partner_private from public,anon,authenticated;
grant usage on schema spl_partner_private to anon,authenticated;
create table spl_partner_private.cards(
 user_id uuid primary key references auth.users(id) on delete cascade,
 card_id uuid not null unique default gen_random_uuid(),
 case_id uuid not null references spl_document_private.cases(id) on delete cascade,
 issued_at timestamptz not null default clock_timestamp()
);
alter table spl_partner_private.cards enable row level security;
revoke all on table spl_partner_private.cards from public,anon,authenticated;

-- Internal, parameterized lookup, NOT granted to either API role. Uses the same current mobile
-- confirmation rules as spl_access_private.my_mobile_status(), including matching consumed proof.
create function spl_partner_private.eligibility(p_uid uuid) returns jsonb
language sql stable security definer set search_path='pg_catalog','pg_temp' as $$
 select jsonb_build_object(
  'active',p.account_status='active',
  'email',coalesce(u.email_confirmed_at is not null and p.email_verified and nullif(btrim(u.email),'') is not null and lower(btrim(p.email))=lower(btrim(u.email)),false),
  'mobile',coalesce(p.mobile_verified,false)
    and coalesce(regexp_replace(p.mobile_number,'[^0-9]','','g') ~ '^(91)?[6-9][0-9]{9}$',false)
    and (exists(select 1 from public.spl_mobile_otp_requests m where m.user_id=p.id and m.status='consumed'
      and m.verified_at is not null and m.consumed_at is not null
      and regexp_replace(m.mobile_e164,'[^0-9]','','g') ~ '^(91)?[6-9][0-9]{9}$'
      and right(regexp_replace(m.mobile_e164,'[^0-9]','','g'),10)=right(regexp_replace(p.mobile_number,'[^0-9]','','g'),10))
      or coalesce(u.phone_confirmed_at is not null and regexp_replace(u.phone,'[^0-9]','','g') ~ '^(91)?[6-9][0-9]{9}$'
      and right(regexp_replace(u.phone,'[^0-9]','','g'),10)=right(regexp_replace(p.mobile_number,'[^0-9]','','g'),10),false)),
  'identity',coalesce(c.status='approved' and c.reviewed_at is not null and c.reviewer_id is not null and c.reviewer_id<>p.id
     and c.submitted_name=coalesce(nullif(p.verified_legal_name,''),p.full_legal_name),false),
  'address',exists(select 1 from public.spl_user_addresses a where a.user_id=p.id and a.verification_status='verified'
     and a.verified_at is not null and nullif(btrim(a.verification_method),'') is not null),
  'case_id',c.id,
  'name',case when c.status='approved' and c.reviewed_at is not null and c.reviewer_id is not null and c.reviewer_id<>p.id
    and c.submitted_name=coalesce(nullif(p.verified_legal_name,''),p.full_legal_name) then c.submitted_name else null end
 )
 from public.profiles p join auth.users u on u.id=p.id
 left join lateral(select id,status,submitted_name,reviewed_at,reviewer_id from spl_document_private.cases c2
   where c2.user_id=p.id order by c2.created_at desc,c2.id desc limit 1)c on true
 where p.id=p_uid
$$;
create function spl_partner_private.is_eligible(p_checks jsonb) returns boolean
language sql immutable set search_path='pg_catalog','pg_temp' as $$
 select coalesce(p_checks @> '{"active":true,"email":true,"mobile":true,"identity":true,"address":true}'::jsonb,false)
$$;

-- Only the authenticated owner of the card can request its details or first issuance.
-- Reissue only if the independently approved KYC case changes; no name snapshots or sensitive fields stored.
create function spl_partner_private.card_self(p_action text) returns jsonb
language plpgsql security definer set search_path='pg_catalog','pg_temp' as $$
declare m uuid:=auth.uid(); c jsonb; current_case uuid; card spl_partner_private.cards%rowtype; eligible boolean;
begin
 if m is null or not spl_access_private.session_ok(false) then
   raise exception 'Active authenticated session required' using errcode='42501';
 end if;
 if p_action is null or p_action not in ('status','issue') then raise exception 'Invalid action' using errcode='22023';end if;
 if p_action='issue' then
   -- Serialize concurrent requests by user; profile lock prevents simultaneous identity edits.
   perform pg_advisory_xact_lock(hashtextextended(m::text,712941));
   perform 1 from public.profiles where id=m for share;
 end if;
 c:=spl_partner_private.eligibility(m);
 eligible:=spl_partner_private.is_eligible(c);
 current_case:=(c->>'case_id')::uuid;
 if eligible and p_action='issue' then
  insert into spl_partner_private.cards(user_id,case_id) values(m,current_case)
  on conflict(user_id) do update set card_id=gen_random_uuid(),case_id=excluded.case_id,issued_at=clock_timestamp()
  where spl_partner_private.cards.case_id is distinct from excluded.case_id;
 end if;
 if eligible then select * into card from spl_partner_private.cards where user_id=m and case_id=current_case;end if;
 return jsonb_build_object('user_id',m,'eligible',eligible,'checks',coalesce(c-'case_id'-'name','{}'::jsonb),
  'card',case when card.card_id is not null then jsonb_build_object('id',card.card_id,'name',c->>'name','issued_at',card.issued_at) else null end);
end $$;
create function public.spl_partner_card(p_action text default 'status') returns jsonb
language sql security invoker set search_path='pg_catalog','pg_temp' as $$
 select spl_partner_private.card_self(p_action)
$$;

-- Anyone with a member-shared random card reference and the displayed name can check a MATCH.
-- Does not return names, identity details, user IDs, check reasons, existence or address / mobile / email.
create function spl_partner_private.card_verify(p_card uuid,p_name text) returns boolean
language plpgsql stable security definer set search_path='pg_catalog','pg_temp' as $$
declare rec spl_partner_private.cards%rowtype; c jsonb;
begin
 if p_card is null or p_name is null or char_length(btrim(p_name)) not between 2 and 120 then return false;end if;
 select * into rec from spl_partner_private.cards where card_id=p_card;
 if not found then return false;end if;
 c:=spl_partner_private.eligibility(rec.user_id);
 return spl_partner_private.is_eligible(c) and (c->>'case_id')::uuid=rec.case_id
   and lower(btrim(p_name))=lower(btrim(c->>'name'));
end $$;
create function public.spl_verify_partner_card(p_card uuid,p_name text) returns boolean
language sql stable security invoker set search_path='pg_catalog','pg_temp' as $$
 select spl_partner_private.card_verify(p_card,p_name)
$$;
revoke all on all functions in schema spl_partner_private from public,anon,authenticated;
revoke all on function public.spl_partner_card(text),public.spl_verify_partner_card(uuid,text) from public,anon,authenticated;
grant execute on function spl_partner_private.card_self(text),public.spl_partner_card(text) to authenticated;
grant execute on function spl_partner_private.card_verify(uuid,text),public.spl_verify_partner_card(uuid,text) to anon,authenticated;
