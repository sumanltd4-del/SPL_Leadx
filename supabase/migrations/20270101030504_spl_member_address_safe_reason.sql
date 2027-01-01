-- Return only a fixed member-facing reason code, never private reviewer data.
-- The member must own the row and hold a current active session.
create function spl_experience_private.my_address_reason()
returns text language sql stable security definer set search_path='pg_catalog','pg_temp' as $$
 select case when a.verification_note in ('incomplete','mismatch','evidence_required','unverifiable')
             then a.verification_note else null end
 from public.spl_user_addresses a
 where a.user_id=auth.uid()
   and a.verification_status in ('verification_required','rejected')
   and public.is_account_active()
   and spl_access_private.session_ok(false);
$$;
create function public.spl_my_address_reason()
returns text language sql stable security invoker set search_path='pg_catalog','pg_temp' as $$
 select spl_experience_private.my_address_reason();
$$;
revoke all on function spl_experience_private.my_address_reason(), public.spl_my_address_reason() from public,anon,authenticated;
grant execute on function spl_experience_private.my_address_reason(), public.spl_my_address_reason() to authenticated;
