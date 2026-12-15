-- Unique on first + last + ruleset (realm column), not first name alone.

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM public.characters
    GROUP BY lower(name), lower(coalesce(last_name, '')), realm
    HAVING count(*) > 1
  ) THEN
    RAISE EXCEPTION
      'characters has duplicate (name, last_name, realm) groups; run scripts/fix-character-name-key.sql and resolve rows before migrating';
  END IF;
END $$;

ALTER TABLE public.characters
  DROP CONSTRAINT IF EXISTS characters_name_realm_key;

CREATE UNIQUE INDEX IF NOT EXISTS characters_name_last_name_realm_key
  ON public.characters (
    lower(name),
    lower(coalesce(last_name, '')),
    realm
  );