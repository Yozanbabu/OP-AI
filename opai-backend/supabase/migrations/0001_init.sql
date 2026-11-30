-- OPAI foundation. Run in Supabase SQL editor (or `supabase db push`).
-- Rule: every private row has user_id = auth.uid(); RLS lets a user touch only their own rows.
-- i had made the changes  

create table public.profiles (
  user_id      uuid primary key references auth.users(id) on delete cascade,
  email        text,
  display_name text,
  created_at   timestamptz not null default now()
);

create table public.conversations (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title      text not null default 'New chat',
  created_at timestamptz not null default now()
);
create index conversations_user_idx on public.conversations(user_id);

create table public.messages (
  id              uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id         uuid not null default auth.uid() references auth.users(id) on delete cascade,
  role            text not null check (role in ('user','assistant')),
  content         text not null,
  created_at      timestamptz not null default now()
);
create index messages_conv_idx on public.messages(conversation_id);
create index messages_user_idx on public.messages(user_id);

create table public.subjects (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name           text not null,
  credits        int  not null default 0,
  grade          text,
  attendance_pct double precision check (attendance_pct between 0 and 100)
);
create index subjects_user_idx on public.subjects(user_id);

create table public.documents (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users(id) on delete cascade,
  module       text not null,
  object_key   text not null unique,
  filename     text not null,
  content_type text not null,
  size_bytes   int  not null check (size_bytes > 0),
  status       text not null default 'pending' check (status in ('pending','ready')),
  created_at   timestamptz not null default now()
);
create index documents_user_idx on public.documents(user_id);

-- Lock everything down, then open only what policies allow.
revoke all on all tables in schema public from anon;
grant select, insert, update, delete on all tables in schema public to authenticated;

alter table public.profiles      enable row level security;
alter table public.conversations enable row level security;
alter table public.messages      enable row level security;
alter table public.subjects      enable row level security;
alter table public.documents     enable row level security;

create policy "own profile"       on public.profiles      for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own conversations" on public.conversations for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own subjects"      on public.subjects      for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own documents"     on public.documents     for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Child rows: owner AND the parent conversation must also be theirs.
create policy "own messages" on public.messages for all to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (select 1 from public.conversations c
                where c.id = conversation_id and c.user_id = (select auth.uid()))
  );
