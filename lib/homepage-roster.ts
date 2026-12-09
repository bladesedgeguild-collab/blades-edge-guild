import { PUBLIC_ROSTER } from '@/data/public-roster'
import { splitRosterName } from '@/lib/names'
import { identityKey } from '@/lib/roster-sync'

/** In-game Blades Edge headcount from the public roster snapshot. */
export const CURRENT_GUILDIE_COUNT = PUBLIC_ROSTER.length

/** Latest date in the roster log this snapshot was taken from. */
export const ROSTER_AS_OF = 'December 8, 2026'

const CURRENT_KEYS = new Set(
  PUBLIC_ROSTER.map((member) => {
    const split = splitRosterName(member.name)
    return identityKey(split.name, split.last_name)
  }).filter(Boolean),
)

/** True when this character is in the current guild snapshot. Departed names are not. */
export function isCurrentGuildMember(name: string | null | undefined, lastName?: string | null): boolean {
  const key = identityKey(name, lastName)
  return key !== '' && CURRENT_KEYS.has(key)
}

export type HomepageProfession = { name: string; skill_level: number; is_primary: boolean }

/** A character already stored on the site. Display fields only. */
export type SiteRosterChar = {
  name: string
  last_name: string | null
  class: string
  race?: string | null
  level: number
  rank_name: string | null
  professions?: HomepageProfession[]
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

/**
 * Homepage guild list. Only the current snapshot is shown. Levels, ranks,
 * class, and race come from that file. Site rows for people who have left
 * are not added. Professions still come from the site when the name matches.
 */
export function mergeHomepageRoster(siteChars: SiteRosterChar[]): HomepageRosterChar[] {
  const siteByName = new Map<string, SiteRosterChar>()
  for (const char of siteChars) {
    const key = identityKey(char.name, char.last_name)
    if (!key || siteByName.has(key)) continue
    siteByName.set(key, char)
  }

  const seen = new Set<string>()
  const merged: HomepageRosterChar[] = []

  for (const member of PUBLIC_ROSTER) {
    const split = splitRosterName(member.name)
    const key = identityKey(split.name, split.last_name)
    if (!key || seen.has(key)) continue
    seen.add(key)
    const site = siteByName.get(key)
    merged.push({
      name: split.name,
      last_name: split.last_name,
      class: member.class,
      race: member.race,
      level: member.level,
      rank_name: member.rank,
      professions: site?.professions ?? [],
    })
  }

  return merged
}

/** Claimed characters of website accounts, split into who is still in the guild. */
export function activeSwornKeys(
  claims: { name: string | null; last_name: string | null }[],
): Set<string> {
  const keys = new Set<string>()
  for (const claim of claims) {
    if (!isCurrentGuildMember(claim.name, claim.last_name)) continue
    const key = identityKey(claim.name, claim.last_name)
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
