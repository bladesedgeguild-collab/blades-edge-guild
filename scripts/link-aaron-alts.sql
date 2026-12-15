-- Link Avatar Odys alts to Aaron's account (approved one-off).
-- Identified by GRM public note "Alt Avatar Odys" or "Alt Avatar's Lock Summon Army".
-- Run in Supabase SQL editor after roster sync has imported these GUIDs.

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
  'Player-6928-00243BF5', -- Yost Dekker
  'Player-6928-00242AE6', -- Caitlin Eren
  'Player-6928-00242E01', -- Æminami Aokenshi
  'Player-6928-006F634E', -- Ðeerføx Amaki
  'Player-7055-007392E4', -- Apothecary Apotheosis
  'Player-7055-015E2F82', -- Treighton Hawke
  'Player-6928-05878894', -- Tanaris Poortwachter
  'Player-6928-04C7850B', -- Kalim Ðor
  'Player-6928-0587A15F', -- Scarlet Poortwachter
  'Player-6928-04C79931', -- Gogh Moðan
  'Player-6928-0587E196', -- Oosterrijk Poortwachter
  'Player-7055-04D1E7CA', -- Winter Poortwachter
  'Player-6928-04C79459', -- Talon Steen
  'Player-7055-0431F2A6'  -- Quest Ðor
)
AND c.id <> owner.claimed_character_id
AND (c.claimed_by IS NULL OR c.claimed_by = owner.user_id)
RETURNING c.name, c.last_name, c.class, c.guid, c.claimed_by;