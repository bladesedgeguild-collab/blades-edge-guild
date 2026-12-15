import type { CSSProperties } from 'react'
import { ClassCountChipColumns } from '@/components/roster/ClassCountGrid'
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
  padding: '14px 22px 20px',
  display: 'flex',
  flexDirection: 'column',
}

const eyebrow: CSSProperties = {
  fontFamily: 'var(--be-font-display)',
  fontSize: '0.7rem',
  letterSpacing: '0.18em',
  textTransform: 'uppercase',
  color: 'rgba(201,150,26,0.85)',
  margin: 0,
}

const statMid: CSSProperties = {
  fontFamily: 'var(--be-font-display)',
  fontSize: '1.15rem',
  color: 'var(--be-gold)',
  lineHeight: 1.1,
  margin: 0,
}

export function HallQuickStats({ snapshot }: { snapshot: GuildRosterSnapshot }) {
  const classRows = snapshot.classTable.slice(0, 9).map((row) => ({
    key: row.className,
    label: formatClassLabel(row.className),
    count: row.count,
    color: CLASS_COLORS[row.className] ?? '#c9961a',
  }))

  return (
    <div className="hall-quick-stats" style={tile}>
      <div
        className="hall-quick-summary"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
          gap: 10,
          marginBottom: 14,
        }}
      >
        <div>
          <p className="hall-quick-stat-label" style={eyebrow}>Total members</p>
          <p style={statMid}>{snapshot.activeCount}</p>
        </div>
        <div>
          <p className="hall-quick-stat-label" style={eyebrow}>Average level</p>
          <p style={statMid}>{snapshot.averageLevel.toFixed(1)}</p>
        </div>
        <div>
          <p className="hall-quick-stat-label" style={eyebrow}>At level 60</p>
          <p style={statMid}>{snapshot.level60Count}</p>
        </div>
        <div>
          <p className="hall-quick-stat-label" style={eyebrow}>Levels 55–59</p>
          <p style={statMid}>{snapshot.closingInCount}</p>
        </div>
      </div>

      <ClassCountChipColumns className="hall-quick-class-grid" items={classRows} />
    </div>
  )
}