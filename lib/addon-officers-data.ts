import type { SupabaseClient } from '@supabase/supabase-js'

export type AddonOfficersSnapshot = {
  reports: Record<string, unknown>[]
  altGroups: Record<string, unknown>[]
  characters: Record<string, unknown>[]
  tokens: Record<string, unknown>[]
}

export async function fetchAddonOfficersSnapshot(admin: SupabaseClient): Promise<AddonOfficersSnapshot> {
  const { data: reports } = await admin
    .from('addon_reports')
    .select('id, account_key, uploaded_at, source, character_count, roster_entry_count, share_opt_in')
    .order('uploaded_at', { ascending: false })
    .limit(20)

  const latestByAccount = new Map<string, string>()
  for (const r of reports ?? []) {
    const key = r.account_key as string
    if (!latestByAccount.has(key)) latestByAccount.set(key, r.id as string)
  }

  const reportIds = [...latestByAccount.values()]

  const [{ data: characters }, { data: altGroups }, { data: tokens }] = await Promise.all([
    reportIds.length
      ? admin
          .from('addon_characters')
          .select('report_id, account_key, name, class, race, level, is_main, hidden, professions, verified')
          .in('report_id', reportIds)
          .order('name')
      : Promise.resolve({ data: [] }),
    reportIds.length
      ? admin
          .from('addon_alt_groups')
          .select('report_id, account_key, main_name, member_names, verified')
          .in('report_id', reportIds)
      : Promise.resolve({ data: [] }),
    admin
      .from('addon_upload_tokens')
      .select('id, label, created_at, revoked_at, last_used_at')
      .order('created_at', { ascending: false }),
  ])

  const { data: siteChars } = await admin
    .from('characters')
    .select('name, last_name, claimed_by')
    .is('left_guild_at', null)

  type SiteRow = { name: string; last_name: string | null }
  const claimedFirst = new Set(((siteChars ?? []) as SiteRow[]).map((c) => c.name.toLowerCase()))

  const enrichedChars = (characters ?? []).map((c) => ({
    ...c,
    siteClaimed: claimedFirst.has((c.name as string).toLowerCase()),
  }))

  const activeTokens = (tokens ?? []).filter((t) => !t.revoked_at)

  return {
    reports: reports ?? [],
    altGroups: altGroups ?? [],
    characters: enrichedChars,
    tokens: activeTokens,
  }
}