-- Additive migration; safe to run again. Apply before deploying this backend.
create table if not exists public.karna_knowledge (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title varchar(200) not null,
  digest varchar(64) not null,
  chunks jsonb not null,
  created_at timestamptz not null default now()
);
create index if not exists karna_knowledge_user_idx on public.karna_knowledge(user_id);
create unique index if not exists karna_knowledge_digest_idx on public.karna_knowledge(user_id,digest);
alter table public.karna_knowledge enable row level security;
revoke all on public.karna_knowledge from anon;
grant select, insert, update, delete on public.karna_knowledge to authenticated;
drop policy if exists "own knowledge" on public.karna_knowledge;
create policy "own knowledge" on public.karna_knowledge for all to authenticated
 using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
alter table public.messages add column if not exists sources jsonb not null default '[]'::jsonb;
