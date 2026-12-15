import { filterGuildMembers } from '@/lib/guild-member-count'
import { identityKey } from '@/lib/roster-sync'
import { normalizeForSearch } from '@/lib/names'

/** One roster row with an optional GRM alt-group id (same id = one player account). */
export type AltGroupMember = {
  name: string
  last_name?: string | null
  altGroup?: string | null
  claimed_by?: string | null
  user_id?: string | null
}

function charKey(m: AltGroupMember): string {
  return `c:${identityKey(m.name, m.last_name ?? null)}`
}

/** Union–find merge of GRM alt groups and site user claims. */
export function countMergedGrmAccounts(members: AltGroupMember[]): number {
  if (members.length === 0) return 0
  const parent = new Map<string, string>()

  const ensure = (x: string) => {
    if (!parent.has(x)) parent.set(x, x)
  }

  const find = (x: string): string => {
    ensure(x)
    let p = parent.get(x)!
    while (p !== parent.get(p)) p = parent.get(p)!
    let cur = x
    while (cur !== p) {
      const next = parent.get(cur)!
      parent.set(cur, p)
      cur = next
    }
    return p
  }

  const unite = (a: string, b: string) => {
    const ra = find(a)
    const rb = find(b)
    if (ra !== rb) parent.set(ra, rb)
  }

  for (const m of members) {
    ensure(charKey(m))
  }

  for (const m of members) {
    const ck = charKey(m)
    const group = m.altGroup?.trim()
    if (group) unite(ck, `g:${group}`)
    else unite(ck, `s:${identityKey(m.name, m.last_name ?? null)}`)
    const uid = m.claimed_by?.trim() || m.user_id?.trim()
    if (uid) unite(ck, `u:${uid}`)
  }

  const accountRoots = new Set<string>()
  for (const m of members) accountRoots.add(find(charKey(m)))
  return accountRoots.size
}

/**
 * GRM links mains and alts via each member's `altGroup` string.
 * Empty/missing altGroup means a solo account; shared non-empty id counts once.
 * @deprecated Prefer countMergedGrmAccounts when site claims are available.
 */
export function countUniqueGrmAccounts(members: AltGroupMember[]): number {
  return countMergedGrmAccounts(members)
}

export type GrmDbCharForAccounts = {
  name: string
  last_name: string | null
  imported_from_grm: boolean | null
  left_guild_at: string | null
  claimed_by: string | null
  user_id?: string | null
}

/** Map normalized search name → altGroup from a GRM upload. */
export function altGroupMapFromUpload(
  uploaded: { name: string; last_name?: string | null; altGroup?: string | null }[],
): Map<string, string | null> {
  const map = new Map<string, string | null>()
  for (const u of uploaded) {
    const norm = normalizeForSearch(u.name)
    const fromField = u.altGroup?.trim() || null
    if (fromField) map.set(norm, fromField)
    else if (!map.has(norm)) map.set(norm, null)
  }
  return map
}

export function computeUniqueAccountCount(
  uploaded: { name: string; last_name?: string | null }[],
  altByNormName: Map<string, string | null>,
  dbChars: GrmDbCharForAccounts[],
): number {
  const activeGrm = filterGuildMembers(dbChars)

  const altFor = (name: string, last_name: string | null) => {
    const norm = normalizeForSearch(name)
    if (altByNormName.has(norm)) return altByNormName.get(norm) ?? null
    return null
  }

  const members: AltGroupMember[] = activeGrm.map((c) => ({
    name: c.name,
    last_name: c.last_name,
    altGroup: altFor(c.name, c.last_name),
    claimed_by: c.claimed_by,
    user_id: c.user_id ?? null,
  }))

  return countMergedGrmAccounts(members)
}