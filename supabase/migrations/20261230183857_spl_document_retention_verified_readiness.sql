-- Require an observed successful retention run before accepting real documents.
-- The named job already exists after the secure manual document migration.
select cron.alter_job(job_id := (select jobid from cron.job where jobname='spl-manual-document-retention'),
  schedule := '*/5 * * * *');

create function spl_document_private.readiness_checks() returns jsonb
language sql stable security definer set search_path=pg_catalog,pg_temp as $$
 with job as (
   select j.jobid from cron.job j
   where j.jobname='spl-manual-document-retention' and j.active
     and j.command='select spl_document_private.sweep()' and j.database=current_database()
     and j.schedule='*/5 * * * *'
 ), runs as (
   select max(r.end_time) as last_success
   from cron.job_run_details r join job j on r.jobid=j.jobid
   where r.status='succeeded' and r.end_time>now()-interval '20 minutes'
 )
 select jsonb_build_object(
   'mfa_enrolled',exists(select 1 from spl_access_private.owners o join auth.mfa_factors f on f.user_id=o.user_id
     join public.user_roles r on r.id=o.user_id and r.role='admin' join public.profiles p on p.id=o.user_id
     where f.status::text='verified' and p.account_status='active'),
   'encryption_key',exists(select 1 from vault.secrets where name='spl_manual_document_key_v1'),
   'retention_scheduled',exists(select 1 from job) and current_setting('cron.launch_active_jobs',true)='on'
      and current_setting('cron.log_run',true)='on',
   'retention_recent_success',(select last_success is not null from runs),
   'last_cron_success',(select last_success from runs),
   'retention_heartbeat',coalesce((select last_sweep>now()-interval '20 minutes' from spl_document_private.config where singleton),false),
   'logging_safe',coalesce(current_setting('log_statement') in ('none','ddl')
      and current_setting('log_parameter_max_length_on_error')='0'
      and current_setting('log_min_duration_statement')='-1'
      and current_setting('log_min_duration_sample')='-1'
      and current_setting('log_transaction_sample_rate')='0',false)
 )
$$;
revoke all on function spl_document_private.readiness_checks() from public,anon,authenticated,service_role;

create function spl_document_private.checks_pass(p_checks jsonb) returns boolean
language sql immutable set search_path=pg_catalog,pg_temp as $$
 select coalesce((p_checks->>'mfa_enrolled')::boolean
 and (p_checks->>'encryption_key')::boolean
 and (p_checks->>'retention_scheduled')::boolean
 and (p_checks->>'retention_recent_success')::boolean
 and (p_checks->>'retention_heartbeat')::boolean
 and (p_checks->>'logging_safe')::boolean,false)
$$;
revoke all on function spl_document_private.checks_pass(jsonb) from public,anon,authenticated,service_role;

create or replace function spl_document_private.ready() returns boolean
language sql stable security definer set search_path=pg_catalog,pg_temp as $$
 select coalesce((select enabled from spl_document_private.config where singleton),false)
 and spl_document_private.checks_pass(spl_document_private.readiness_checks())
$$;
revoke all on function spl_document_private.ready() from public,anon,authenticated,service_role;

create function spl_document_private.health() returns jsonb
language plpgsql stable security definer set search_path=pg_catalog,pg_temp as $$
declare c jsonb;
begin
 if not spl_access_private.is_owner() or not spl_access_private.session_ok(true) then
   raise exception 'Super Admin MFA required' using errcode='42501';
 end if;
 c:=spl_document_private.readiness_checks();
 return jsonb_build_object('checks',c,'can_enable',spl_document_private.checks_pass(c),
    'ready',spl_document_private.ready(),'enabled',(select enabled from spl_document_private.config where singleton),
    'last_sweep',(select last_sweep from spl_document_private.config where singleton),
    'retained_cases',(select count(*) from spl_document_private.evidence),'capacity',50);
end $$;
revoke all on function spl_document_private.health() from public,anon,authenticated,service_role;
grant execute on function spl_document_private.health() to authenticated;
create function public.spl_document_health() returns jsonb
language sql stable security invoker set search_path=pg_catalog,pg_temp as $$
 select spl_document_private.health()
$$;
revoke all on function public.spl_document_health() from public,anon,authenticated,service_role;
grant execute on function public.spl_document_health() to authenticated;
notify pgrst,'reload schema';
