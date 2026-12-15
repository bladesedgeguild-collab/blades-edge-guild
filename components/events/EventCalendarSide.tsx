import type { CSSProperties } from 'react'

const sideShell: CSSProperties = {
  position: 'absolute',
  top: 0,
  right: 0,
  bottom: 0,
  width: '28%',
  minWidth: 148,
  maxWidth: 220,
  zIndex: 2,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'stretch',
  justifyContent: 'stretch',
  borderLeft: '1px solid rgba(61, 46, 21, 0.55)',
  background: 'rgba(10, 8, 5, 0.72)',
}

const strip: CSSProperties = {
  fontFamily: 'var(--be-font-display)',
  fontSize: '0.62rem',
  letterSpacing: '0.22em',
  textTransform: 'uppercase',
  textAlign: 'center',
  color: '#0d0b07',
  background: 'var(--be-gold)',
  padding: '8px 6px',
}

const body: CSSProperties = {
  flex: 1,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  padding: '14px 12px 16px',
  textAlign: 'center',
  gap: 6,
}

export function EventDateCalendarSide({
  weekdayStrip,
  dayNumber,
  dateLine,
  timeLine,
  locationLine,
}: {
  weekdayStrip: string
  dayNumber: string
  dateLine: string
  timeLine: string
  locationLine?: string
}) {
  return (
    <aside className="event-calendar-side" style={sideShell} aria-label="Event date">
      <div style={strip}>{weekdayStrip}</div>
      <div style={body}>
        <p style={{ fontFamily: "'Cinzel Decorative', serif", fontSize: '3.25rem', lineHeight: 1, color: '#f0e6c8', margin: 0 }}>
          {dayNumber}
        </p>
        <p style={{ margin: 0, fontFamily: 'var(--be-font-display)', fontSize: '0.68rem', letterSpacing: '0.06em', color: 'rgba(201,150,26,0.9)' }}>
          {dateLine}
        </p>
        <p style={{ margin: 0, fontFamily: "'Spectral', serif", fontSize: '0.82rem', color: 'rgba(240,230,200,0.88)', lineHeight: 1.4 }}>
          {timeLine}
        </p>
        {locationLine && (
          <p style={{ margin: '4px 0 0', fontFamily: "'Spectral', serif", fontSize: '0.78rem', color: 'rgba(138,122,90,0.9)', lineHeight: 1.45 }}>
            {locationLine}
          </p>
        )}
      </div>
    </aside>
  )
}

export function EventSuggestionCalendarSide() {
  return (
    <aside className="event-calendar-side" style={sideShell} aria-label="Suggested event">
      <div style={strip}>Suggested event</div>
      <div style={body}>
        <p style={{ fontFamily: "'Cinzel Decorative', serif", fontSize: '3.5rem', lineHeight: 1, color: 'var(--be-gold)', margin: '0 0 8px' }}>?</p>
        <p style={{ margin: 0, fontFamily: "'Spectral', serif", fontSize: '0.84rem', color: 'rgba(240,230,200,0.86)', lineHeight: 1.45 }}>
          Pick something cool and let the officers know what you want.
        </p>
      </div>
    </aside>
  )
}