-- PREVIEW ONLY. NOT APPLIED. Do not run on the live database without Attorney clearance
-- and Salim's explicit yes.
--
-- Adds optional campaign tag columns to the free Day 1 trial sign-ups (public.trial_signups)
-- and the notify-me sign-ups (public.actm_notify_signups) on achallengetomove.com.
-- Idempotent: safe to run more than once.
--
-- Checked read-only on 2026-12-23: none of utm_source, utm_medium, utm_campaign, utm_content,
-- utm_term exist on either table today.

begin;

alter table public.trial_signups
  add column if not exists utm_source text,
  add column if not exists utm_medium text,
  add column if not exists utm_campaign text,
  add column if not exists utm_content text;

alter table public.actm_notify_signups
  add column if not exists utm_source text,
  add column if not exists utm_medium text,
  add column if not exists utm_campaign text,
  add column if not exists utm_content text;

-- Length guard (max 100 characters, same cap the site uses). Added only if missing.
do $$
declare
  t text;
  c text;
begin
  foreach t in array array['trial_signups', 'actm_notify_signups'] loop
    foreach c in array array['utm_source', 'utm_medium', 'utm_campaign', 'utm_content'] loop
      if not exists (
        select 1 from pg_constraint
        where conrelid = ('public.' || t)::regclass
          and conname = t || '_' || c || '_len'
      ) then
        execute format(
          'alter table public.%I add constraint %I check (%I is null or char_length(%I) <= 100)',
          t, t || '_' || c || '_len', c, c
        );
      end if;
    end loop;
  end loop;
end $$;

-- public.actm_notify_signups grants INSERT to anon per column, so the new columns need the grant
-- for the Edge Function (which inserts with the anon key). Harmless if the grant already exists.
grant insert (utm_source, utm_medium, utm_campaign, utm_content) on public.actm_notify_signups to anon;

-- public.trial_signups: the browser inserts with the anon key. If that table uses column level
-- INSERT grants, uncomment and run the line below. If it uses a table level INSERT grant, the new
-- columns are covered already and nothing else is needed. Check first (read-only):
--   select grantee, privilege_type, column_name from information_schema.column_privileges
--   where table_schema = 'public' and table_name = 'trial_signups' and grantee = 'anon';
-- grant insert (utm_source, utm_medium, utm_campaign, utm_content) on public.trial_signups to anon;

commit;

-- Verify (read-only):
--   select table_name, column_name, data_type from information_schema.columns
--   where table_schema = 'public' and table_name in ('trial_signups', 'actm_notify_signups')
--     and column_name like 'utm_%' order by 1, 2;
--
-- Rollback (only if needed; drops stored campaign tags):
--   alter table public.trial_signups drop column if exists utm_source, drop column if exists utm_medium,
--     drop column if exists utm_campaign, drop column if exists utm_content;
--   alter table public.actm_notify_signups drop column if exists utm_source, drop column if exists utm_medium,
--     drop column if exists utm_campaign, drop column if exists utm_content;
