import { redirect } from 'next/navigation'
import { createClient } from '@supabase/supabase-js'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { OfficersClient } from './OfficersClient'
import { GuildInvitePanel } from './GuildInvitePanel'
import { fetchAddonOfficersSnapshot } from '@/lib/addon-officers-data'
import { isOfficerRole } from '@/lib/officer'

export default async function OfficersPage() {
  const cookieStore = await cookies()
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (c) => c.forEach(({ name, value, options }) => cookieStore.set(name, value, options)),
      },
    }
  )

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const admin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )

  const { data: profile } = await admin
    .from('users')
    .select('role, claimed_character_id')
    .eq('id', user.id)
    .single()

  // Role-only: claimable imported characters must not grant officer access (see lib/officer.ts)
  const isOfficer = isOfficerRole(profile?.role)

  if (!isOfficer) redirect('/dashboard')

  const { data: siteOnlyRaw } = await admin
    .from('characters')
    .select('id, name, last_name, class, level, created_at, claimed_by, users(display_name, discord_username)')
    .eq('imported_from_grm', false)
    .eq('hide_from_roster', false)
    .is('left_guild_at', null)
    .order('created_at', { ascending: false })

  type SiteRow = {
    id: string
    name: string
    last_name: string | null
    class: string
    level: number
    created_at: string
    claimed_by: string | null
    users: { display_name: string | null; discord_username: string | null } | null
  }

  const addonSnapshot = await fetchAddonOfficersSnapshot(admin)

  const inviteRows = ((siteOnlyRaw ?? []) as unknown as SiteRow[]).map((row) => ({
    id: row.id,
    name: row.name,
    last_name: row.last_name,
    class: row.class,
    level: row.level,
    created_at: row.created_at,
    claimLabel: row.users?.display_name || row.users?.discord_username || row.claimed_by || '—',
  }))

  return (
    <>
      <GuildInvitePanel rows={inviteRows} />
      <OfficersClient addonSnapshot={addonSnapshot} />
    </>
  )
}
