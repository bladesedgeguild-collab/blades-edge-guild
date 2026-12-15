import { createClient as createAdminClient } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'
import { GuildiesRosterStatistics } from '@/components/guildies/GuildiesRosterStatistics'
import { countGuildMembers, filterGuildMembers } from '@/lib/guild-member-count'
import { computeGuildRosterSnapshot } from '@/lib/guild-roster-snapshot'
import { GuildiesClient, RosterChar } from './GuildiesClient'
type DbRosterChar = RosterChar & { claimed_by: string | null }

export default async function GuildiesPage() {
  const supabase = await createClient()

  const { data: activeRaw } = await supabase
    .from('characters')
    .select('id, name, last_name, class, race, level, rank_name, rank_index, claimed_by, last_online_days, imported_from_grm, professions(name, skill_level, is_primary)')
    .eq('hide_from_roster', false)
    .is('left_guild_at', null)

  type DbRosterCharExt = DbRosterChar & { imported_from_grm?: boolean | null }
  const activeAll       = (activeRaw ?? []) as unknown as DbRosterCharExt[]
  const grmActiveAll    = filterGuildMembers(activeAll)
  const guildMemberCount = countGuildMembers(activeAll)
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
    .eq('imported_from_grm', true)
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
        rosterLevels={grmActiveAll.map((c) => ({ level: c.level, class: c.class, race: c.race }))}
      />
      <GuildiesClient
        claimed={claimed}
        unclaimedActive={unclaimedActive}
        guildMemberCount={guildMemberCount}
      />
    </>
  )
}
