-- Blades Edge WoW addon intake (read-only vs live characters/claims; unverified).

create table if not exists public.addon_upload_tokens (
  id uuid primary key default gen_random_uuid(),
  token_hash text not null unique,
  label text not null default '',
  created_by uuid references public.users (id) on delete set null,
  created_at timestamptz not null default now(),
  revoked_at timestamptz,
  last_used_at timestamptz
);

create index if not exists addon_upload_tokens_active_idx
  on public.addon_upload_tokens (revoked_at)
  where revoked_at is null;

create table if not exists public.addon_reports (
  id uuid primary key default gen_random_uuid(),
  token_id uuid references public.addon_upload_tokens (id) on delete set null,
  account_key text not null,
  wow_client_build text,
  source text not null default 'api' check (source in ('api', 'officers_manual')),
  character_count int not null default 0,
  roster_entry_count int not null default 0,
  share_opt_in boolean not null default false,
  roster_opt_in boolean not null default false,
  uploaded_at timestamptz not null default now()
);

create index if not exists addon_reports_account_uploaded_idx
  on public.addon_reports (account_key, uploaded_at desc);

create index if not exists addon_reports_token_uploaded_idx
  on public.addon_reports (token_id, uploaded_at desc);

create table if not exists public.addon_characters (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.addon_reports (id) on delete cascade,
  account_key text not null,
  name text not null,
  class text,
  race text,
  level int,
  spec text,
  is_main boolean not null default false,
  hidden boolean not null default false,
  reported_by_addon boolean not null default true,
  verified boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists addon_characters_report_idx on public.addon_characters (report_id);
create index if not exists addon_characters_account_name_idx on public.addon_characters (account_key, name);

create table if not exists public.addon_alt_groups (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.addon_reports (id) on delete cascade,
  account_key text not null,
  main_name text,
  member_names text[] not null default '{}',
  reported_by_addon boolean not null default true,
  verified boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists addon_alt_groups_report_idx on public.addon_alt_groups (report_id);

create table if not exists public.addon_roster_snapshots (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.addon_reports (id) on delete cascade,
  account_key text not null,
  captured_at timestamptz,
  entries jsonb not null default '[]'::jsonb,
  reported_by_addon boolean not null default true,
  verified boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists addon_roster_snapshots_report_idx on public.addon_roster_snapshots (report_id);

alter table public.addon_upload_tokens enable row level security;
alter table public.addon_reports enable row level security;
alter table public.addon_characters enable row level security;
alter table public.addon_alt_groups enable row level security;
alter table public.addon_roster_snapshots enable row level security;

-- Service role only (site API uses service role).