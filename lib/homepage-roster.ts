import { identityKey } from '@/lib/roster-sync'
import { isSwornActiveOnSite, type SwornCharacterFields } from '@/lib/site-characters'

export type HomepageProfession = { name: string; skill_level: number; is_primary: boolean }

/** A character already stored on the site. Display fields only. */
export type SiteRosterChar = {
  name: string
  last_name: string | null
  class: string
  race?: string | null
  level: number
  rank_name: string | null
  rank_index?: number | null
  professions?: HomepageProfession[]
  updated_at?: string | null
}

export type HomepageRosterChar = {
  name: string
  last_name: string | null
  class: string
  race: string | null
  level: number
  rank_name: string | null
  professions: HomepageProfession[]
}

/** Identity keys for characters still on the active roster (not departed). */
export function rosterActiveKeys(chars: { name: string; last_name: string | null }[]): Set<string> {
  const keys = new Set<string>()
  for (const char of chars) {
    const key = identityKey(char.name, char.last_name)
    if (key) keys.add(key)
  }
  return keys
}

/** True when this name pair is on the active roster keys from the database. */
export function isActiveRosterMember(
  name: string | null | undefined,
  lastName: string | null | undefined,
  activeKeys: Set<string>,
): boolean {
  const key = identityKey(name, lastName)
  return key !== '' && activeKeys.has(key)
}

/**
 * Homepage guild list from live site rows (already filtered to active members).
 * Levels, ranks, class, and race come from the database.
 */
export function mergeHomepageRoster(siteChars: SiteRosterChar[]): HomepageRosterChar[] {
  const seen = new Set<string>()
  const merged: HomepageRosterChar[] = []

  const sorted = [...siteChars].sort((a, b) => {
    const ra = a.rank_index ?? 99
    const rb = b.rank_index ?? 99
    if (ra !== rb) return ra - rb
    return (b.level ?? 0) - (a.level ?? 0)
  })

  for (const char of sorted) {
    const key = identityKey(char.name, char.last_name)
    if (!key || seen.has(key)) continue
    seen.add(key)
    merged.push({
      name: char.name,
      last_name: char.last_name,
      class: char.class,
      race: char.race ?? null,
      level: char.level,
      rank_name: char.rank_name,
      professions: char.professions ?? [],
    })
  }

  return merged
}

/** Identity keys for every active roster character sworn in on the site (includes alts). */
export function swornIdentityKeysFromCharacters(
  chars: (SwornCharacterFields & { name: string; last_name: string | null })[],
): Set<string> {
  const keys = new Set<string>()
  for (const char of chars) {
    if (!isSwornActiveOnSite(char)) continue
    const key = identityKey(char.name, char.last_name)
    if (key) keys.add(key)
  }
  return keys
}

export function splitSwornRoster<T extends { name: string; last_name: string | null }>(
  roster: T[],
  swornKeys: Set<string>,
): { sworn: T[]; rest: T[] } {
  const sworn: T[] = []
  const rest: T[] = []
  for (const char of roster) {
    const key = identityKey(char.name, char.last_name)
    if (key && swornKeys.has(key)) sworn.push(char)
    else rest.push(char)
  }
  return { sworn, rest }
}

/** Human-readable “as of” line for the homepage member total. */
export function formatRosterAsOf(dates: (string | null | undefined)[]): string {
  let latest = 0
  for (const d of dates) {
    if (!d) continue
    const t = new Date(d).getTime()
    if (Number.isFinite(t) && t > latest) latest = t
  }
  if (latest === 0) return 'live roster'
  return new Date(latest).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
}