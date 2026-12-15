-- Replace characters (name, realm) uniqueness with first + last + ruleset.
-- Run in the Supabase SQL editor. Do not modify rows here; resolve any
-- duplicates reported in step 1 before running step 2.

-- Step 1: rows that would violate the new unique key (fix these manually first).
SELECT
  lower(name) AS name_lc,
  lower(coalesce(last_name, '')) AS last_name_lc,
  realm,
  count(*) AS row_count,
  array_agg(id ORDER BY created_at) AS character_ids
FROM public.characters
GROUP BY lower(name), lower(coalesce(last_name, '')), realm
HAVING count(*) > 1;

-- Step 2: apply only when step 1 returns zero rows.
BEGIN;

ALTER TABLE public.characters
  DROP CONSTRAINT IF EXISTS characters_name_realm_key;

CREATE UNIQUE INDEX IF NOT EXISTS characters_name_last_name_realm_key
  ON public.characters (
    lower(name),
    lower(coalesce(last_name, '')),
    realm
  );

COMMIT;