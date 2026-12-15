-- Link Avatar Odys GRM alt-group characters to Aaron's account (approved one-off).
-- Run in Supabase SQL editor after roster sync has imported these GUIDs.
-- Does not release or alter claims on other members.

WITH owner AS (
  SELECT u.id AS user_id, u.claimed_character_id
  FROM public.users u
  JOIN public.characters main ON main.id = u.claimed_character_id
  WHERE main.name = 'Avatar' AND main.last_name = 'Odys'
  LIMIT 1
)
UPDATE public.characters c
SET
  claimed_by = owner.user_id,
  claimed_at = COALESCE(c.claimed_at, NOW()),
  is_main = false,
  updated_at = NOW()
FROM owner
WHERE c.guid IN (
  'Player-6928-04C7850B', -- Kalim Ðor
  'Player-6928-00242E01', -- Æminami Aokenshi (Eminami Eokenshi on site)
  'Player-6928-0587E196'  -- Oosterrijk Poortwachter
)
AND c.id <> owner.claimed_character_id
AND (c.claimed_by IS NULL OR c.claimed_by = owner.user_id)
RETURNING c.name, c.last_name, c.class, c.guid, c.claimed_by;