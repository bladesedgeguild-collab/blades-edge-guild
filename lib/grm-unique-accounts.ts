import { identityKey } from '@/lib/roster-sync'

/** One roster row with an optional GRM alt-group id (same id = one player account). */
export type AltGroupMember = {
  name: string
  last_name?: string | null
  altGroup?: string | null
}

/**
 * GRM links mains and alts via each member's `altGroup` string.
 * Empty/missing altGroup means a solo account; shared non-empty id counts once.
 */
export function countUniqueGrmAccounts(members: AltGroupMember[]): number {
  const accountKeys = new Set<string>()
  for (const m of members) {
    const group = m.altGroup?.trim()
    if (group) {
      accountKeys.add(`g:${group}`)
    } else {
      accountKeys.add(`s:${identityKey(m.name, m.last_name ?? null)}`)
    }
  }
  return accountKeys.size
}