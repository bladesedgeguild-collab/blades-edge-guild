import { NextResponse } from 'next/server'
import { buildLfgClassLookup, nameClassMapForPost } from '@/lib/lfg-character-classes'
import { createAdminClient } from '@/lib/supabase/admin'
import { createClient as createServerClient } from '@/lib/supabase/server'

const PUBLIC_COLUMNS = 'id, dungeon_slug, character_name, role, available_window, days_available, time_start, time_end, notes, current_group, starts_at, ends_at, needs'

export async function GET() {
  const supabase = await createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  const admin = createAdminClient()

  const first = await admin
    .from('dungeon_lfg')
    .select(`user_id, ${PUBLIC_COLUMNS}`)
    .gt('expires_at', new Date().toISOString())
    .order('created_at', { ascending: false })

  const second = first.error
    ? await admin
      .from('dungeon_lfg')
      .select('user_id, id, dungeon_slug, character_name, role, available_window, days_available, time_start, time_end, notes, current_group')
      .gt('expires_at', new Date().toISOString())
      .order('created_at', { ascending: false })
    : null

  const rawRows = (second?.data ?? first.data ?? []) as Array<{ user_id: string } & Record<string, unknown>>

  const { data: charRows } = await admin
    .from('characters')
    .select('id, name, last_name, class, claimed_by')
    .is('left_guild_at', null)

  const lookup = buildLfgClassLookup((charRows ?? []) as {
    id: string
    name: string
    last_name: string | null
    class: string
    claimed_by: string | null
  }[])

  const rows = rawRows.map((row) => {
    const { user_id: ownerId, ...rest } = row
    const character_name = String(rest.character_name ?? '')
    const character_class = lookup.posterClass(ownerId, character_name)
    const name_classes = nameClassMapForPost(ownerId, character_name, rest.current_group, lookup)
    return {
      ...rest,
      is_owner: !!user && ownerId === user.id,
      character_class,
      name_classes,
    }
  })
  return NextResponse.json(rows)
}