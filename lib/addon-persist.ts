import type { SupabaseClient } from '@supabase/supabase-js'
import {
  buildAltGroupsFromCharacters,
  type ParsedAddonReport,
} from '@/lib/addon-parse'

export async function persistAddonReport(
  admin: SupabaseClient,
  input: {
    tokenId: string | null
    source: 'api' | 'officers_manual'
    parsed: ParsedAddonReport
  },
): Promise<{ reportId: string }> {
  const { parsed, tokenId, source } = input

  const { data: report, error: reportErr } = await admin
    .from('addon_reports')
    .insert({
      token_id: tokenId,
      account_key: parsed.accountKey,
      wow_client_build: parsed.wowClientBuild,
      source,
      character_count: parsed.characters.length,
      roster_entry_count: parsed.rosterSnapshot?.entries.length ?? 0,
      share_opt_in: parsed.shareOptIn,
      roster_opt_in: parsed.rosterOptIn,
    })
    .select('id')
    .single()

  if (reportErr || !report) {
    throw new Error(reportErr?.message ?? 'Failed to create addon report')
  }

  const reportId = report.id as string

  if (parsed.characters.length > 0) {
    const { error: charErr } = await admin.from('addon_characters').insert(
      parsed.characters.map((c) => ({
        report_id: reportId,
        account_key: parsed.accountKey,
        name: c.name,
        class: c.class,
        race: c.race,
        level: c.level,
        spec: c.spec,
        is_main: c.isMain,
        hidden: c.hidden,
        professions: c.professions,
        reported_by_addon: true,
        verified: false,
      })),
    )
    if (charErr) throw new Error(charErr.message)
  }

  const altGroup = buildAltGroupsFromCharacters(parsed.accountKey, parsed.characters)
  if (altGroup.memberNames.length > 0) {
    const { error: altErr } = await admin.from('addon_alt_groups').insert({
      report_id: reportId,
      account_key: parsed.accountKey,
      main_name: altGroup.mainName,
      member_names: altGroup.memberNames,
      reported_by_addon: true,
      verified: false,
    })
    if (altErr) throw new Error(altErr.message)
  }

  if (parsed.rosterSnapshot && parsed.rosterSnapshot.entries.length > 0) {
    const { error: rosterErr } = await admin.from('addon_roster_snapshots').insert({
      report_id: reportId,
      account_key: parsed.accountKey,
      captured_at: parsed.rosterSnapshot.capturedAt,
      entries: parsed.rosterSnapshot.entries,
      reported_by_addon: true,
      verified: false,
    })
    if (rosterErr) throw new Error(rosterErr.message)
  }

  return { reportId }
}