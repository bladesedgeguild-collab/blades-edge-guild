import type { CSSProperties } from 'react'
import type { RosterBreakdown } from '@/lib/roster-stats'

const CLASS_COLORS: Record<string, string> = {
  MAGE: '#3fc7eb', PALADIN: '#f48cba', WARRIOR: '#c69b3a', PRIEST: '#ffffff',
  DRUID: '#ff7c0a', HUNTER: '#aad372', ROGUE: '#fff468', WARLOCK: '#8788ee',
  SHAMAN: '#0070dd',
}

const tile: CSSProperties = {
  background: 'rgba(26,18,8,0.6)',
  border: '1px solid rgba(61,46,21,0.5)',
  borderRadius: 4,
  padding: 22,
}

const eyebrow: CSSProperties = {
  fontFamily: 'var(--be-font-display)',
  fontSize: '0.7rem',
  letterSpacing: '0.18em',
  textTransform: 'uppercase',
  color: 'rgba(201,150,26,0.85)',
  margin: '0 0 12px',
}

export function HallRosterSnapshot({ stats }: { stats: RosterBreakdown }) {
  const maxClass = Math.max(1, ...stats.classes.map((c) => c.count))

  return (
    <div style={tile}>
      <p style={{ ...eyebrow, color: 'var(--be-portal)' }}>Current campaign</p>
      <h2
        style={{
          fontFamily: 'var(--be-font-display)',
          fontSize: '1.15rem',
          color: '#f0e6c8',
          margin: '0 0 8px',
          lineHeight: 1.3,
          textWrap: 'balance',
        }}
      >
        Leveling to 60 and running dungeons with guildies
      </h2>
      <p
        style={{
          fontFamily: "'Spectral', serif",
          fontSize: '0.88rem',
          color: 'rgba(138,122,90,0.88)',
          margin: '0 0 16px',
          lineHeight: 1.45,
          textWrap: 'pretty',
        }}
      >
        The guild is focused on leveling and running dungeons together.
      </p>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 14px', marginBottom: 14 }}>
        {stats.levels.map((band) => (
          <span
            key={band.label}
            style={{
              fontFamily: 'monospace',
              fontSize: '0.68rem',
              color: 'rgba(240,230,200,0.75)',
            }}
          >
            <span style={{ color: 'var(--be-gold)' }}>{band.count}</span>
            {' '}
            Lv {band.label}
          </span>
        ))}
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {stats.classes.map((c) => {
          const color = CLASS_COLORS[c.className] ?? '#c9961a'
          const pct = Math.round((c.count / maxClass) * 100)
          return (
            <div
              key={c.className}
              style={{
                flex: '1 1 88px',
                minWidth: 72,
                maxWidth: 120,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
                <span style={{ fontFamily: 'var(--be-font-display)', fontSize: '0.58rem', color, letterSpacing: '0.04em' }}>
                  {c.className}
                </span>
                <span style={{ fontFamily: 'monospace', fontSize: '0.62rem', color: 'rgba(138,122,90,0.9)' }}>{c.count}</span>
              </div>
              <div style={{ height: 3, background: 'rgba(61,46,21,0.6)', borderRadius: 1 }}>
                <div style={{ height: '100%', width: `${pct}%`, backgroundColor: color, borderRadius: 1 }} />
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}