import type { CSSProperties, ReactNode } from 'react'
import { ClassSpreadChips } from '@/components/roster/ClassCountGrid'
import { LevelBandGrid } from '@/components/roster/LevelBandGrid'
import {
  MY_ROSTER_CLASS_CHIP_COUNT_SIZE,
  MY_ROSTER_CLASS_CHIP_NAME_SIZE,
} from '@/components/roster/roster-stat-tokens'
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
          <ClassSpreadChips
            items={stats.classes}
            nameSize={MY_ROSTER_CLASS_CHIP_NAME_SIZE}
            countSize={MY_ROSTER_CLASS_CHIP_COUNT_SIZE}
            classColors={CLASS_COLORS}
          />
        ) : (
          <ClassSpreadChips
            items={stats.classes}
            nameSize="0.65rem"
            countSize="1.5rem"
            classColors={CLASS_COLORS}
          />
        )}
      </StatSection>
      )}

      {!compact && (
        <StatSection title="By race" labelStyle={labelStyle}>
          <div className="roster-by-race-row" style={{ display: 'flex', flexWrap: 'nowrap', gap: '8px 14px', overflowX: 'auto' }}>
            {stats.races.map((r) => (
              <span key={r.race} style={{ fontFamily: "'Spectral', serif", fontSize: '0.85rem', color: '#c4b490', whiteSpace: 'nowrap', flexShrink: 0 }}>
                {r.race} <span style={{ color: 'var(--be-gold)' }}>{r.count}</span>
              </span>
            ))}
          </div>
        </StatSection>
      )}

      <StatSection title="By level" labelStyle={labelStyle}>
        <LevelBandGrid bands={stats.levels} />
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