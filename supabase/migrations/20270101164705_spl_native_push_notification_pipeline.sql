-- SPL LEADX: authenticated device binding, private push outbox, authoritative
-- in-app lifecycle events. No account, wallet, payout, or lead mutation rules changed.
create schema if not exists spl_push_private;
revoke all on schema spl_push_private from public, anon, authenticated;
create table spl_push_private.config (
  singleton boolean primary key default true check(singleton),
  enabled boolean not null default false,
  dispatch_secret text not null default encode(extensions.gen_random_bytes(32),'hex'),
  last_kick timestamptz
);
insert into spl_push_private.config(singleton) values(true);
create table spl_push_private.devices (
  device_id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  session_id uuid not null references auth.sessions(id) on delete cascade,
  token text not null unique check(length(token) between 24 and 4096),
  offers boolean not null default false,
  enabled boolean not null default true,
  seen_at timestamptz not null default now()
);
create index spl_push_devices_user on spl_push_private.devices(user_id) where enabled;
create table spl_push_private.jobs (
  id uuid primary key default gen_random_uuid(),
  notification_id uuid not null references public.notifications(id) on delete cascade,
  device_id uuid not null references spl_push_private.devices(device_id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check(kind in ('lead','withdrawal','wallet','offer','account','general')),
  state text not null default 'queued' check(state in ('queued','sending','sent','failed','skipped')),
  attempts integer not null default 0,
  available_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique(notification_id,device_id)
);
create index spl_push_jobs_ready on spl_push_private.jobs(available_at) where state in ('queued','sending');
create index spl_push_jobs_device on spl_push_private.jobs(device_id);
create table spl_push_private.published_campaigns (
  campaign_id uuid primary key references public.campaigns(id) on delete cascade
);
-- Do not send a retrospectively-built notification to existing live offers.
insert into spl_push_private.published_campaigns(campaign_id) select id from public.campaigns where status='live';
alter table spl_push_private.config enable row level security;
alter table spl_push_private.devices enable row level security;
alter table spl_push_private.jobs enable row level security;
alter table spl_push_private.published_campaigns enable row level security;
revoke all on all tables in schema spl_push_private from public, anon, authenticated;

-- Only authenticated active sessions may bind their own installation. Token
-- ownership never grants database access, and a recycled token replaces its old binding.
create or replace function public.spl_push_register_device(p_device_id uuid,p_token text,p_offers boolean)
returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid := auth.uid(); sid uuid; configured boolean;
begin
  if uid is null or not public.is_account_active() or p_device_id is null or p_token is null or
     length(p_token) not between 24 and 4096 or p_token !~ '^[A-Za-z0-9_:.~-]+$' then
    raise exception 'Invalid push registration' using errcode='42501';
  end if;
  sid := nullif(auth.jwt()->>'session_id','')::uuid;
  if sid is null or not exists(select 1 from auth.sessions s where s.id=sid and s.user_id=uid and (s.not_after is null or s.not_after>now())) then
    raise exception 'Active session required' using errcode='42501';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('spl_push_binding',0));
  if exists(select 1 from spl_push_private.devices d where d.device_id=p_device_id and d.user_id<>uid and d.token<>p_token) then
    raise exception 'Installation is already bound' using errcode='42501';
  end if;
  delete from spl_push_private.devices d where (d.device_id=p_device_id and d.user_id<>uid and d.token=p_token) or (d.token=p_token and d.device_id<>p_device_id);
  if not exists(select 1 from spl_push_private.devices where device_id=p_device_id) and
    (select count(*) from spl_push_private.devices where user_id=uid and enabled and seen_at>now()-interval '45 days')>=12 then
    raise exception 'Device limit reached' using errcode='42501';
  end if;
  insert into spl_push_private.devices(device_id,user_id,session_id,token,offers)
    values(p_device_id,uid,sid,p_token,coalesce(p_offers,false))
  on conflict(device_id) do update set session_id=excluded.session_id,token=excluded.token,
    offers=excluded.offers,enabled=true,seen_at=now();
  select enabled into configured from spl_push_private.config where singleton;
  return jsonb_build_object('registered',true,'delivery_enabled',configured);
end $$;
create or replace function public.spl_push_disable_device(p_device_id uuid)
returns boolean language plpgsql security definer set search_path='' as $$
begin
  if auth.uid() is null then raise exception 'Sign in required' using errcode='42501'; end if;
  delete from spl_push_private.devices where device_id=p_device_id and user_id=auth.uid();
  return true;
end $$;
create or replace function public.spl_push_set_offers(p_device_id uuid,p_offers boolean)
returns boolean language plpgsql security definer set search_path='' as $$
begin
  if auth.uid() is null or not public.is_account_active() then raise exception 'Sign in required' using errcode='42501'; end if;
  update spl_push_private.devices set offers=coalesce(p_offers,false),seen_at=now()
    where device_id=p_device_id and user_id=auth.uid() and session_id=nullif(auth.jwt()->>'session_id','')::uuid;
  return found;
end $$;
revoke all on function public.spl_push_register_device(uuid,text,boolean),public.spl_push_disable_device(uuid),public.spl_push_set_offers(uuid,boolean) from public,anon,authenticated;
grant execute on function public.spl_push_register_device(uuid,text,boolean),public.spl_push_disable_device(uuid),public.spl_push_set_offers(uuid,boolean) to authenticated;

-- Maintain existing feature flag for optional announcements including the new categories.
create or replace function spl_phase2_private.guard_optional_notice()
returns trigger language plpgsql security definer set search_path='' as $$
begin
  if new.type in ('general','announcement','offer','event','campaign') and
    spl_phase2_private.platform_access_flags()->>'optional_notices_enabled' is distinct from 'true' then
    raise exception using errcode='42501',message='Optional in-app notices are paused in Platform Settings.';
  end if;
  return new;
end $$;

-- Scheduler secret is project-local, least-privilege and never sent to clients.
-- pg_net sends only after commit; no request is made while delivery is disabled.
create extension if not exists pg_net with schema extensions;
revoke all on net.http_request_queue, net._http_response from public, anon, authenticated;
revoke all on schema net from public, anon, authenticated;
revoke execute on all functions in schema net from public, anon, authenticated;
create or replace function spl_push_private.kick()
returns void language plpgsql security definer set search_path='' as $$
declare secret text;
begin
  update spl_push_private.config set last_kick=now()
    where singleton and enabled and (last_kick is null or last_kick<now()-interval '10 seconds')
      and exists(select 1 from spl_push_private.jobs where state in ('queued','sending') and available_at<=now())
    returning dispatch_secret into secret;
  if secret is null then return; end if;
  perform net.http_post(url:='https://iquauabpgpacfzsajkdf.supabase.co/functions/v1/spl-push-dispatch',
     headers:=jsonb_build_object('content-type','application/json','x-spl-dispatch',secret),
     body:='{}'::jsonb,timeout_milliseconds:=5000);
exception when others then
  raise warning 'SPL push wakeup deferred';
end $$;
revoke all on function spl_push_private.kick() from public,anon,authenticated;
select cron.schedule('spl-push-dispatch-v1','* * * * *','select spl_push_private.kick()');

create or replace function spl_push_private.enqueue_inbox()
returns trigger language plpgsql security definer set search_path='' as $$
declare notice_kind text;
begin
  if not (select enabled from spl_push_private.config where singleton) then return new; end if;
  notice_kind:=case
    when new.type='lead' then 'lead'
    when new.type='withdrawal' then 'withdrawal'
    when new.type in ('wallet','reward') then 'wallet'
    when new.type in ('offer','event','campaign','announcement','general') then 'offer'
    when new.type in ('account','system','warning','success') then 'account'
    else 'general' end;
  insert into spl_push_private.jobs(notification_id,device_id,user_id,kind)
    select new.id,d.device_id,new.user_id,notice_kind from spl_push_private.devices d
    join auth.sessions s on s.id=d.session_id and s.user_id=d.user_id and (s.not_after is null or s.not_after>now())
    where d.user_id=new.user_id and d.enabled and d.seen_at>now()-interval '45 days'
      and (notice_kind<>'offer' or d.offers)
    on conflict do nothing;
  perform spl_push_private.kick();
  return new;
exception when others then
  -- Push failure must never roll back a financial/account transaction.
  raise warning 'SPL push enqueue deferred';
  return new;
end $$;
revoke all on function spl_push_private.enqueue_inbox() from public,anon,authenticated;
create trigger spl_push_from_inbox after insert on public.notifications for each row execute function spl_push_private.enqueue_inbox();

create or replace function spl_push_private.lead_notice()
returns trigger language plpgsql security definer set search_path='' as $$
declare title text; message text;
begin
  if tg_op='UPDATE' and old.status is not distinct from new.status then return new; end if;
  title:=case new.status when 'pending' then 'Lead submitted' when 'in_progress' then 'Lead under review' when 'approved' then 'Lead approved' when 'rejected' then 'Lead review completed' end;
  message:=case new.status when 'pending' then 'Your lead submission is awaiting review.' when 'in_progress' then 'Your lead is now being reviewed.' when 'approved' then 'Your lead has been approved. Open the lead details for its current status.' when 'rejected' then 'Your lead was not approved. Open the details to review the decision.' end;
  if title is null then return new; end if;
  insert into public.notifications(user_id,title,message,type,is_read,action_url)
    values(new.partner_user_id,title,message,'lead',false,'/app/leads/'||new.id::text);
  return new;
exception when others then raise warning 'SPL lead notification deferred';return new;
end $$;
revoke all on function spl_push_private.lead_notice() from public,anon,authenticated;
create trigger spl_push_lead_notice after insert or update of status on public.lead_submissions for each row execute function spl_push_private.lead_notice();

create or replace function spl_push_private.withdrawal_notice()
returns trigger language plpgsql security definer set search_path='' as $$
declare title text; message text;
begin
  if tg_op='UPDATE' and old.status is not distinct from new.status then return new; end if;
  title:=case new.status when 'pending' then 'Withdrawal requested' when 'processing' then 'Withdrawal processing' when 'paid' then 'Withdrawal marked paid' when 'failed' then 'Withdrawal needs attention' when 'rejected' then 'Withdrawal review completed' end;
  message:=case new.status when 'pending' then 'Your withdrawal request has been received.' when 'processing' then 'Your withdrawal request is being processed.' when 'paid' then 'Your withdrawal has been marked paid. Check your withdrawal history for details.' when 'failed' then 'Your withdrawal could not be completed. Check the latest status in your wallet.' when 'rejected' then 'Your withdrawal was not approved. Check your withdrawal history for details.' end;
  if title is null then return new; end if;
  insert into public.notifications(user_id,title,message,type,is_read,action_url)
    values(new.user_id,title,message,'withdrawal',false,'/app/withdrawal#withdrawal-history');
  return new;
exception when others then raise warning 'SPL withdrawal notification deferred';return new;
end $$;
revoke all on function spl_push_private.withdrawal_notice() from public,anon,authenticated;
create trigger spl_push_withdrawal_notice after insert or update of status on public.withdrawal_requests for each row execute function spl_push_private.withdrawal_notice();

-- Broadcast only first publication of new, public, currently available offers.
-- Existing campaigns and restricted visibility are excluded. The existing
-- optional-notice flag is honored. User consent controls device delivery.
create or replace function spl_push_private.announce_campaign(p_id uuid)
returns void language plpgsql security definer set search_path='' as $$
declare c public.campaigns%rowtype; announced uuid;
begin
  if spl_phase2_private.platform_access_flags()->>'optional_notices_enabled' is distinct from 'true' then return; end if;
  select * into c from public.campaigns where id=p_id and status='live' and visibility='all'
    and (start_date is null or start_date<=now()) and (end_date is null or end_date>now());
  if not found then return; end if;
  insert into spl_push_private.published_campaigns(campaign_id) values(c.id) on conflict do nothing returning campaign_id into announced;
  if announced is null then return; end if;
  insert into public.notifications(user_id,title,message,type,is_read,action_url)
    select p.id,'New campaign available',left(c.title,120)||' is now available. Check the campaign details and eligibility.','campaign',false,'/app/tasks/'||c.id::text
    from public.profiles p where p.account_status='active';
exception when others then raise warning 'SPL campaign notification deferred';
end $$;
create or replace function spl_push_private.campaign_notice()
returns trigger language plpgsql security definer set search_path='' as $$
begin
  perform spl_push_private.announce_campaign(new.id);
  return new;
end $$;
create or replace function spl_push_private.announce_scheduled()
returns void language plpgsql security definer set search_path='' as $$
declare cid uuid;
begin
  for cid in select c.id from public.campaigns c where c.status='live' and c.visibility='all'
    and (c.start_date is null or c.start_date<=now()) and (c.end_date is null or c.end_date>now())
    and not exists(select 1 from spl_push_private.published_campaigns p where p.campaign_id=c.id)
    order by c.created_at limit 10
  loop perform spl_push_private.announce_campaign(cid);end loop;
end $$;
revoke all on function spl_push_private.announce_campaign(uuid),spl_push_private.campaign_notice(),spl_push_private.announce_scheduled() from public,anon,authenticated;
create trigger spl_push_campaign_notice after insert or update of status,visibility,start_date,end_date on public.campaigns for each row execute function spl_push_private.campaign_notice();
select cron.schedule('spl-push-campaign-start-v1','* * * * *','select spl_push_private.announce_scheduled()');

-- Dispatcher RPCs are callable only with service role; client users cannot
-- inspect tokens or claim/complete jobs. Authorization uses dedicated secret.
create or replace function public.spl_push_worker_authorize(p_secret text)
returns boolean language sql security definer set search_path='' as $$
 select coalesce((select enabled and dispatch_secret=p_secret from spl_push_private.config where singleton),false)
$$;
create or replace function public.spl_push_worker_claim(p_limit integer default 25)
returns table(job_id uuid,notification_id uuid,token text,kind text,attempt integer) language plpgsql security definer set search_path='' as $$
begin
  if not (select enabled from spl_push_private.config where singleton) then return; end if;
  update spl_push_private.jobs j set state='skipped'
    where j.state in ('queued','sending') and j.available_at<=now() and
      (j.created_at<now()-interval '24 hours' or j.attempts>=5 or not exists(
        select 1 from spl_push_private.devices d join auth.sessions s on s.id=d.session_id and (s.not_after is null or s.not_after>now())
        join public.profiles p on p.id=d.user_id and p.account_status='active'
        where d.device_id=j.device_id and d.user_id=j.user_id and s.user_id=d.user_id and d.enabled and d.seen_at>now()-interval '45 days'
          and (j.kind<>'offer' or (d.offers and spl_phase2_private.platform_access_flags()->>'optional_notices_enabled'='true'))));
  return query
    with chosen as (
      select j.id from spl_push_private.jobs j
      join spl_push_private.devices d on d.device_id=j.device_id and d.user_id=j.user_id
      join auth.sessions s on s.id=d.session_id and s.user_id=d.user_id and (s.not_after is null or s.not_after>now())
      join public.profiles p on p.id=d.user_id and p.account_status='active'
      where j.state in ('queued','sending') and j.available_at<=now() and j.attempts<5
        and j.created_at>now()-interval '24 hours' and d.enabled and d.seen_at>now()-interval '45 days'
        and (j.kind<>'offer' or (d.offers and spl_phase2_private.platform_access_flags()->>'optional_notices_enabled'='true'))
      order by j.available_at limit greatest(1, least(coalesce(p_limit,25),50)) for update of j skip locked
    ), claimed as (
      update spl_push_private.jobs j set state='sending',attempts=j.attempts+1,available_at=now()+interval '2 minutes'
      from chosen c where j.id=c.id returning j.*
    )
    select c.id,c.notification_id,d.token,c.kind,c.attempts from claimed c join spl_push_private.devices d on d.device_id=c.device_id and d.user_id=c.user_id;
end $$;
create or replace function public.spl_push_worker_finish(p_job uuid,p_attempt integer,p_outcome text,p_token text)
returns boolean language plpgsql security definer set search_path='' as $$
declare did uuid;
begin
  if p_outcome not in ('sent','retry','invalid','failed') then return false; end if;
  update spl_push_private.jobs j set state=case p_outcome when 'sent' then 'sent' when 'retry' then case when j.attempts>=5 then 'failed' else 'queued' end when 'invalid' then 'skipped' else 'failed' end,
    available_at=now()+make_interval(mins=>least(30, (2^least(j.attempts,4))::integer))
    where j.id=p_job and j.state='sending' and j.attempts=p_attempt returning j.device_id into did;
  if did is null then return false; end if;
  if p_outcome='invalid' then delete from spl_push_private.devices where device_id=did and token=p_token;end if;
  return true;
end $$;
revoke all on function public.spl_push_worker_authorize(text),public.spl_push_worker_claim(integer),public.spl_push_worker_finish(uuid,integer,text,text) from public,anon,authenticated;
grant execute on function public.spl_push_worker_authorize(text),public.spl_push_worker_claim(integer),public.spl_push_worker_finish(uuid,integer,text,text) to service_role;
create or replace function spl_push_private.cleanup()
returns void language sql security definer set search_path='' as $$
  delete from spl_push_private.jobs where created_at<now()-interval '7 days';
  delete from spl_push_private.devices where seen_at<now()-interval '45 days';
$$;
revoke all on function spl_push_private.cleanup() from public,anon,authenticated;
select cron.schedule('spl-push-cleanup-v1','15 3 * * *','select spl_push_private.cleanup()');

-- Disable delivery until a configured provider and exact test device are verified.

create or replace function public.spl_push_admin_summary()
returns jsonb language plpgsql security definer set search_path='' as $$
begin
  if auth.uid() is null or not public.is_spl_admin() then raise exception 'Access denied' using errcode='42501';end if;
  return jsonb_build_object(
    'delivery_enabled',(select enabled from spl_push_private.config where singleton),
    'registered_devices',(select count(*) from spl_push_private.devices where enabled and seen_at>now()-interval '45 days'),
    'queued',(select count(*) from spl_push_private.jobs where state in ('queued','sending')),
    'sent_24h',(select count(*) from spl_push_private.jobs where state='sent' and created_at>now()-interval '24 hours'),
    'failed_24h',(select count(*) from spl_push_private.jobs where state='failed' and created_at>now()-interval '24 hours')
  );
end $$;
revoke all on function public.spl_push_admin_summary() from public,anon,authenticated;
grant execute on function public.spl_push_admin_summary() to authenticated;
