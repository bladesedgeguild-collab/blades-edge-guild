export const dynamic = 'force-dynamic'

import { CtaLoginPanel } from '@/components/landing/CtaLoginPanel'
import { GuildChronicles } from '@/components/landing/GuildChronicles'
import { GuildWatermark } from '@/components/landing/GuildWatermark'
import { GuildGallery } from '@/components/landing/GuildGallery'
import { HeroSlideshow } from '@/components/landing/HeroSlideshow'
import { LaunchCountdown } from '@/components/landing/LaunchCountdown'
import { RosterBoard } from '@/components/landing/RosterBoard'
import { FoundersMeter } from '@/components/roster/FoundersMeter'
import { createClient } from '@supabase/supabase-js'
import GMCorner from '@/components/GMCorner'
import { GM_CORNER_QUOTE } from '@/lib/gm-corner-quote'
import { GUILD } from '@/lib/guild-config'
import { HERO_SLIDES } from '@/lib/guild-scenes'
import { formatRosterAsOf, mergeHomepageRoster, splitSwornRoster, swornIdentityKeysFromCharacters, type SiteRosterChar } from '@/lib/homepage-roster'
import { isExcludedOwnerAlt, isRegisteredMarqueeCharacter } from '@/lib/guild-owner'
import { countGuildMembers } from '@/lib/guild-member-count'
import { identityKey } from '@/lib/roster-sync'
import { countSwornActiveOnSite } from '@/lib/site-characters'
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

  const { data: charsResult } = await supabase
    .from('characters')
    .select('name, last_name, class, race, level, rank_name, rank_index, updated_at, claimed_by, user_id, is_main, imported_from_grm, professions(name, skill_level, is_primary)')
    .eq('hide_from_roster', false)
    .is('left_guild_at', null)
    .order('rank_index', { ascending: true, nullsFirst: false })
    .order('level', { ascending: false })

  type LiveChar = {
    name: string
    last_name: string | null
    class: string
    race?: string | null
    level: number
    rank_name: string | null
    updated_at?: string | null
    claimed_by: string | null
    user_id: string | null
    is_main: boolean | null
    imported_from_grm?: boolean | null
    left_guild_at?: string | null
    hide_from_roster?: boolean | null
    professions?: { name: string; skill_level: number; is_primary: boolean }[]
  }
  const liveChars: LiveChar[] = (charsResult ?? []) as LiveChar[]

  const swornKeys = swornIdentityKeysFromCharacters(liveChars)
  const swornCount = countSwornActiveOnSite(liveChars)
  const memberCount = countGuildMembers(liveChars)
  const rosterAsOf = formatRosterAsOf(liveChars.map((c) => c.updated_at))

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
  const { sworn, rest: unregisteredMarquee } = splitSwornRoster(rosterEntries, swornKeys)

  const liveByKey = new Map(liveChars.map((c) => [identityKey(c.name, c.last_name), c]))
  const registeredMarquee = sworn.filter((char) => {
    const row = liveByKey.get(identityKey(char.name, char.last_name))
    if (!row) return false
    return isRegisteredMarqueeCharacter(row, swornKeys, identityKey)
  })

  const notOwnerMarqueeRow = (char: { name: string; last_name: string | null }) => {
    const row = liveByKey.get(identityKey(char.name, char.last_name))
    if (!row) return true
    return !isExcludedOwnerAlt(row)
  }

  const swornMarquee = sworn.filter(notOwnerMarqueeRow)
  const unregisteredForPills = unregisteredMarquee.filter(notOwnerMarqueeRow)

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

        {/* Mobile hero text — stacked in flow (see .hero-section in globals.css) */}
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
          style={{ bottom: 'calc(var(--navbar-height, 56px) + 248px)', right: 0, paddingRight: 32 }}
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

      <section className="hero-live-panel px-4" style={{ backgroundColor: '#1a1208' }}>
        <div
          className="mx-auto"
          style={{
            maxWidth: 960,
            backgroundColor: 'rgba(13,11,7,0.82)',
            borderTop: '1px solid rgba(201,150,26,0.3)',
            padding: '20px 32px 24px',
            display: 'flex',
            flexDirection: 'column',
            gap: 16,
          }}
        >
          <LaunchCountdown memberCount={memberCount} asOf={rosterAsOf} />
          <FoundersMeter swornCount={swornCount} memberCount={memberCount} />
          <a href="#sign-the-charter" className="hero-recruit-btn hero-swear-btn">
            Swear in by registering below
          </a>
        </div>
      </section>

      {/* ── Guildies ── */}
      <section className="guild-brown pt-16 pb-20 px-4" style={{ backgroundColor: '#1a1208' }}>
        <GuildWatermark />
        <div className="guild-crest-watermark" aria-hidden>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/hammered-steel-shield-crest.png" alt="" width={540} height={720} />
        </div>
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

          <RosterBoard
            registeredMarquee={registeredMarquee}
            unregisteredMarquee={unregisteredForPills}
            swornMarquee={swornMarquee}
            allSworn={sworn}
            members={rosterEntries}
            swornCount={swornCount}
          />

          <GuildGallery />
          <GuildChronicles />

        </div>
      </section>

      <SectionDivider />

      {/* ── CTA ── */}
      <section
        id="sign-the-charter"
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

      <GMCorner scrollActivate quote={GM_CORNER_QUOTE} />
    </div>
  )
}
