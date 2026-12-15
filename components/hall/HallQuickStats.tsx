import type { CSSProperties } from 'react'
import { formatClassLabel, type GuildRosterSnapshot } from '@/lib/guild-roster-snapshot'

const CLASS_COLORS: Record<string, string> = {
  MAGE: '#3fc7eb', PALADIN: '#f48cba', WARRIOR: '#c69b3a', PRIEST: '#ffffff',
  DRUID: '#ff7c0a', HUNTER: '#aad372', ROGUE: '#fff468', WARLOCK: '#8788ee',
  SHAMAN: '#0070dd',
}

const tile: CSSProperties = {
  background: 'rgba(26,18,8,0.6)',
  border: '1px solid rgba(61,46,21,0.5)',
  borderRadius: 4,
  padding: '18px 20px',
}

const eyebrow: CSSProperties = {
  fontFamily: 'var(--be-font-display)',
  fontSize: '0.62rem',
  letterSpacing: '0.12em',
  textTransform: 'uppercase',
  color: 'rgba(201,150,26,0.75)',
  margin: '0 0 6px',
}

const statBig: CSSProperties = {
  fontFamily: 'var(--be-font-display)',
  fontSize: '1.5rem',
  color: 'var(--be-gold)',
  lineHeight: 1.1,
  margin: 0,
}

export function HallQuickStats({ snapshot }: { snapshot: GuildRosterSnapshot }) {
  const bandsAsc = [...snapshot.levelBands].reverse()

  return (
    <div className="hall-quick-stats" style={tile}>
      <p style={{ ...eyebrow, marginBottom: 10, color: 'rgba(201,150,26,0.85)' }}>Guild roster snapshot</p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px 20px', marginBottom: 14 }}>
        <div>
          <p style={eyebrow}>Total members</p>
          <p style={statBig}>{snapshot.activeCount}</p>
        </div>
        <div>
          <p style={eyebrow}>Average level</p>
          <p style={statBig}>{snapshot.averageLevel.toFixed(1)}</p>
        </div>
        <div>
          <p style={eyebrow}>At level 60</p>
          <p style={statBig}>{snapshot.level60Count}</p>
        </div>
        <div>
          <p style={eyebrow}>Levels 55–59</p>
          <p style={statBig}>{snapshot.closingInCount}</p>
        </div>
      </div>

      <p style={eyebrow}>By level</p>
      <div
        className="hall-quick-levels"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(64px, 1fr))',
          gap: 6,
          marginBottom: 14,
        }}
      >
        {bandsAsc.map((band) => (
          <div key={band.label} style={{ textAlign: 'center' }}>
            <p style={{ margin: 0, fontFamily: 'monospace', fontSize: '1.1rem', color: '#f0e6c8' }}>{band.count}</p>
            <p style={{ margin: 0, fontFamily: 'var(--be-font-display)', fontSize: '0.55rem', color: 'rgba(138,122,90,0.75)' }}>
              Lv {band.label}
            </p>
          </div>
        ))}
      </div>

      <p style={eyebrow}>By class</p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {snapshot.classTable.map((row) => {
          const color = CLASS_COLORS[row.className] ?? '#c9961a'
          return (
            <span
              key={row.className}
              style={{
                display: 'inline-flex',
                alignItems: 'baseline',
                gap: 6,
                fontFamily: 'var(--be-font-display)',
                fontSize: '0.65rem',
                letterSpacing: '0.04em',
                color,
                border: `1px solid ${color}55`,
                padding: '4px 10px',
                borderRadius: 2,
              }}
            >
              {formatClassLabel(row.className)}
              <span style={{ fontSize: '1.5rem', lineHeight: 1 }}>{row.count}</span>
            </span>
          )
        })}
      </div>
    </div>
  )
}