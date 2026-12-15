import type { CSSProperties, ReactNode } from 'react'
import type { RosterBreakdown } from '@/lib/roster-stats'

const CLASS_COLORS: Record<string, string> = {
  MAGE: '#3fc7eb', PALADIN: '#f48cba', WARRIOR: '#c69b3a', PRIEST: '#ffffff',
  DRUID: '#ff7c0a', HUNTER: '#aad372', ROGUE: '#fff468', WARLOCK: '#8788ee',
  SHAMAN: '#0070dd', DEATH_KNIGHT: '#c41e3a', MONK: '#00ff98', DEMON_HUNTER: '#a330c9',
}

const sectionLabel: CSSProperties = {
  fontFamily: 'var(--be-font-display)',
  fontSize: '0.62rem',
  letterSpacing: '0.1em',
  textTransform: 'uppercase',
  color: 'rgba(138,122,90,0.65)',
  margin: '0 0 8px',
}

const sectionLabelMyRoster: CSSProperties = {
  ...sectionLabel,
  fontSize: '1.24rem',
}

export function RosterBreakdownSections({
  stats,
  compact = false,
  myRoster = false,
  hideClass = false,
}: {
  stats: RosterBreakdown
  compact?: boolean
  myRoster?: boolean
  hideClass?: boolean
}) {
  const labelStyle = myRoster ? sectionLabelMyRoster : sectionLabel

  return (
    <div className={`roster-breakdown-sections${myRoster ? ' roster-breakdown-sections--my-roster' : ''}`}>
      {!hideClass && (
      <StatSection title="By class" labelStyle={labelStyle}>
        {myRoster ? (
          <div
            className="my-roster-class-cols"
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: '8px 16px',
            }}
          >
            {stats.classes.length === 0 ? (
              <span style={{ fontFamily: "'Spectral', serif", fontStyle: 'italic', color: 'rgba(138,122,90,0.55)' }}>—</span>
            ) : (
              stats.classes.map((c) => (
                <div
                  key={c.className}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'baseline',
                    gap: 8,
                    fontFamily: 'var(--be-font-display)',
                    fontSize: '0.65rem',
                    letterSpacing: '0.04em',
                    color: CLASS_COLORS[c.className] ?? '#c9961a',
                  }}
                >
                  <span>{c.className}</span>
                  <span style={{ fontSize: '1.5rem', lineHeight: 1 }}>{c.count}</span>
                </div>
              ))
            )}
          </div>
        ) : (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {stats.classes.length === 0 ? (
              <span style={{ fontFamily: "'Spectral', serif", fontStyle: 'italic', color: 'rgba(138,122,90,0.55)' }}>—</span>
            ) : (
              stats.classes.map((c) => (
                <span
                  key={c.className}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'baseline',
                    gap: 6,
                    fontFamily: 'var(--be-font-display)',
                    fontSize: '0.65rem',
                    letterSpacing: '0.04em',
                    color: CLASS_COLORS[c.className] ?? '#c9961a',
                    border: `1px solid ${(CLASS_COLORS[c.className] ?? '#c9961a')}55`,
                    padding: '4px 10px',
                    borderRadius: 2,
                  }}
                >
                  {c.className}
                  <span style={{ fontSize: '1.5rem', lineHeight: 1 }}>{c.count}</span>
                </span>
              ))
            )}
          </div>
        )}
      </StatSection>
      )}

      {!compact && (
        <StatSection title="By race" labelStyle={labelStyle}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 12px' }}>
            {stats.races.map((r) => (
              <span key={r.race} style={{ fontFamily: "'Spectral', serif", fontSize: '0.85rem', color: '#c4b490' }}>
                {r.race} <span style={{ color: 'var(--be-gold)' }}>{r.count}</span>
              </span>
            ))}
          </div>
        </StatSection>
      )}

      <StatSection title="By level" labelStyle={labelStyle}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(72px, 1fr))', gap: 8 }}>
          {stats.levels.map((band) => (
            <div key={band.label} style={{ textAlign: 'center' }}>
              <p
                style={{
                  margin: 0,
                  fontFamily: 'monospace',
                  fontSize: myRoster ? '0.9rem' : '1.8rem',
                  color: '#f0e6c8',
                }}
              >
                {band.count}
              </p>
              <p
                style={{
                  margin: 0,
                  fontFamily: 'var(--be-font-display)',
                  fontSize: myRoster ? '1.1rem' : '0.55rem',
                  color: 'rgba(138,122,90,0.7)',
                }}
              >
                Lv {band.label}
              </p>
            </div>
          ))}
        </div>
      </StatSection>
    </div>
  )
}

function StatSection({
  title,
  labelStyle,
  children,
}: {
  title: string
  labelStyle: CSSProperties
  children: ReactNode
}) {
  return (
    <div style={{ marginBottom: 18 }}>
      <p style={labelStyle}>{title}</p>
      {children}
    </div>
  )
}