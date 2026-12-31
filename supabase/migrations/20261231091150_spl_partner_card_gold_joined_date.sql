-- Canonical joined date for the owner's Partner Card. No new personal-data storage.
-- Preserve prior eligibility, issuance, authentication and EXECUTE grants.
create or replace function spl_partner_private.card_self(p_action text) returns jsonb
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
  'card',case when card.card_id is not null then jsonb_build_object('id',card.card_id,'name',c->>'name','issued_at',card.issued_at,'joined_at',(select u.created_at from auth.users u where u.id=m)) else null end);
end $$;
