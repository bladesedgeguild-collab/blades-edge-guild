import { PUBLIC_ROSTER } from '@/data/public-roster'
import { fullName, splitRosterName } from '@/lib/names'
import { identityKey } from '@/lib/roster-sync'

/** In-game Blades Edge headcount from the public roster snapshot. */
export const CURRENT_GUILDIE_COUNT = PUBLIC_ROSTER.length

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
 * The scrolling homepage list.
 * Names in the public snapshot use that file's level, rank, class, and race.
 * Anyone already on the site whose name is not in the snapshot is kept, so a
 * character does not vanish from the page before an officer sync.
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

  const extras = siteChars.filter((char) => {
    const key = identityKey(char.name, char.last_name)
    return key && !seen.has(key)
  })
  extras.sort((a, b) => b.level - a.level || fullName(a.name, a.last_name).localeCompare(fullName(b.name, b.last_name)))
  for (const char of extras) {
    const key = identityKey(char.name, char.last_name)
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
