import Link from 'next/link'
import type { CSSProperties } from 'react'
import type { UpcomingEvent } from '@/lib/upcoming-events'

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

const PLACEHOLDER_ROWS = 4

export function UpcomingEventsList({ events }: { events: UpcomingEvent[] }) {
  const displayEvents = events.slice(0, PLACEHOLDER_ROWS)
  const padCount = Math.max(0, PLACEHOLDER_ROWS - displayEvents.length)

  return (
    <div className="hall-upcoming-panel" style={tile}>
      <div style={{ padding: '22px 22px 0' }}>
        <p style={eyebrow}>Upcoming</p>
      </div>
      {events.length === 0 ? (
        <p style={{ padding: '12px 22px 22px', margin: 0, fontFamily: "'Spectral', serif", fontStyle: 'italic', color: 'rgba(138,122,90,0.75)' }}>
          Nothing on the calendar right now.
        </p>
      ) : (
        <>
        {displayEvents.map((event) => {
          const inner = (
            <>
              <div style={{ textAlign: 'left', minWidth: 88, flexShrink: 0 }}>
                <p style={{ margin: 0, fontFamily: 'var(--be-font-display)', fontSize: '0.58rem', letterSpacing: '0.1em', color: 'rgba(138,122,90,0.85)', textTransform: 'uppercase' }}>
                  {event.whenLabel}
                </p>
                {event.isGuildEvent && (
                  <span style={{ fontFamily: 'var(--be-font-display)', fontSize: '0.52rem', letterSpacing: '0.1em', color: 'var(--be-gold)', textTransform: 'uppercase' }}>
                    Guild Event
                  </span>
                )}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <p
                  style={{
                    margin: 0,
                    fontFamily: event.isGuildEvent ? "'Cinzel Decorative', serif" : 'var(--be-font-display)',
                    fontSize: event.isGuildEvent ? '0.95rem' : '0.85rem',
                    color: event.isGuildEvent ? '#c9961a' : '#f0e6c8',
                    lineHeight: 1.35,
                    textWrap: 'pretty',
                  }}
                >
                  {event.title}
                </p>
                <p style={{ margin: '4px 0 0', fontFamily: "'Spectral', serif", fontSize: '0.78rem', color: 'rgba(138,122,90,0.8)' }}>
                  {event.scheduleLabel}
                </p>
              </div>
            </>
          )

          const rowStyle: CSSProperties = {
            display: 'flex',
            alignItems: 'flex-start',
            gap: 16,
            padding: '12px 22px',
            borderTop: '1px solid rgba(61,46,21,0.4)',
            textDecoration: 'none',
          }

          if (event.href) {
            return (
              <Link key={event.id} href={event.href} style={{ ...rowStyle, color: 'inherit' }}>
                {inner}
              </Link>
            )
          }
          return (
            <div key={event.id} style={rowStyle}>
              {inner}
            </div>
          )
        })}
        {Array.from({ length: padCount }, (_, i) => (
          <div
            key={`pad-${i}`}
            className="hall-upcoming-pad"
            style={{
              minHeight: 56,
              borderTop: '1px solid rgba(61,46,21,0.25)',
              opacity: 0.35,
            }}
            aria-hidden
          />
        ))}
        </>
      )}
    </div>
  )
}