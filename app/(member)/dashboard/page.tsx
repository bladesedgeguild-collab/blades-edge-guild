import type { CSSProperties } from 'react'
import { createClient } from '@/lib/supabase/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { CharacterClass } from '@/types'
import ActiveLFGCalls from '@/components/ActiveLFGCalls'
import { FeaturedGuildEvent } from '@/components/hall/FeaturedGuildEvent'
import { HallMemberStats } from '@/components/hall/HallMemberStats'
import { HallQuickStats } from '@/components/hall/HallQuickStats'
import { UpcomingEventsList } from '@/components/hall/UpcomingEventsList'
import { GUILD, displayRace } from '@/lib/guild-config'
import { fullName } from '@/lib/names'
import { computeGuildRosterSnapshot } from '@/lib/guild-roster-snapshot'
import { countSecretSantaSignups } from '@/lib/events-data'
import { getFeaturedHallEvent, getUpcomingEvents } from '@/lib/upcoming-events'

export const dynamic = 'force-dynamic'
import { countGuildMembers, filterGuildMembers } from '@/lib/guild-member-count'
import { getLatestUniqueAccountCount } from '@/lib/latest-grm-import'
import { isSwornActiveOnSite } from '@/lib/site-characters'

type MainChar = {
  id: string
  last_name?: string | null
  name: string
  class: CharacterClass
  race: string | null
  level: number
  rank_name: string | null
  professions: { name: string; skill_level: number; is_primary: boolean }[]
}

type FeedEntry = {
  key: string
  who: string
  what: string
  cls: string | null
  when: string | null
}

const CLASS_COLORS: Record<string, string> = {
  MAGE: '#3fc7eb', PALADIN: '#f48cba', WARRIOR: '#c69b3a', PRIEST: '#ffffff',
  DRUID: '#ff7c0a', HUNTER: '#aad372', ROGUE: '#fff468', WARLOCK: '#8788ee',
  SHAMAN: '#0070dd',
}

const tile: CSSProperties = {
  background: 'rgba(26,18,8,0.6)',
  border: '1px solid rgba(61,46,21,0.5)',
  borderRadius: 4,
}

const eyebrow: CSSProperties = {
  fontFamily: 'var(--be-font-display)',
  fontSize: '0.7rem',
  letterSpacing: '0.18em',
  textTransform: 'uppercase',
  color: 'rgba(201,150,26,0.85)',
  margin: '0 0 12px',
}

function relativeTime(dateStr: string | null): string {
  if (!dateStr) return 'GUILD CREATED'
  const diff = Date.now() - new Date(dateStr).getTime()
  const mins = Math.floor(diff / 60_000)
  const hours = Math.floor(diff / 3_600_000)
  const days = Math.floor(diff / 86_400_000)
  if (days >= 7) return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  if (days > 0) return `${days} day${days !== 1 ? 's' : ''} ago`
  if (hours > 0) return `${hours} hour${hours !== 1 ? 's' : ''} ago`
  if (mins > 0) return `${mins} minute${mins !== 1 ? 's' : ''} ago`
  return 'just now'
}

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: profileRaw } = await supabase
    .from('users')
    .select('display_name, discord_username, role, has_completed_onboarding, claimed_character_id')
    .eq('id', user?.id ?? '')
    .single()

  const profile = profileRaw as {
    display_name: string | null
    discord_username: string | null
    role: string | null
    has_completed_onboarding: boolean | null
    claimed_character_id: string | null
  } | null

  let mainChar: MainChar | null = null

  if (profile?.claimed_character_id) {
    const { data: charData } = await supabase
      .from('characters')
      .select('id, name, last_name, class, race, level, rank_name, professions(name, skill_level, is_primary)')
      .eq('id', profile.claimed_character_id)
      .single()
    mainChar = charData as unknown as MainChar
  }

  const { data: yourCharsRaw } = await supabase
    .from('characters')
    .select('id, is_main, left_guild_at, hide_from_roster')
    .eq('claimed_by', user?.id ?? '')
    .is('left_guild_at', null)
    .eq('hide_from_roster', false)

  type YourCharRow = { id: string; is_main: boolean | null; left_guild_at: string | null; hide_from_roster: boolean | null }
  const yourActiveChars = ((yourCharsRaw ?? []) as YourCharRow[])
  const yourCharCount = yourActiveChars.length
  const yourAltCount = yourActiveChars.filter((c) => c.is_main !== true).length
  const yourMainCount = yourActiveChars.filter((c) => c.is_main === true).length

  const adminDb = createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  )

  const { data: rosterCharsRaw } = await adminDb
    .from('characters')
    .select('id, name, last_name, class, race, level, rank_name, last_online_days, claimed_by, user_id, left_guild_at, hide_from_roster, claimed_at, is_main, imported_from_grm')
    .eq('hide_from_roster', false)
    .is('left_guild_at', null)

  type RosterCharRow = {
    id: string
    name: string
    last_name: string | null
    class: string
    race: string | null
    level: number
    rank_name: string | null
    last_online_days: number | null
    claimed_by: string | null
    user_id: string | null
    left_guild_at: string | null
    hide_from_roster: boolean | null
    claimed_at: string | null
    is_main: boolean | null
    imported_from_grm: boolean | null
  }
  const rosterChars = (rosterCharsRaw ?? []) as RosterCharRow[]
  const grmActiveChars = filterGuildMembers(rosterChars)

  const guildActiveCount = countGuildMembers(rosterChars)
  const uniqueAccountCount = await getLatestUniqueAccountCount(adminDb)
  const guildRosterSnapshot = computeGuildRosterSnapshot(
    grmActiveChars.map((c) => ({
      level: c.level,
      class: c.class,
      race: c.race,
      rank_name: c.rank_name,
      last_online_days: c.last_online_days,
    })),
  )

  const featuredEvent = getFeaturedHallEvent()
  const upcomingEvents = getUpcomingEvents()
  const secretSantaSignupCount =
    featuredEvent?.id === 'secret-santa' ? await countSecretSantaSignups() : undefined

  const swornForFeed = rosterChars
    .filter(isSwornActiveOnSite)
    .sort((a, b) => {
      const ta = a.claimed_at ? new Date(a.claimed_at).getTime() : 0
      const tb = b.claimed_at ? new Date(b.claimed_at).getTime() : 0
      return tb - ta
    })

  const feedEntries: FeedEntry[] = [
    ...swornForFeed.map((char) => ({
      key: char.id,
      who: fullName(char.name, char.last_name),
      what: 'signed the Blades Edge charter.',
      cls: char.class,
      when: char.claimed_at,
    })),
    { key: 'guild-founded', who: GUILD.guildMaster, what: 'founded Blades Edge', cls: null, when: null },
  ]

  const displayName = (mainChar ? fullName(mainChar.name, mainChar.last_name) : null) || profile?.display_name || 'Adventurer'

  const mainLine =
    yourMainCount > 0
      ? `1 main, ${yourAltCount} alt${yourAltCount !== 1 ? 's' : ''}`
      : yourCharCount > 0
        ? `${yourCharCount} character${yourCharCount !== 1 ? 's' : ''}`
        : '0 characters'

  return (
    <div className="be-hall-page page-container" style={{ display: 'flex', flexDirection: 'column', gap: 20, paddingTop: '1.75rem', paddingBottom: '1.75rem' }}>

      <div>
        <p style={{ fontFamily: 'var(--be-font-display)', fontSize: '0.65rem', letterSpacing: '0.2em', color: 'var(--be-gold)', textTransform: 'uppercase', margin: '0 0 6px' }}>
          Guild Hall
        </p>
        <h1 className="character-name hall-greeting-name" style={{ fontFamily: "'Cinzel Decorative', serif", fontSize: '3rem', color: '#f0e6c8', lineHeight: 1, margin: '0 0 8px' }}>
          {displayName}
        </h1>
        {mainChar && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 }}>
            <p style={{ fontFamily: "'Spectral', serif", fontStyle: 'italic', color: 'rgba(138,122,90,0.8)', fontSize: '1rem', margin: 0 }}>
              {[displayRace(mainChar.race), mainChar.class, `Level ${mainChar.level}`].filter(Boolean).join(' · ')}
            </p>
            {mainChar.rank_name && (
              <div className="be-rank-pill" style={{ whiteSpace: 'nowrap', marginLeft: 16 }}>
                {mainChar.rank_name}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="hall-main-grid" style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 20 }}>
        <FeaturedGuildEvent event={featuredEvent} signupCount={secretSantaSignupCount} />

        <div className="hall-stats-grid" style={{ display: 'flex', flexDirection: 'column', gap: 12, alignSelf: 'stretch' }}>
          <HallMemberStats
            yourCharCount={yourCharCount}
            mainLine={mainLine}
            guildActiveCount={guildActiveCount}
            uniqueAccountCount={uniqueAccountCount}
          />
          <HallQuickStats snapshot={guildRosterSnapshot} />
        </div>
      </div>

      <div className="hall-bottom-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        <div style={tile}>
          <div style={{ padding: '22px 22px 0' }}>
            <p style={eyebrow}>Hall Feed</p>
          </div>
          {feedEntries.map((entry) => {
            const color = entry.cls ? (CLASS_COLORS[entry.cls] ?? 'var(--be-gold)') : 'var(--be-gold)'
            const isPinned = entry.key === 'guild-founded'
            return (
              <div key={entry.key} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 22px', borderTop: '1px solid rgba(61,46,21,0.4)', opacity: isPinned ? 0.65 : 1 }}>
                <div style={{ width: 32, height: 32, borderRadius: '50%', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: `${color}33`, border: `1px solid ${color}99`, fontFamily: 'var(--be-font-display)', fontSize: '0.75rem', color }}>
                  {entry.who.slice(0, 1)}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ margin: 0, fontFamily: "'Spectral', serif", fontSize: '0.9rem', color: '#f0e6c8', lineHeight: 1.3 }}>
                    <span style={{ fontFamily: 'var(--be-font-display)', color }}>{entry.who}</span>
                    <span style={{ color: 'rgba(138,122,90,0.8)', marginLeft: 5 }}>{entry.what}</span>
                  </p>
                </div>
                <span style={{ fontFamily: 'monospace', fontSize: '0.65rem', color: 'rgba(138,122,90,0.6)', textTransform: 'uppercase', flexShrink: 0, whiteSpace: 'nowrap' }}>
                  {relativeTime(entry.when)}
                </span>
              </div>
            )
          })}
        </div>

        <div className="hall-right-stack" style={{ display: 'flex', flexDirection: 'column', gap: 20, minHeight: 0 }}>
          <UpcomingEventsList events={upcomingEvents} />
          <ActiveLFGCalls variant="sidebar" />
        </div>
      </div>
    </div>
  )
}