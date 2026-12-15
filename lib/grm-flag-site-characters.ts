import type { SupabaseClient } from '@supabase/supabase-js'
import { identityKey } from '@/lib/roster-sync'
import type { UploadedChar } from '@/lib/roster-sync'

/**
 * After a GRM upload, mark site-created characters whose name matches the upload
 * as imported_from_grm so member counts stay aligned with the roster file.
 */
export async function flagSiteCharactersMatchingGrmUpload(
  admin: SupabaseClient,
  uploaded: UploadedChar[],
): Promise<number> {
  if (uploaded.length === 0) return 0

  const keys = new Set(uploaded.map((u) => identityKey(u.name, u.last_name)))

  const { data: rows, error } = await admin
    .from('characters')
    .select('id, name, last_name, imported_from_grm')
    .eq('hide_from_roster', false)
    .is('left_guild_at', null)
    .eq('imported_from_grm', false)

  if (error || !rows?.length) return 0

  const ids = rows
    .filter((r) => keys.has(identityKey(r.name, r.last_name)))
    .map((r) => r.id)

  if (ids.length === 0) return 0

  const now = new Date().toISOString()
  const { error: updateErr } = await admin
    .from('characters')
    .update({ imported_from_grm: true, updated_at: now })
    .in('id', ids)

  if (updateErr) return 0
  return ids.length
}