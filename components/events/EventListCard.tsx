import type { CSSProperties } from 'react'
import Link from 'next/link'
import type { UpcomingEvent } from '@/lib/upcoming-events'
import {
  EVENT_CARD_OVERLAY_GRADIENT,
  GUILD_SCENES,
  SECRET_SANTA_EVENT_BANNER,
  SECRET_SANTA_EVENT_OVERLAY_GRADIENT,
} from '@/lib/guild-scenes'
import { EventDateCalendarSide } from '@/components/events/EventCalendarSide'

const eyebrow: CSSProperties = {
  fontFamily: 'var(--be-font-display)',
  fontSize: '0.7rem',
  letterSpacing: '0.18em',
  textTransform: 'uppercase',
  margin: '0 0 12px',
}

const shell: CSSProperties = {
  background: 'rgba(26,18,8,0.6)',
  border: '1px solid rgba(61,46,21,0.5)',
  borderRadius: 4,
  minHeight: 320,
  position: 'relative',
  overflow: 'hidden',
  width: '100%',
  display: 'grid',
  gridTemplateColumns: 'minmax(0, 1fr) minmax(280px, 42%)',
  alignItems: 'stretch',
}

type EventListCardProps = {
  event?: UpcomingEvent
  empty?: boolean
  buttonHref?: string
  buttonLabel?: string
  isLoggedIn?: boolean
  signupCount?: number
}

export function EventListCard({
  event,
  empty,
  buttonHref,
  buttonLabel,
  isLoggedIn = false,
  signupCount,
}: EventListCardProps) {
  if (empty) {
    return (
      <div style={{ ...shell, gridTemplateColumns: '1fr', borderColor: 'rgba(201,150,26,0.25)', background: 'rgba(20,14,6,0.45)' }}>
        <div style={{ position: 'relative', minHeight: 320, padding: 24 }}>
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: 'linear-gradient(135deg, rgba(12,10,6,0.88) 0%, rgba(30,22,10,0.65) 100%)',
            }}
          />
          <div className="campaign-banner-content" style={{ position: 'relative', zIndex: 2 }}>
            <p style={{ ...eyebrow, color: 'rgba(201,150,26,0.5)' }}>Guild events</p>
            <h2
              style={{
                fontFamily: 'var(--be-font-display)',
                fontSize: '1.35rem',
                color: 'rgba(201,150,26,0.62)',
                margin: 0,
                lineHeight: 1.3,
                textWrap: 'balance',
              }}
            >
              Nothing currently scheduled, more coming soon
            </h2>
          </div>
        </div>
      </div>
    )
  }

  if (!event) return null

  const isSecretSanta = event.id === 'secret-santa'
  const bg = isSecretSanta ? SECRET_SANTA_EVENT_BANNER.src : GUILD_SCENES.guildies.src
  const bgPosition = isSecretSanta ? SECRET_SANTA_EVENT_BANNER.position : 'center'
  const overlayGradient = isSecretSanta
    ? SECRET_SANTA_EVENT_OVERLAY_GRADIENT
    : EVENT_CARD_OVERLAY_GRADIENT

  const defaultHref = isLoggedIn ? (event.href ?? '/login') : '/login'
  const href = buttonHref ?? defaultHref
  const label = buttonLabel ?? (isLoggedIn ? 'Sign up / Details' : 'Sign up / Details')

  return (
    <div className="events-featured-card" style={shell}>
      <div className="events-featured-art" style={{ position: 'relative', minHeight: 320 }}>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundImage: `url('${bg}')`,
            backgroundSize: 'cover',
            backgroundPosition: bgPosition,
          }}
        />
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: overlayGradient,
            zIndex: 1,
          }}
        />
        <div
          className="campaign-banner-content events-featured-copy"
          style={{ position: 'absolute', bottom: 0, left: 0, right: 0, padding: '34px 24px 24px', zIndex: 2 }}
        >
          <p style={{ ...eyebrow, color: 'var(--be-gold)' }}>Guild event</p>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 8 }}>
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
              {isSecretSanta ? ' · 6 PM server time' : ''}
            </p>
          </div>
          <h2
            style={{
              fontFamily: "'Cinzel Decorative', serif",
              fontSize: '1.65rem',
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
          {href && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap' }}>
              <Link
                href={href}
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
                {label}
              </Link>
              {isSecretSanta && typeof signupCount === 'number' && (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    borderLeft: '1px solid rgba(201,150,26,0.45)',
                    paddingLeft: 18,
                  }}
                  aria-label={`${signupCount} signed up so far`}
                >
                  <span
                    style={{
                      fontFamily: 'var(--be-font-display)',
                      fontSize: '2.75rem',
                      lineHeight: 1,
                      fontWeight: 700,
                      color: '#f5c84c',
                      textShadow: '0 2px 16px rgba(232,184,56,0.35)',
                    }}
                  >
                    {signupCount}
                  </span>
                  <span
                    style={{
                      fontFamily: 'var(--be-font-display)',
                      fontSize: '0.8rem',
                      letterSpacing: '0.14em',
                      textTransform: 'uppercase',
                      color: '#f0e6c8',
                      lineHeight: 1.25,
                    }}
                  >
                    Signed up
                    <br />
                    so far
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {isSecretSanta && (
        <EventDateCalendarSide
          weekdayStrip="Tuesday"
          dayNumber="22"
          dateLine="December 22, 2026"
          timeLine="6 PM server time"
          locationLine="Ironforge, between the Auction House and the Bank"
        />
      )}
    </div>
  )
}