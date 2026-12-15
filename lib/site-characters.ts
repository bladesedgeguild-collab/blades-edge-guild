/**
 * A character counts as sworn in / on the site when it is on the active roster and
 * linked to a member account via claimed_by and/or user_id (includes alts).
 */
export type SwornCharacterFields = {
  claimed_by: string | null
  user_id: string | null
  left_guild_at?: string | null
  hide_from_roster?: boolean | null
}

export function isCharacterSwornOnSite(char: Pick<SwornCharacterFields, 'claimed_by' | 'user_id'>): boolean {
  return char.claimed_by != null || char.user_id != null
}

export function isCharacterActiveOnRoster(
  char: Pick<SwornCharacterFields, 'left_guild_at' | 'hide_from_roster'>,
): boolean {
  if (char.left_guild_at) return false
  if (char.hide_from_roster === true) return false
  return true
}

/** Active roster row that is tied to a site member (main or alt). */
export function isSwornActiveOnSite(char: SwornCharacterFields): boolean {
  return isCharacterActiveOnRoster(char) && isCharacterSwornOnSite(char)
}

export function countSwornActiveOnSite<T extends SwornCharacterFields>(chars: T[]): number {
  return chars.filter(isSwornActiveOnSite).length
}