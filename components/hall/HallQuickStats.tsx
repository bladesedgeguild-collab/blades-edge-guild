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
  padding: 22,
}

const eyebrow: CSSProperties = {
  fontFamily: 'var(--be-font-display)',
  fontSize: '0.62rem',
  letterSpacing: '0.12em',
  textTransform: 'uppercase',
  color: 'rgba(201,150,26,0.75)',
  margin: '0 0 4px',
}

const statMid: CSSProperties = {
  fontFamily: 'var(--be-font-display)',
  fontSize: '1.15rem',
  color: 'var(--be-gold)',
  lineHeight: 1.1,
  margin: 0,
}

export function HallQuickStats({ snapshot }: { snapshot: GuildRosterSnapshot }) {
  const classRows = snapshot.classTable.slice(0, 9)

  return (
    <div className="hall-quick-stats" style={tile}>
      <div className="hall-quick-summary" style={{ display: 'flex', flexWrap: 'wrap', gap: '10px 14px', marginBottom: 10 }}>
        <div>
          <p style={eyebrow}>Total members</p>
          <p style={statMid}>{snapshot.activeCount}</p>
        </div>
        <div>
          <p style={eyebrow}>Average level</p>
          <p style={statMid}>{snapshot.averageLevel.toFixed(1)}</p>
        </div>
        <div>
          <p style={eyebrow}>At level 60</p>
          <p style={statMid}>{snapshot.level60Count}</p>
        </div>
        <div>
          <p style={eyebrow}>Levels 55–59</p>
          <p style={statMid}>{snapshot.closingInCount}</p>
        </div>
      </div>

      <div
        className="hall-quick-class-grid"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: '4px 10px',
        }}
      >
        {classRows.map((row) => {
          const color = CLASS_COLORS[row.className] ?? '#c9961a'
          return (
            <div
              key={row.className}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'baseline',
                gap: 4,
                fontFamily: 'var(--be-font-display)',
                fontSize: '0.58rem',
                letterSpacing: '0.03em',
                color,
                minWidth: 0,
              }}
            >
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {formatClassLabel(row.className)}
              </span>
              <span style={{ fontSize: '0.95rem', lineHeight: 1, flexShrink: 0 }}>{row.count}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}