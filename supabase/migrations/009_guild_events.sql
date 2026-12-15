-- Guild events: Secret Santa sign-ups and member event suggestions.
-- APPLY TO PRODUCTION (Supabase project yimbusnvskaogmnavuoz).
-- Additive only.

create table if not exists public.secret_santa_signups (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  character_id uuid not null references public.characters(id) on delete cascade,
  spec text not null,
  gift_wish text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (character_id)
);

create index if not exists secret_santa_signups_user_id_idx
  on public.secret_santa_signups (user_id);

comment on table public.secret_santa_signups is
  'Per-character sign-ups for the guild Secret Santa exchange. spec and gift_wish are officer-visible only.';

create table if not exists public.event_suggestions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  idea text not null,
  details text,
  created_at timestamptz not null default now()
);

create index if not exists event_suggestions_created_at_idx
  on public.event_suggestions (created_at desc);

comment on table public.event_suggestions is
  'Member-submitted ideas for future guild events; readable by officers only.';

alter table public.secret_santa_signups enable row level security;
alter table public.event_suggestions enable row level security;

-- Secret Santa: members manage their own rows; officers read all.
do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'secret_santa_signups'
      and policyname = 'Users read own Secret Santa signups'
  ) then
    create policy "Users read own Secret Santa signups"
      on public.secret_santa_signups for select
      to authenticated
      using (user_id = auth.uid());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'secret_santa_signups'
      and policyname = 'Users insert own Secret Santa signups'
  ) then
    create policy "Users insert own Secret Santa signups"
      on public.secret_santa_signups for insert
      to authenticated
      with check (user_id = auth.uid());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'secret_santa_signups'
      and policyname = 'Users update own Secret Santa signups'
  ) then
    create policy "Users update own Secret Santa signups"
      on public.secret_santa_signups for update
      to authenticated
      using (user_id = auth.uid())
      with check (user_id = auth.uid());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'secret_santa_signups'
      and policyname = 'Users delete own Secret Santa signups'
  ) then
    create policy "Users delete own Secret Santa signups"
      on public.secret_santa_signups for delete
      to authenticated
      using (user_id = auth.uid());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'secret_santa_signups'
      and policyname = 'Officers read all Secret Santa signups'
  ) then
    create policy "Officers read all Secret Santa signups"
      on public.secret_santa_signups for select
      to authenticated
      using (
        exists (
          select 1 from public.users
          where id = auth.uid()
            and role in ('officer', 'admin', 'gm')
        )
      );
  end if;
end $$;

-- Event suggestions: members insert; officers read.
do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'event_suggestions'
      and policyname = 'Users submit event suggestions'
  ) then
    create policy "Users submit event suggestions"
      on public.event_suggestions for insert
      to authenticated
      with check (user_id = auth.uid());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'event_suggestions'
      and policyname = 'Officers read event suggestions'
  ) then
    create policy "Officers read event suggestions"
      on public.event_suggestions for select
      to authenticated
      using (
        exists (
          select 1 from public.users
          where id = auth.uid()
            and role in ('officer', 'admin', 'gm')
        )
      );
  end if;
end $$;