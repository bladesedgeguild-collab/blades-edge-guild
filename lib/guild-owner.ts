import { identityKey } from '@/lib/roster-sync'

/** Site owner / guild master account — non-main claimed chars are hidden from homepage gold marquee. */
export const OWNER_USER_ID = '00c51ef0-11ee-44c7-a28c-2d11feeb83cf'

const AVATAR_ODYS_KEY = identityKey('Avatar', 'Odys')

export type OwnerAltFilterFields = {
  claimed_by: string | null
  user_id: string | null
  is_main: boolean | null
  name?: string
  last_name?: string | null
}

export function isTiedToOwnerAccount(char: Pick<OwnerAltFilterFields, 'claimed_by' | 'user_id'>): boolean {
  return char.claimed_by === OWNER_USER_ID || char.user_id === OWNER_USER_ID
}

/** Excludes guild-master account chars except Avatar Odys (shows once). */
export function isExcludedOwnerAlt(char: OwnerAltFilterFields): boolean {
  if (!isTiedToOwnerAccount(char)) return false
  if (char.name != null) {
    const key = identityKey(char.name, char.last_name ?? null)
    if (key === AVATAR_ODYS_KEY) return false
  }
  return true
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