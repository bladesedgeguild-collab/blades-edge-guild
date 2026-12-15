import type { CSSProperties } from 'react'
import { EventCountdownFooter } from '@/components/events/EventCountdownFooter'

const stripBase: CSSProperties = {
  fontFamily: 'var(--be-font-display)',
  letterSpacing: '0.22em',
  textTransform: 'uppercase',
  textAlign: 'center',
  color: '#0d0b07',
  background: 'var(--be-gold)',
  padding: '10px 12px',
}

const body: CSSProperties = {
  flex: 1,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  padding: '18px 16px 14px',
  textAlign: 'center',
  gap: 8,
  background: 'rgba(10, 8, 5, 0.92)',
}

export function EventDateCalendarSide({
  weekdayStrip,
  dayNumber,
  dateLine,
  timeLine,
  locationLine,
  showCountdown = true,
  eventInstantMs,
}: {
  weekdayStrip: string
  dayNumber: string
  dateLine: string
  timeLine: string
  locationLine?: string
  showCountdown?: boolean
  eventInstantMs?: number
}) {
  return (
    <aside className="event-calendar-side" aria-label="Event date">
      <div className="event-calendar-weekday" style={{ ...stripBase, fontSize: '0.82rem' }}>
        {weekdayStrip.toUpperCase()}
      </div>
      <div style={body}>
        <p style={{ fontFamily: "'Cinzel Decorative', serif", fontSize: '4.25rem', lineHeight: 1, color: '#f0e6c8', margin: 0 }}>
          {dayNumber}
        </p>
        <p style={{ margin: 0, fontFamily: 'var(--be-font-display)', fontSize: '0.82rem', letterSpacing: '0.08em', color: 'rgba(201,150,26,0.95)' }}>
          {dateLine}
        </p>
        <p style={{ margin: 0, fontFamily: "'Spectral', serif", fontSize: '0.95rem', color: 'rgba(240,230,200,0.9)', lineHeight: 1.45 }}>
          {timeLine}
        </p>
        {locationLine && (
          <p style={{ margin: '2px 0 0', fontFamily: "'Spectral', serif", fontSize: '0.84rem', color: 'rgba(138,122,90,0.92)', lineHeight: 1.45 }}>
            {locationLine}
          </p>
        )}
      </div>
      {showCountdown && <EventCountdownFooter eventInstantMs={eventInstantMs} />}
    </aside>
  )
}

export function EventSuggestionCalendarSide() {
  return (
    <aside className="event-calendar-side" aria-label="Suggested event">
      <div style={{ ...stripBase, fontSize: '0.62rem' }}>Suggested event</div>
      <div style={body}>
        <p style={{ fontFamily: "'Cinzel Decorative', serif", fontSize: '3.5rem', lineHeight: 1, color: 'var(--be-gold)', margin: '0 0 8px' }}>?</p>
        <p style={{ margin: 0, fontFamily: "'Spectral', serif", fontSize: '0.84rem', color: 'rgba(240,230,200,0.86)', lineHeight: 1.45 }}>
          Pick something cool and let the officers know what you want.
        </p>
      </div>
    </aside>
  )
}