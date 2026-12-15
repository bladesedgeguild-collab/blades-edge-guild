-- One-time: active site rows that already have a GRM GUID were in the roster file
-- but may still have imported_from_grm = false until the next officers sync.
update public.characters
set imported_from_grm = true,
    updated_at = timezone('utc', now())
where imported_from_grm = false
  and left_guild_at is null
  and hide_from_roster = false
  and guid is not null
  and guid ~ '^Player-[0-9]+-[0-9A-F]{8}$';