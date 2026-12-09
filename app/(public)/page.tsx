export const dynamic = 'force-dynamic'

import { CtaLoginPanel } from '@/components/landing/CtaLoginPanel'
import { GuildGallery } from '@/components/landing/GuildGallery'
import { HeroSlideshow } from '@/components/landing/HeroSlideshow'
import { LaunchCountdown } from '@/components/landing/LaunchCountdown'
import { RosterBoard } from '@/components/landing/RosterBoard'
import { FoundersMeter } from '@/components/roster/FoundersMeter'
import { createClient } from '@supabase/supabase-js'
import GMCorner from '@/components/GMCorner'
import { GUILD } from '@/lib/guild-config'
import { HERO_SLIDES } from '@/lib/guild-scenes'
import { activeSwornKeys, CURRENT_GUILDIE_COUNT, mergeHomepageRoster, ROSTER_AS_OF, splitSwornRoster, type SiteRosterChar } from '@/lib/homepage-roster'
import { preload } from 'react-dom'

function SectionDivider() {
  return (
    <div className="flex items-center justify-center py-10">
      <div className="flex items-center w-[200px]">
        <div className="flex-1 h-px" style={{ background: 'linear-gradient(to right, transparent, #c9961a)' }} />
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="flex-shrink-0 mx-1">
          <polygon points="7,1 13,7 7,13 1,7" fill="#c9961a" opacity="0.6" />
        </svg>
        <div className="flex-1 h-px" style={{ background: 'linear-gradient(to left, transparent, #c9961a)' }} />
      </div>
    </div>
  )
}

export default async function LandingPage() {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )

  const [swornUsersResult, charsResult] = await Promise.all([
    supabase
      .from('users')
      .select('claimed_character_id')
      .eq('has_completed_onboarding', true),
    supabase
      .from('characters')
      .select('name, last_name, class, race, level, rank_name, rank_index, professions(name, skill_level, is_primary)')
      .eq('hide_from_roster', false)
      .is('left_guild_at', null)
      .order('rank_index', { ascending: true, nullsFirst: false })
      .order('level', { ascending: false }),
  ])

  const claimedIds = (swornUsersResult.data ?? [])
    .map((user) => user.claimed_character_id)
    .filter((id): id is string => typeof id === 'string' && id.length > 0)

  const { data: claimedChars } = claimedIds.length > 0
    ? await supabase
      .from('characters')
      .select('name, last_name')
      .in('id', claimedIds)
    : { data: [] as { name: string; last_name: string | null }[] }

  const swornKeys = activeSwornKeys(claimedChars ?? [])
  const swornCount = swornKeys.size

  type LiveChar = {
    name: string
    last_name: string | null
    class: string
    race?: string | null
    level: number
    rank_name: string | null
    professions?: { name: string; skill_level: number; is_primary: boolean }[]
  }
  const liveChars: LiveChar[] = (charsResult.data ?? []) as LiveChar[]

  // Snapshot levels and ranks for the 233 current members, plus every active
  // site character whose name is not in that snapshot. Nothing is written back.
  const rosterEntries = mergeHomepageRoster(liveChars as SiteRosterChar[]).map((c) => ({
    name: c.name,
    last_name: c.last_name,
    class: c.class,
    level: c.level,
    rank_name: c.rank_name,
    status: 'new' as const,
    race: c.race,
    professions: c.professions,
  }))
  const { sworn, rest } = splitSwornRoster(rosterEntries, swornKeys)

  const opening = HERO_SLIDES[0]
  preload(opening.src, {
    as: 'image',
    fetchPriority: 'high',
    imageSrcSet: opening.srcSet,
    imageSizes: '100vw',
  })

  return (
    <div style={{ backgroundColor: '#1a1208' }}>

      {/* ── Hero ── */}
      <section
        className="hero-section relative min-h-screen"
        style={{ backgroundColor: '#0d0b07' }}
      >
        <HeroSlideshow />
        <div
          className="hero-overlay absolute inset-0 pointer-events-none"
          style={{
            background:
              'linear-gradient(to bottom, rgba(13,11,7,0.5) 0%, rgba(13,11,7,0.08) 16%, transparent 34%, transparent 56%, rgba(26,18,8,0.62) 76%, rgba(26,18,8,0.9) 90%, #1a1208 100%)',
          }}
        />
        <div
          className="hero-overlay absolute inset-0 pointer-events-none"
          style={{
            background:
              'linear-gradient(to right, rgba(13,11,7,0.62) 0%, transparent 24%, transparent 66%, rgba(13,11,7,0.4) 84%, rgba(13,11,7,0.8) 100%)',
          }}
        />

        <div
          className="hero-countdown-panel absolute z-10 w-full"
          style={{
            bottom: -55,
            left: '50%',
            transform: 'translateX(-50%)',
            maxWidth: 680,
            backgroundColor: 'rgba(13,11,7,0.82)',
            backdropFilter: 'blur(6px)',
            borderTop: '1px solid rgba(201,150,26,0.3)',
            borderRadius: 0,
            padding: '20px 32px 24px',
            display: 'flex',
            flexDirection: 'column',
            gap: 16,
          }}
        >
          <LaunchCountdown />
          <FoundersMeter swornCount={swornCount} />
        </div>

        {/* Mobile hero text — stacked in flow above the countdown (see .hero-section in globals.css) */}
        <div
          className="hero-title-wrapper flex sm:hidden relative z-20 flex-col"
          style={{ alignItems: 'flex-end', paddingBottom: 8, paddingRight: 16, paddingLeft: 16, gap: 8 }}
        >
          <p
            className="hero-guild-name"
            style={{
              fontFamily: "'Cinzel Decorative', serif",
              color: '#c9961a',
              textShadow: '0 2px 24px rgba(0,0,0,0.9)',
              margin: 0,
            }}
          >
            Blades Edge
          </p>
          <p
            className="hero-guild-subtitle"
            style={{
              fontFamily: "'Cinzel', serif",
              color: 'rgba(240,230,200,0.75)',
              textShadow: '0 2px 24px rgba(0,0,0,0.9)',
              margin: 0,
            }}
          >
            Est. {GUILD.established} · {GUILD.game} · {GUILD.faction} · {GUILD.ruleset}
          </p>
          <a href="/recruit" className="hero-recruit-btn" style={{ marginTop: 0 }}>
            ✦ New? Start Here
          </a>
        </div>

        {/* Desktop hero text — right-aligned */}
        <div
          className="absolute z-20 text-right hidden sm:block"
          style={{ bottom: 180, right: 0, paddingRight: 32 }}
        >
          <p
            style={{
              fontFamily: "'Cinzel Decorative', serif",
              fontSize: '3.5rem',
              color: '#c9961a',
              textShadow: '0 2px 24px rgba(0,0,0,0.9)',
              lineHeight: 1.15,
            }}
          >
            Blades Edge
          </p>
          <p
            style={{
              fontFamily: "'Cinzel', serif",
              fontSize: '0.95rem',
              letterSpacing: '0.22em',
              color: 'rgba(240,230,200,0.75)',
              textShadow: '0 2px 24px rgba(0,0,0,0.9)',
              marginTop: 8,
            }}
          >
            Est. {GUILD.established} · {GUILD.game} · {GUILD.faction} · {GUILD.ruleset}
          </p>
          <a href="/recruit" className="hero-recruit-btn">
            ✦ New to Blades Edge? Start Here
          </a>
        </div>
      </section>

      {/* ── Guildies ── */}
      <section className="pt-24 pb-20 px-4" style={{ backgroundColor: '#1a1208', overflowX: 'clip' }}>
        <div className="max-w-6xl mx-auto">

          <div className="text-center mb-10">
            <h2
              className="text-4xl sm:text-5xl font-bold mb-3"
              style={{ fontFamily: "'Cinzel', serif", color: '#c9961a' }}
            >
              A New Age. A New Charter.
            </h2>
            <p
              className="text-lg italic"
              style={{ fontFamily: "'Crimson Pro', serif", color: '#8a7a5a' }}
            >
              Blades Edge is forming for {GUILD.game}. Sign the charter and be a founding member.
            </p>
          </div>

          <div className="text-center mb-8">
            <p
              style={{
                fontFamily: "'Cinzel', serif",
                fontSize: 'clamp(1.15rem, 2.6vw, 1.55rem)',
                color: '#f0e6c8',
                letterSpacing: '0.03em',
                margin: 0,
              }}
            >
              Founding Members of Blades Edge · {CURRENT_GUILDIE_COUNT} · updated as of {ROSTER_AS_OF}
            </p>
            <p
              className="mt-2"
              style={{
                fontFamily: "'Cinzel', serif",
                fontSize: 'clamp(1rem, 2.2vw, 1.25rem)',
                color: '#c9961a',
                margin: 0,
              }}
            >
              Number of Members Sworn · {swornCount}
            </p>
          </div>

          <RosterBoard sworn={sworn} rest={rest} />

          <GuildGallery />
          <GMCorner
            layout="inline"
            quote="Thanks for coming to the guild website! I am currently working on it so let me know of issues!"
          />

        </div>
      </section>

      <SectionDivider />

      {/* ── CTA ── */}
      <section
        className="py-20 px-4 text-center"
        style={{ background: 'linear-gradient(to bottom, #1a1208, #0d0b07)' }}
      >
        <div className="max-w-xl mx-auto flex flex-col items-center gap-6">
          <div>
            <h2
              className="font-bold whitespace-nowrap mb-3"
              style={{
                fontFamily: "'Cinzel Decorative', serif",
                fontSize: 'clamp(1.6rem, 4.5vw, 3.5rem)',
                color: '#c9961a',
              }}
            >
              SIGN THE CHARTER.
            </h2>
            <p
              className="text-base italic"
              style={{ fontFamily: "'Crimson Pro', serif", color: '#8a7a5a' }}
            >
              Be among the first to carry the Blades Edge banner into {GUILD.game}.
            </p>
          </div>

          <CtaLoginPanel />

          <p
            style={{ fontFamily: "'Crimson Pro', serif", color: '#8a7a5a', fontSize: '0.85rem' }}
          >
            New to Blades Edge? Create an account and sign the charter.
          </p>
        </div>
      </section>

    </div>
  )
}
