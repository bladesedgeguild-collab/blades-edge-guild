import type { CSSProperties } from 'react'
import { ClassCountGrid } from '@/components/roster/ClassCountGrid'
import { LevelBandGrid } from '@/components/roster/LevelBandGrid'
import { formatClassLabel, type GuildRosterSnapshot } from '@/lib/guild-roster-snapshot'
import { computeRosterBreakdown } from '@/lib/roster-stats'
import { ROSTER_BASELINE_NOV_11 } from '@/lib/roster-baseline'

const CLASS_COLORS: Record<string, string> = {
  MAGE: '#3fc7eb', PALADIN: '#f48cba', WARRIOR: '#c69b3a', PRIEST: '#ffffff',
  DRUID: '#ff7c0a', HUNTER: '#aad372', ROGUE: '#fff468', WARLOCK: '#8788ee',
  SHAMAN: '#0070dd',
}

const shell: CSSProperties = {
  background: 'rgba(26,18,8,0.55)',
  border: '1px solid rgba(61,46,21,0.45)',
  borderRadius: 4,
  padding: '18px 22px',
  marginBottom: 0,
}

const sectionLabel: CSSProperties = {
  fontFamily: 'var(--be-font-display)',
  fontSize: '0.58rem',
  letterSpacing: '0.12em',
  textTransform: 'uppercase',
  color: 'rgba(201,150,26,0.7)',
  margin: '0 0 4px',
}

const bodyText: CSSProperties = {
  fontFamily: "'Spectral', serif",
  fontSize: '0.82rem',
  color: 'rgba(240,230,200,0.85)',
  margin: 0,
  lineHeight: 1.45,
  textWrap: 'pretty',
}

function spread40Columns(items: { className: string; count: number }[]) {
  const columns: typeof items[] = [[], [], []]
  items.forEach((item, i) => columns[i % 3].push(item))
  return columns
}

export function GuildiesRosterStatistics({
  snapshot,
  rosterLevels,
}: {
  snapshot: GuildRosterSnapshot
  rosterLevels: { level: number; class: string; race?: string | null }[]
}) {
  const breakdown = computeRosterBreakdown(rosterLevels)
  const classGrid = breakdown.classes.slice(0, 9).map((c) => ({
    key: c.className,
    label: c.className,
    count: c.count,
    color: CLASS_COLORS[c.className] ?? '#c9961a',
  }))

  const spread40Cols = spread40Columns(snapshot.classSpread40)

  return (
    <section
      className="guildies-roster-statistics page-container"
      style={shell}
      id="guild-roster-statistics"
    >
      <p
        className="guildies-stats-heading"
        style={{ ...sectionLabel, color: 'var(--be-gold)', fontSize: '0.775rem', marginBottom: 10 }}
      >
        Guild roster statistics
      </p>

      <div className="guildies-stats-layout">
        <div className="guildies-stats-left">
          <ClassCountGrid
            items={classGrid}
            nameFontSize="0.62rem"
            countFontSize="1.1rem"
            className="guildies-by-class-grid"
          />
          {snapshot.rarestClassNote && (
            <p style={{ ...bodyText, fontStyle: 'italic', color: 'var(--be-portal)', fontSize: '0.78rem', marginBottom: 8, marginTop: 6 }}>
              {snapshot.rarestClassNote}
            </p>
          )}

          <div className="guildies-level-inline" style={{ marginTop: 8, marginBottom: 8 }}>
            <p style={{ ...sectionLabel, margin: 0, flexShrink: 0, alignSelf: 'center' }}>By level</p>
            <LevelBandGrid bands={breakdown.levels} className="level-band-grid" />
          </div>

          <p style={{ ...sectionLabel, marginTop: 4 }}>Level 40+ class spread</p>
          <div className="guildies-spread40-grid">
            {spread40Cols.map((col, ci) => (
              <div key={ci} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                {col.map((c) => (
                  <div key={c.className} className="spread40-cell" style={{ color: CLASS_COLORS[c.className] ?? '#c9961a' }}>
                    <span>{c.className}</span>
                    <span className="spread40-count">{c.count}</span>
                  </div>
                ))}
              </div>
            ))}
          </div>
          {snapshot.wantedNote40 && (
            <p style={{ ...bodyText, marginTop: 4, fontStyle: 'italic', color: 'var(--be-portal)', fontSize: '0.78rem' }}>
              {snapshot.wantedNote40}
            </p>
          )}

          <p style={{ ...sectionLabel, marginTop: 8 }}>Top races</p>
          <p style={{ ...bodyText, fontFamily: 'monospace', fontSize: '0.76rem' }}>{snapshot.raceSummaryLine}</p>
        </div>

        <div className="guildies-stats-right">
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
          <div style={{ marginTop: 'auto', paddingTop: 10 }}>
            <p style={sectionLabel}>Ranks</p>
            <p style={{ ...bodyText, fontSize: '0.78rem', color: 'rgba(200,190,160,0.9)' }}>
              {snapshot.rankCounts.map((r) => `${r.rankName} ${r.count}`).join(' · ')}
            </p>
          </div>
        </div>
      </div>
    </section>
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
      <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 0 }}>
        <thead>
          <tr>
            {headers.map((h) => (
              <th
                key={h}
                scope="col"
                style={{
                  textAlign: h === 'Count' || h === 'Avg level' || h.includes('→') ? 'right' : 'left',
                  fontFamily: 'var(--be-font-display)',
                  fontSize: '0.52rem',
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  color: 'rgba(138,122,90,0.85)',
                  padding: '3px 6px',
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
                    fontSize: j === 0 ? '0.62rem' : '0.66rem',
                    color: j === 0 && classColors ? classColors[i] : 'rgba(240,230,200,0.9)',
                    padding: '4px 6px',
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