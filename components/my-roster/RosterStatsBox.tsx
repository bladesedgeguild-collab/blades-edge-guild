import type { CSSProperties } from 'react'
import type { RosterBreakdown } from '@/lib/roster-stats'
import { RosterBreakdownSections } from '@/components/my-roster/RosterBreakdownSections'

export function RosterStatsBox({ stats }: { stats: RosterBreakdown }) {
  const tile: CSSProperties = {
    background: 'rgba(26,18,8,0.6)',
    border: '1px solid rgba(61,46,21,0.5)',
    borderRadius: 4,
    padding: '24px 40px',
  }

  return (
    <div className="vitals-tile" style={tile}>
      <p style={{ fontFamily: 'var(--be-font-display)', fontSize: '0.7rem', letterSpacing: '0.18em', textTransform: 'uppercase', color: 'rgba(201,150,26,0.85)', margin: '0 0 16px' }}>
        Roster stats
      </p>
      <p style={{ fontFamily: "'Spectral', serif", fontSize: '0.92rem', color: '#c4b490', margin: '0 0 20px', textWrap: 'pretty' }}>
        <span style={{ fontFamily: 'var(--be-font-display)', color: 'var(--be-gold)', fontSize: '1.5rem' }}>{stats.total}</span>
        {' '}
        character{stats.total !== 1 ? 's' : ''} claimed
      </p>

      <RosterBreakdownSections stats={stats} myRoster />
    </div>
  )
}