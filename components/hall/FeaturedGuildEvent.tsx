import type { CSSProperties } from 'react'
import Link from 'next/link'
import type { UpcomingEvent } from '@/lib/upcoming-events'
import { GUILD_SCENES } from '@/lib/guild-scenes'

const eyebrow: CSSProperties = {
  fontFamily: 'var(--be-font-display)',
  fontSize: '0.7rem',
  letterSpacing: '0.18em',
  textTransform: 'uppercase',
  margin: '0 0 12px',
}

export function FeaturedGuildEvent({ event }: { event: UpcomingEvent | null }) {
  const bg = GUILD_SCENES.guildies.src

  return (
    <div
      style={{
        background: 'rgba(26,18,8,0.6)',
        border: '1px solid rgba(61,46,21,0.5)',
        borderRadius: 4,
        minHeight: 260,
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: `url('${bg}')`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'linear-gradient(95deg, rgba(10,8,5,0.95) 0%, rgba(10,8,5,0.82) 42%, rgba(10,8,5,0.45) 72%, rgba(10,8,5,0.2) 100%)',
          zIndex: 1,
        }}
      />

      <div
        className="campaign-banner-content"
        style={{ position: 'absolute', bottom: 0, left: 0, right: '18%', padding: 24, zIndex: 2 }}
      >
        <p style={{ ...eyebrow, color: 'var(--be-gold)' }}>Featured guild event</p>

        {event ? (
          <>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 8 }}>
              {event.isGuildEvent && (
                <span
                  style={{
                    fontFamily: 'var(--be-font-display)',
                    fontSize: '0.58rem',
                    letterSpacing: '0.14em',
                    textTransform: 'uppercase',
                    color: '#0d0b07',
                    backgroundColor: 'var(--be-gold)',
                    padding: '3px 10px',
                    borderRadius: 2,
                  }}
                >
                  Guild Event
                </span>
              )}
              <p
                style={{
                  margin: 0,
                  fontFamily: 'var(--be-font-display)',
                  fontSize: '0.72rem',
                  letterSpacing: '0.06em',
                  color: 'rgba(201,150,26,0.9)',
                }}
              >
                {event.scheduleLabel}
                {event.id === 'secret-santa' ? ' · 6 PM server time' : ''}
              </p>
            </div>
            <h2
              style={{
                fontFamily: event.isGuildEvent ? "'Cinzel Decorative', serif" : 'var(--be-font-display)',
                fontSize: event.isGuildEvent ? '1.65rem' : '1.5rem',
                color: '#f0e6c8',
                margin: '0 0 10px',
                lineHeight: 1.2,
                textWrap: 'balance',
              }}
            >
              {event.title}
            </h2>
            {event.blurb && (
              <p
                style={{
                  fontFamily: "'Spectral', serif",
                  fontSize: '0.95rem',
                  color: 'rgba(240,230,200,0.82)',
                  margin: '0 0 18px',
                  lineHeight: 1.5,
                  textWrap: 'pretty',
                }}
              >
                {event.blurb}
              </p>
            )}
            {event.href && (
              <Link
                href={event.href}
                style={{
                  padding: '9px 22px',
                  backgroundColor: 'var(--be-gold)',
                  color: '#0d0b07',
                  borderRadius: 'var(--be-radius)',
                  fontFamily: 'var(--be-font-display)',
                  fontSize: '0.72rem',
                  letterSpacing: '0.08em',
                  textDecoration: 'none',
                  display: 'inline-block',
                }}
              >
                Sign up / Details
              </Link>
            )}
          </>
        ) : (
          <>
            <h2
              style={{
                fontFamily: 'var(--be-font-display)',
                fontSize: '1.35rem',
                color: '#f0e6c8',
                margin: '0 0 10px',
                lineHeight: 1.25,
              }}
            >
              No events scheduled
            </h2>
            <p
              style={{
                fontFamily: "'Spectral', serif",
                fontSize: '0.9rem',
                color: 'rgba(138,122,90,0.85)',
                margin: 0,
                lineHeight: 1.5,
              }}
            >
              Check back soon — officers will post the next guild gathering here.
            </p>
          </>
        )}
      </div>
    </div>
  )
}