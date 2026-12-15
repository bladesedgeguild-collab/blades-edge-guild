import { createClient as createAdminClient } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'
import { GuildiesRosterStatistics } from '@/components/guildies/GuildiesRosterStatistics'
import { computeGuildRosterSnapshot } from '@/lib/guild-roster-snapshot'
import { GuildiesClient, RosterChar } from './GuildiesClient'
type DbRosterChar = RosterChar & { claimed_by: string | null }

export default async function GuildiesPage() {
  const supabase = await createClient()

  const { data: activeRaw } = await supabase
    .from('characters')
    .select('id, name, last_name, class, race, level, rank_name, rank_index, claimed_by, last_online_days, professions(name, skill_level, is_primary)')
    .eq('hide_from_roster', false)
    .is('left_guild_at', null)

  const activeAll       = (activeRaw ?? []) as unknown as DbRosterChar[]
  const claimed         = activeAll.filter(c => c.claimed_by !== null) as unknown as RosterChar[]
  const unclaimedActive = activeAll.filter(c => c.claimed_by === null) as unknown as RosterChar[]

  const adminDb = createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  )
  const { data: rosterForStats } = await adminDb
    .from('characters')
    .select('level, class, race, rank_name, last_online_days')
    .eq('hide_from_roster', false)
    .is('left_guild_at', null)

  const guildRosterSnapshot = computeGuildRosterSnapshot((rosterForStats ?? []) as {
    level: number
    class: string
    race: string | null
    rank_name: string | null
    last_online_days: number | null
  }[])

  return (
    <>
      <GuildiesRosterStatistics
        snapshot={guildRosterSnapshot}
        rosterLevels={activeAll.map((c) => ({ level: c.level, class: c.class, race: c.race }))}
      />
      <GuildiesClient
        claimed={claimed}
        unclaimedActive={unclaimedActive}
      />
    </>
  )
}
