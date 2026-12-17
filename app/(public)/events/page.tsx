import { Metadata } from 'next'
import { createClient } from '@/lib/supabase/server'
import { getGuildEvents } from '@/lib/upcoming-events'
import { EventListCard } from '@/components/events/EventListCard'
import { EventSuggestionCard } from '@/components/events/EventSuggestionCard'
import { OfficerSuggestionsList } from '@/components/events/OfficerEventsPanels'
import { countSecretSantaSignups, fetchEventSuggestions } from '@/lib/events-data'

export const dynamic = 'force-dynamic'
import { isOfficerRole } from '@/lib/officer'
import { GuildWatermark } from '@/components/landing/GuildWatermark'
import GMCorner from '@/components/GMCorner'
import { GM_CORNER_QUOTE } from '@/lib/gm-corner-quote'
import './events.css'

export const metadata: Metadata = {
  title: 'Events | Blades Edge',
  description: 'Guild events and sign-ups for Blades Edge.',
}

export default async function EventsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  let isOfficer = false
  if (user) {
    const { data: profile } = await supabase.from('users').select('role').eq('id', user.id).single()
    isOfficer = isOfficerRole(profile?.role)
  }

  const guildEvents = getGuildEvents()
  const secretSantaSignupCount = await countSecretSantaSignups()
  const suggestions = isOfficer ? await fetchEventSuggestions() : []
  const hasEvents = guildEvents.length > 0

  return (
    <div className="events-page">
      <GuildWatermark place="dungeons" />
      <div className="events-page-inner page-container">
        <header>
          <p className="events-eyebrow">Blades Edge gatherings</p>
          <h1>Guild events</h1>
          <p className="events-lead">
            Sign up for officer-run events, meet in game, and help us plan what comes next on the calendar.
          </p>
        </header>

        <div className="events-stack">
          {hasEvents ? (
            guildEvents.map((event) => (
              <EventListCard
                key={event.id}
                event={event}
                isLoggedIn={!!user}
                signupCount={event.id === 'secret-santa' ? secretSantaSignupCount : undefined}
              />
            ))
          ) : (
            <EventListCard empty />
          )}
          <EventSuggestionCard hasEvents={hasEvents} isLoggedIn={!!user} />
        </div>

        {isOfficer && (
          <section className="events-officer-block" aria-label="Officer event suggestions">
            <h2
              style={{
                fontFamily: 'var(--be-font-display)',
                fontSize: '0.85rem',
                letterSpacing: '0.1em',
                textTransform: 'uppercase',
                color: 'var(--be-gold)',
                margin: '0 0 14px',
              }}
            >
              Member event suggestions (officers)
            </h2>
            <OfficerSuggestionsList rows={suggestions} />
          </section>
        )}
      </div>
      <GMCorner scrollActivate quote={GM_CORNER_QUOTE} />
    </div>
  )
}