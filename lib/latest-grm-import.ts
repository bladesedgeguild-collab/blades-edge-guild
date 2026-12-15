import type { SupabaseClient } from '@supabase/supabase-js'

/** Latest GRM upload unique account count, or null when no import recorded it yet. */
export async function getLatestUniqueAccountCount(
  admin: SupabaseClient,
): Promise<number | null> {
  const { data } = await admin
    .from('grm_imports')
    .select('unique_account_count')
    .not('unique_account_count', 'is', null)
    .order('imported_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  const n = data?.unique_account_count
  return typeof n === 'number' && Number.isFinite(n) ? n : null
}