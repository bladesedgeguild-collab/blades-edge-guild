'use client'

import type { CSSProperties } from 'react'
import Link from 'next/link'
import type { UpcomingEvent } from '@/lib/upcoming-events'
import { HALL_CAMPAIGN_PLACEHOLDER } from '@/lib/upcoming-events'
import {
  EVENT_CARD_OVERLAY_GRADIENT,
  GUILD_SCENES,
  SECRET_SANTA_EVENT_BANNER,
  SECRET_SANTA_EVENT_OVERLAY_GRADIENT,
} from '@/lib/guild-scenes'

const eyebrow: CSSProperties = {
  fontFamily: 'var(--be-font-display)',
  fontSize: '0.7rem',
  letterSpacing: '0.18em',
  textTransform: 'uppercase',
  margin: '0 0 12px',
}

/** Set true later to rotate featured guild event + campaign card (~10s). */
const ENABLE_FEATURED_ROTATION = false
const ROTATION_MS = 10_000

type FeaturedSlide =
  | { kind: 'event'; event: UpcomingEvent }
  | { kind: 'campaign'; title: string; blurb: string }

function buildSlides(event: UpcomingEvent | null): FeaturedSlide[] {
  const slides: FeaturedSlide[] = []
  if (event) slides.push({ kind: 'event', event })
  slides.push({
    kind: 'campaign',
    title: HALL_CAMPAIGN_PLACEHOLDER.title,
    blurb: HALL_CAMPAIGN_PLACEHOLDER.blurb,
  })
  return slides
}

export function FeaturedGuildEvent({
  event,
  signupCount,
}: {
  event: UpcomingEvent | null
  signupCount?: number
}) {
  const slides = buildSlides(event)
  // When ENABLE_FEATURED_ROTATION is true, cycle `slides` every ROTATION_MS in state.
  const visibleSlide = ENABLE_FEATURED_ROTATION ? slides[0] : slides[0] ?? null
  void ROTATION_MS
  const isSecretSanta =
    visibleSlide?.kind === 'event' && visibleSlide.event.id === 'secret-santa'
  const bg = isSecretSanta ? SECRET_SANTA_EVENT_BANNER.src : GUILD_SCENES.guildies.src
  const bgPosition = isSecretSanta ? SECRET_SANTA_EVENT_BANNER.position : 'center'
  const overlayGradient = isSecretSanta
    ? SECRET_SANTA_EVENT_OVERLAY_GRADIENT
    : EVENT_CARD_OVERLAY_GRADIENT

  return (
    <div
      className="hall-featured-event"
      style={{
        background: 'rgba(26,18,8,0.6)',
        border: '1px solid rgba(61,46,21,0.5)',
        borderRadius: 4,
        minHeight: '100%',
        height: '100%',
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
        className="campaign-banner-content"
        style={{ position: 'absolute', bottom: 0, left: 0, right: '18%', padding: 24, zIndex: 2 }}
      >
        {!visibleSlide ? (
          <>
            <p style={{ ...eyebrow, color: 'var(--be-gold)' }}>Featured guild event</p>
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
          </>
        ) : visibleSlide.kind === 'campaign' ? (
          <>
            <p style={{ ...eyebrow, color: 'var(--be-portal)' }}>Current campaign</p>
            <h2
              style={{
                fontFamily: 'var(--be-font-display)',
                fontSize: '1.35rem',
                color: '#f0e6c8',
                margin: '0 0 10px',
                lineHeight: 1.25,
                textWrap: 'balance',
              }}
            >
              {visibleSlide.title}
            </h2>
            <p
              style={{
                fontFamily: "'Spectral', serif",
                fontSize: '0.9rem',
                color: 'rgba(240,230,200,0.82)',
                margin: 0,
                lineHeight: 1.5,
                textWrap: 'pretty',
              }}
            >
              {visibleSlide.blurb}
            </p>
          </>
        ) : (
          <EventBody event={visibleSlide.event} signupCount={signupCount} />
        )}
      </div>
    </div>
  )
}

function EventBody({ event, signupCount }: { event: UpcomingEvent; signupCount?: number }) {
  return (
    <>
      <p style={{ ...eyebrow, color: 'var(--be-gold)' }}>Featured guild event</p>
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
        <div style={{ display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap' }}>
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
          {event.id === 'secret-santa' && typeof signupCount === 'number' && (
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
    </>
  )
}