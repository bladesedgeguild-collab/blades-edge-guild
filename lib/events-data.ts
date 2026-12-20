import { fullName } from '@/lib/names'
import { createAdminClient } from '@/lib/supabase/admin'
import { CLASS_COLORS, CharacterClass } from '@/types'

export type PublicSantaSignup = {
  name: string
  class: string
  classColor: string
}

export type MemberSantaRosterRow = {
  signupId: string
  name: string
  class: string
  classColor: string
  level: number
  spec: string
  giftWish: string
  giftRanking: string[] | null
  professions: { name: string; abbr: string | null; is_primary: boolean }[]
}

export type OfficerSantaRow = {
  id: string
  userId: string | null
  characterName: string
  characterClass: string
  isMain: boolean
  ownerMainName: string
  spec: string
  giftWish: string
  giftRanking: string[] | null
}

export type EventSuggestionRow = {
  id: string
  idea: string
  details: string | null
  createdAt: string
  submitterName: string
}

export async function countSecretSantaSignups(): Promise<number> {
  try {
    const admin = createAdminClient()
    const { count, error } = await admin
      .from('secret_santa_signups')
      .select('id', { count: 'exact', head: true })
    if (error) {
      console.error('countSecretSantaSignups', error)
      return 0
    }
    return count ?? 0
  } catch (e) {
    console.error('countSecretSantaSignups', e)
    return 0
  }
}

export async function fetchMemberSecretSantaRoster(): Promise<MemberSantaRosterRow[]> {
  const admin = createAdminClient()
  const { data: signups } = await admin
    .from('secret_santa_signups')
    .select('id, character_id, spec, gift_wish, gift_ranking')
    .order('created_at', { ascending: true })

  if (!signups?.length) return []

  const charIds = signups.map((s) => s.character_id)
  const { data: chars } = await admin
    .from('characters')
    .select('id, name, last_name, class, level, professions(name, abbr, is_primary)')
    .in('id', charIds)

  const byId = new Map((chars ?? []).map((c) => [c.id, c]))
  const out: MemberSantaRosterRow[] = []
  for (const s of signups) {
    const c = byId.get(s.character_id)
    if (!c) continue
    const cls = c.class as CharacterClass
    out.push({
      signupId: s.id,
      name: fullName(c.name, c.last_name),
      class: c.class,
      classColor: CLASS_COLORS[cls] ?? '#8a7a5a',
      level: c.level ?? 1,
      spec: s.spec,
      giftWish: s.gift_wish,
      giftRanking: (s.gift_ranking as string[] | null) ?? null,
      professions: (c.professions ?? []).map((p: { name: string; abbr: string | null; is_primary: boolean }) => ({
        name: p.name,
        abbr: p.abbr,
        is_primary: p.is_primary,
      })),
    })
  }
  return out
}

export async function fetchPublicSecretSantaSignups(): Promise<PublicSantaSignup[]> {
  const admin = createAdminClient()
  const { data: signups } = await admin
    .from('secret_santa_signups')
    .select('character_id')
    .order('created_at', { ascending: true })

  if (!signups?.length) return []

  const charIds = signups.map((s) => s.character_id)
  const { data: chars } = await admin
    .from('characters')
    .select('id, name, last_name, class')
    .in('id', charIds)

  const byId = new Map((chars ?? []).map((c) => [c.id, c]))
  const out: PublicSantaSignup[] = []
  for (const s of signups) {
    const c = byId.get(s.character_id)
    if (!c) continue
    const cls = c.class as CharacterClass
    out.push({
      name: fullName(c.name, c.last_name),
      class: c.class,
      classColor: CLASS_COLORS[cls] ?? '#8a7a5a',
    })
  }
  return out
}

export async function fetchOfficerSecretSantaRows(): Promise<OfficerSantaRow[]> {
  const admin = createAdminClient()
  const { data: signups } = await admin
    .from('secret_santa_signups')
    .select('id, character_id, spec, gift_wish, gift_ranking')
    .order('created_at', { ascending: true })

  if (!signups?.length) return []

  const charIds = signups.map((s) => s.character_id)
  const { data: chars } = await admin
    .from('characters')
    .select('id, name, last_name, class, is_main, claimed_by, user_id')
    .in('id', charIds)

  const charMap = new Map((chars ?? []).map((c) => [c.id, c]))
  const ownerIds = new Set<string>()
  for (const c of chars ?? []) {
    const oid = (c.claimed_by ?? c.user_id) as string | null
    if (oid) ownerIds.add(oid)
  }

  const ownerList = Array.from(ownerIds)
  const { data: mainsByClaim } = ownerList.length
    ? await admin
        .from('characters')
        .select('claimed_by, user_id, name, last_name')
        .in('claimed_by', ownerList)
        .eq('is_main', true)
    : { data: [] as { claimed_by: string | null; user_id: string | null; name: string; last_name: string | null }[] }
  const { data: mainsByUser } = ownerList.length
    ? await admin
        .from('characters')
        .select('claimed_by, user_id, name, last_name')
        .in('user_id', ownerList)
        .eq('is_main', true)
    : { data: [] as { claimed_by: string | null; user_id: string | null; name: string; last_name: string | null }[] }
  const allMains = [...(mainsByClaim ?? []), ...(mainsByUser ?? [])]

  function ownerMainName(claimedBy: string | null, userId: string | null): string {
    const oid = claimedBy ?? userId
    if (!oid) return '—'
    const main = allMains.find((m) => m.claimed_by === oid || m.user_id === oid)
    return main ? fullName(main.name, main.last_name) : '—'
  }

  return signups.map((s) => {
    const c = charMap.get(s.character_id)
    const uid = (c?.claimed_by ?? c?.user_id) as string | null
    return {
      id: s.id,
      userId: uid,
      characterName: c ? fullName(c.name, c.last_name) : 'Unknown',
      characterClass: c?.class ?? '—',
      isMain: c?.is_main ?? false,
      ownerMainName: ownerMainName(c?.claimed_by ?? null, c?.user_id ?? null),
      spec: s.spec,
      giftWish: s.gift_wish,
      giftRanking: (s.gift_ranking as string[] | null) ?? null,
    }
  })
}

export async function fetchEventSuggestions(): Promise<EventSuggestionRow[]> {
  const admin = createAdminClient()
  const { data: rows } = await admin
    .from('event_suggestions')
    .select('id, idea, details, created_at, user_id')
    .order('created_at', { ascending: false })

  if (!rows?.length) return []

  const userIds = [...new Set(rows.map((r) => r.user_id))]
  const { data: users } = await admin
    .from('users')
    .select('id, display_name')
    .in('id', userIds)

  const { data: mainChars } = await admin
    .from('characters')
    .select('claimed_by, user_id, name, last_name')
    .in('claimed_by', userIds)
    .eq('is_main', true)

  function submitterName(userId: string): string {
    const main = (mainChars ?? []).find((m) => m.claimed_by === userId)
    if (main) return fullName(main.name, main.last_name)
    const u = (users ?? []).find((x) => x.id === userId)
    return u?.display_name ?? 'Member'
  }

  return rows.map((r) => ({
    id: r.id,
    idea: r.idea,
    details: r.details,
    createdAt: r.created_at,
    submitterName: submitterName(r.user_id),
  }))
}