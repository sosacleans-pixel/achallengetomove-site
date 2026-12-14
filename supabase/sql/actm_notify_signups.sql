-- achallengetomove.com notify-me sign-ups. Insert-only for anon, like public.coach_site_contacts.
create table if not exists public.actm_notify_signups (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  email text not null check (char_length(email) between 3 and 200 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  program text check (program is null or char_length(program) <= 120),
  list text check (list is null or char_length(list) <= 120),
  lang text check (lang is null or char_length(lang) <= 10),
  source text not null default 'achallengetomove.com' check (char_length(source) <= 100),
  user_agent text check (user_agent is null or char_length(user_agent) <= 400)
);
alter table public.actm_notify_signups enable row level security;
revoke all on public.actm_notify_signups from anon, authenticated;
grant insert (email, program, list, lang, source, user_agent) on public.actm_notify_signups to anon;
drop policy if exists "anon insert only" on public.actm_notify_signups;
create policy "anon insert only" on public.actm_notify_signups for insert to anon with check (true);
