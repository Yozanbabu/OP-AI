-- Per-user page data + Gmail sender. Run after 0001.

create table public.user_data (
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  key        text not null check (key ~ '^opai-[a-z0-9-]{1,48}$'),
  value      jsonb not null,
  size_bytes int  not null default 0,
  updated_at timestamptz not null default now(),
  primary key (user_id, key)
);
alter table public.user_data enable row level security;
revoke all on public.user_data from anon;
grant select, insert, update, delete on public.user_data to authenticated;
create policy "own data" on public.user_data for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- SERVER-ONLY tables: RLS on, NO policies, no grants. Only the backend (service connection) can touch them,
-- so a leaked publishable key can never read Gmail tokens (which are also encrypted).
create table public.gmail_connections (
  user_id           uuid primary key references auth.users(id) on delete cascade,
  google_email      text not null,
  refresh_token_enc text not null,
  created_at        timestamptz not null default now()
);
create table public.sent_mail (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references auth.users(id) on delete cascade,
  to_addr          text not null,
  subject          text not null,
  gmail_message_id text,
  sent_at          timestamptz not null default now()
);
create index sent_mail_user_time_idx on public.sent_mail(user_id, sent_at);
alter table public.gmail_connections enable row level security;
alter table public.sent_mail         enable row level security;
revoke all on public.gmail_connections, public.sent_mail from anon, authenticated;
