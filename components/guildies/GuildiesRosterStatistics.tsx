import type { CSSProperties } from 'react'
import { GUILD } from '@/lib/guild-config'
import { formatRosterGrowthSinceBaseline, ROSTER_BASELINE_NOV_11 } from '@/lib/roster-baseline'
import { formatClassLabel, type GuildRosterSnapshot } from '@/lib/guild-roster-snapshot'
import type { ClassStat } from '@/lib/roster-stats'
import { RosterBreakdownSections } from '@/components/my-roster/RosterBreakdownSections'
import { computeRosterBreakdown } from '@/lib/roster-stats'

const CLASS_COLORS: Record<string, string> = {
  MAGE: '#3fc7eb', PALADIN: '#f48cba', WARRIOR: '#c69b3a', PRIEST: '#ffffff',
  DRUID: '#ff7c0a', HUNTER: '#aad372', ROGUE: '#fff468', WARLOCK: '#8788ee',
  SHAMAN: '#0070dd',
}

const shell: CSSProperties = {
  background: 'rgba(26,18,8,0.55)',
  border: '1px solid rgba(61,46,21,0.45)',
  borderRadius: 4,
  padding: '24px 28px',
  marginBottom: 24,
}

const sectionLabel: CSSProperties = {
  fontFamily: 'var(--be-font-display)',
  fontSize: '0.62rem',
  letterSpacing: '0.12em',
  textTransform: 'uppercase',
  color: 'rgba(201,150,26,0.7)',
  margin: '0 0 6px',
}

const bodyText: CSSProperties = {
  fontFamily: "'Spectral', serif",
  fontSize: '0.9rem',
  color: 'rgba(240,230,200,0.85)',
  margin: 0,
  lineHeight: 1.5,
  textWrap: 'pretty',
}

export function GuildiesRosterStatistics({
  snapshot,
  rosterLevels,
}: {
  snapshot: GuildRosterSnapshot
  rosterLevels: { level: number; class: string; race?: string | null }[]
}) {
  const breakdown = computeRosterBreakdown(rosterLevels)
  const growthLine = formatRosterGrowthSinceBaseline(snapshot.activeCount)

  return (
    <section className="guildies-roster-statistics page-container" style={{ ...shell, paddingTop: '1.75rem' }} id="guild-roster-statistics">
      <p style={{ ...sectionLabel, color: 'var(--be-gold)', marginBottom: 10 }}>Guild roster statistics</p>
      <h2
        style={{
          fontFamily: 'var(--be-font-display)',
          fontSize: 'clamp(1.1rem, 2.2vw, 1.45rem)',
          color: '#f0e6c8',
          margin: '0 0 16px',
          lineHeight: 1.35,
          textWrap: 'balance',
        }}
      >
        <span style={{ color: 'var(--be-gold)' }}>{GUILD.name}</span>
        {' is '}
        <strong>{snapshot.activeCount}</strong>
        {' strong, '}
        {growthLine}
      </h2>

      <div
        className="guildies-stats-grid"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
          gap: '20px 28px',
          marginBottom: 20,
        }}
      >
        <RosterBreakdownSections stats={breakdown} compact />

        <div>
          {snapshot.rarestClassNote && (
            <p style={{ ...bodyText, fontStyle: 'italic', color: 'var(--be-portal)', marginBottom: 12 }}>
              {snapshot.rarestClassNote}
            </p>
          )}
          <p style={sectionLabel}>Top races</p>
          <p style={{ ...bodyText, fontFamily: 'monospace', fontSize: '0.82rem' }}>{snapshot.raceSummaryLine}</p>
        </div>

        <div>
          <p style={sectionLabel}>Class spread (level 40+)</p>
          <ClassChips items={snapshot.classSpread40} />
          {snapshot.wantedNote40 && (
            <p style={{ ...bodyText, marginTop: 8, fontStyle: 'italic', color: 'var(--be-portal)', fontSize: '0.84rem' }}>
              {snapshot.wantedNote40}
            </p>
          )}
        </div>
      </div>

      <StatsTable
        headers={['Class', 'Count', 'Avg level', `${ROSTER_BASELINE_NOV_11.label} → now`]}
        rows={snapshot.classTable.map((row) => [
          formatClassLabel(row.className),
          String(row.count),
          row.avgLevel.toFixed(1),
          row.countGrowth,
        ])}
        classColors={snapshot.classTable.map((row) => CLASS_COLORS[row.className] ?? '#c9961a')}
      />

      <div style={{ marginTop: 16 }}>
        <p style={sectionLabel}>Ranks</p>
        <p style={{ ...bodyText, fontSize: '0.82rem', color: 'rgba(200,190,160,0.9)' }}>
          {snapshot.rankCounts.map((r) => `${r.rankName} ${r.count}`).join(' · ')}
        </p>
      </div>
    </section>
  )
}

function ClassChips({ items }: { items: ClassStat[] }) {
  if (items.length === 0) {
    return <span style={{ ...bodyText, fontStyle: 'italic', color: 'rgba(138,122,90,0.7)' }}>None yet</span>
  }
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
      {items.map((c) => {
        const color = CLASS_COLORS[c.className] ?? '#c9961a'
        return (
          <span
            key={c.className}
            style={{
              fontFamily: 'var(--be-font-display)',
              fontSize: '0.62rem',
              letterSpacing: '0.04em',
              color,
              border: `1px solid ${color}66`,
              padding: '3px 8px',
              borderRadius: 2,
            }}
          >
            {c.className} {c.count}
          </span>
        )
      })}
    </div>
  )
}

function StatsTable({
  headers,
  rows,
  classColors,
}: {
  headers: string[]
  rows: string[][]
  classColors?: string[]
}) {
  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 360 }}>
        <thead>
          <tr>
            {headers.map((h) => (
              <th
                key={h}
                scope="col"
                style={{
                  textAlign: h === 'Count' || h === 'Avg level' || h.includes('→') ? 'right' : 'left',
                  fontFamily: 'var(--be-font-display)',
                  fontSize: '0.55rem',
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  color: 'rgba(138,122,90,0.85)',
                  padding: '4px 8px',
                  borderBottom: '1px solid rgba(61,46,21,0.5)',
                }}
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((cells, i) => (
            <tr key={cells[0] ?? i}>
              {cells.map((cell, j) => (
                <td
                  key={`${i}-${j}`}
                  style={{
                    textAlign: j === 0 ? 'left' : 'right',
                    fontFamily: j === 0 ? 'var(--be-font-display)' : 'monospace',
                    fontSize: j === 0 ? '0.68rem' : '0.72rem',
                    color: j === 0 && classColors ? classColors[i] : 'rgba(240,230,200,0.9)',
                    padding: '6px 8px',
                    borderBottom: '1px solid rgba(61,46,21,0.25)',
                  }}
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}