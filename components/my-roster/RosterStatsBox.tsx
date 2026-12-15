import type { CSSProperties, ReactNode } from 'react'
import type { RosterBreakdown } from '@/lib/roster-stats'

const CLASS_COLORS: Record<string, string> = {
  MAGE: '#3fc7eb', PALADIN: '#f48cba', WARRIOR: '#c69b3a', PRIEST: '#ffffff',
  DRUID: '#ff7c0a', HUNTER: '#aad372', ROGUE: '#fff468', WARLOCK: '#8788ee',
  SHAMAN: '#0070dd', DEATH_KNIGHT: '#c41e3a', MONK: '#00ff98', DEMON_HUNTER: '#a330c9',
}

export function RosterStatsBox({ stats }: { stats: RosterBreakdown }) {
  const tile: CSSProperties = {
    background: 'rgba(26,18,8,0.6)',
    border: '1px solid rgba(61,46,21,0.5)',
    borderRadius: 4,
    padding: '24px 40px',
  }

  const sectionLabel: CSSProperties = {
    fontFamily: 'var(--be-font-display)',
    fontSize: '0.62rem',
    letterSpacing: '0.1em',
    textTransform: 'uppercase',
    color: 'rgba(138,122,90,0.65)',
    margin: '0 0 8px',
  }

  return (
    <div className="vitals-tile" style={tile}>
      <p style={{ fontFamily: 'var(--be-font-display)', fontSize: '0.7rem', letterSpacing: '0.18em', textTransform: 'uppercase', color: 'rgba(201,150,26,0.85)', margin: '0 0 16px' }}>
        Roster stats
      </p>
      <p style={{ fontFamily: "'Spectral', serif", fontSize: '0.92rem', color: '#c4b490', margin: '0 0 20px' }}>
        <span style={{ fontFamily: 'var(--be-font-display)', color: 'var(--be-gold)', fontSize: '1.5rem' }}>{stats.total}</span>
        {' '}
        character{stats.total !== 1 ? 's' : ''} claimed
      </p>

      <StatSection title="By class" labelStyle={sectionLabel}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {stats.classes.length === 0 ? (
            <span style={{ fontFamily: "'Spectral', serif", fontStyle: 'italic', color: 'rgba(138,122,90,0.55)' }}>—</span>
          ) : (
            stats.classes.map((c) => (
              <span
                key={c.className}
                style={{
                  fontFamily: 'var(--be-font-display)',
                  fontSize: '0.65rem',
                  letterSpacing: '0.04em',
                  color: CLASS_COLORS[c.className] ?? '#c9961a',
                  border: `1px solid ${(CLASS_COLORS[c.className] ?? '#c9961a')}55`,
                  padding: '4px 10px',
                  borderRadius: 2,
                }}
              >
                {c.className} {c.count}
              </span>
            ))
          )}
        </div>
      </StatSection>

      <StatSection title="By race" labelStyle={sectionLabel}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 12px' }}>
          {stats.races.map((r) => (
            <span key={r.race} style={{ fontFamily: "'Spectral', serif", fontSize: '0.85rem', color: '#c4b490' }}>
              {r.race} <span style={{ color: 'var(--be-gold)' }}>{r.count}</span>
            </span>
          ))}
        </div>
      </StatSection>

      <StatSection title="By level" labelStyle={sectionLabel}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(72px, 1fr))', gap: 8 }}>
          {stats.levels.map((band) => (
            <div key={band.label} style={{ textAlign: 'center' }}>
              <p style={{ margin: 0, fontFamily: 'monospace', fontSize: '0.9rem', color: '#f0e6c8' }}>{band.count}</p>
              <p style={{ margin: 0, fontFamily: 'var(--be-font-display)', fontSize: '0.55rem', color: 'rgba(138,122,90,0.7)' }}>Lv {band.label}</p>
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