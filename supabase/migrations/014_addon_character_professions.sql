-- Professions reported by the WoW addon intake (addon_characters only).

alter table public.addon_characters
  add column if not exists professions jsonb not null default '[]'::jsonb;