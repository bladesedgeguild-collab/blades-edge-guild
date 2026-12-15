/** Site owner / guild master account — non-main claimed chars are hidden from homepage gold marquee. */
export const OWNER_USER_ID = '00c51ef0-11ee-44c7-a28c-2d11feeb83cf'

export type OwnerAltFilterFields = {
  claimed_by: string | null
  user_id: string | null
  is_main: boolean | null
}

/** Excludes guild-master account alts from registered marquee rows (main Avatar Odys stays). */
export function isExcludedOwnerAlt(char: OwnerAltFilterFields): boolean {
  const accountId = char.claimed_by ?? char.user_id
  if (accountId !== OWNER_USER_ID) return false
  return char.is_main !== true
}

/** Registered marquee row: sworn on site, excluding guild-master alts. */
export function isRegisteredMarqueeCharacter(
  char: OwnerAltFilterFields & { name: string; last_name: string | null },
  swornKeys: Set<string>,
  keyFor: (name: string, lastName: string | null) => string,
): boolean {
  const key = keyFor(char.name, char.last_name)
  if (!key || !swornKeys.has(key)) return false
  if (isExcludedOwnerAlt(char)) return false
  return true
}