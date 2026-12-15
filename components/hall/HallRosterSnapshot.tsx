import type { CSSProperties } from 'react'
import { GUILD } from '@/lib/guild-config'
import { formatClassLabel, type GuildRosterSnapshot } from '@/lib/guild-roster-snapshot'
import type { ClassStat } from '@/lib/roster-stats'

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
  fontSize: '0.88rem',
  color: 'rgba(240,230,200,0.85)',
  margin: 0,
  lineHeight: 1.5,
  textWrap: 'pretty',
}

const monoSm: CSSProperties = {
  fontFamily: 'monospace',
  fontSize: '0.72rem',
  color: 'rgba(240,230,200,0.88)',
  lineHeight: 1.45,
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

export function HallRosterSnapshot({ snapshot }: { snapshot: GuildRosterSnapshot }) {
  const bandsAsc = [...snapshot.levelBands].reverse()
  const maxBand = Math.max(1, ...bandsAsc.map((b) => b.count))

  return (
    <div className="hall-roster-snapshot" style={tile}>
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
      <p style={{ ...bodyText, color: 'rgba(138,122,90,0.88)', marginBottom: 14 }}>
        The guild is focused on leveling and running dungeons together.
      </p>

      <p style={{ ...bodyText, fontFamily: 'var(--be-font-display)', fontSize: '1rem', color: '#f0e6c8', marginBottom: 4 }}>
        <span style={{ color: 'var(--be-gold)' }}>{GUILD.name}</span>
        {' is '}
        <strong>{snapshot.activeCount}</strong>
        {' strong'}
        {snapshot.hasOnlineTelemetry && (
          <>
            {' · '}
            <span style={{ color: 'var(--be-portal)' }}>{snapshot.onlineLastWeek}</span>
            {' online in the last week'}
            <span className="hall-roster-extra">
              {' · '}
              {snapshot.onlineLastThreeWeeks} active in the last 3 weeks
            </span>
          </>
        )}
      </p>
      <p style={{ ...monoSm, marginBottom: 4 }}>
        Since Nov 11: <span style={{ color: 'var(--be-gold)' }}>{snapshot.activeCountGrowth}</span>
      </p>
      <p style={{ ...bodyText, marginBottom: 14 }}>
        Average level is <strong style={{ color: 'var(--be-gold)' }}>{snapshot.averageLevel.toFixed(1)}</strong>
        {', median '}
        <strong style={{ color: 'var(--be-gold)' }}>{snapshot.medianLevel.toFixed(1)}</strong>
        {'.'}
      </p>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px 24px', marginBottom: 14 }}>
        <div>
          <p style={sectionLabel}>At the cap</p>
          <p style={bodyText}>
            {snapshot.level60Count === 1 ? '1 at level 60' : `${snapshot.level60Count} at level 60`}
          </p>
        </div>
        <div>
          <p style={sectionLabel}>Closing in</p>
          <p style={bodyText}>
            {snapshot.closingInCount === 1
              ? '1 at levels 55–59'
              : `${snapshot.closingInCount} at levels 55–59`}
          </p>
        </div>
      </div>

      <div style={{ marginBottom: 14 }}>
        <p style={sectionLabel}>Level milestones · Nov 11 → now</p>
        <StatsTable
          headers={['', 'Now', 'Nov 11 → now']}
          rows={snapshot.levelSteps.map((row) => [row.label, row.display, row.growth])}
        />
      </div>

      <div style={{ marginBottom: 14 }}>
        <p style={sectionLabel}>Levels</p>
        <p style={{ ...monoSm, marginBottom: 10 }}>{snapshot.levelBracketLine}</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {bandsAsc.map((band) => {
            const pct = Math.round((band.count / maxBand) * 100)
            return (
              <div key={band.label} style={{ flex: '1 1 72px', minWidth: 64, maxWidth: 96 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}>
                  <span style={{ fontFamily: 'var(--be-font-display)', fontSize: '0.55rem', color: 'rgba(138,122,90,0.85)' }}>
                    Lv {band.label}
                  </span>
                  <span style={{ fontFamily: 'monospace', fontSize: '0.62rem', color: '#f0e6c8' }}>{band.count}</span>
                </div>
                <div style={{ height: 4, background: 'rgba(61,46,21,0.55)', borderRadius: 2 }}>
                  <div style={{ height: '100%', width: `${pct}%`, background: 'var(--be-gold)', borderRadius: 2 }} />
                </div>
              </div>
            )
          })}
        </div>
      </div>

      <div style={{ marginBottom: 12 }}>
        <p style={sectionLabel}>Classes</p>
        <p style={{ ...monoSm, marginBottom: 8 }}>{snapshot.classSummaryLine}</p>
        {snapshot.rarestClassNote && (
          <p style={{ ...bodyText, fontStyle: 'italic', color: 'var(--be-portal)', fontSize: '0.84rem' }}>
            {snapshot.rarestClassNote}
          </p>
        )}
      </div>

      <details className="hall-roster-details" style={{ marginBottom: 14 }}>
        <summary
          style={{
            fontFamily: 'var(--be-font-display)',
            fontSize: '0.68rem',
            letterSpacing: '0.1em',
            textTransform: 'uppercase',
            color: 'var(--be-gold)',
            cursor: 'pointer',
            marginBottom: 8,
          }}
        >
          Full roster stats
        </summary>
        <StatsTable
          headers={['Class', 'Count', 'Avg Lv', 'Nov 11 → now']}
          rows={snapshot.classTable.map((row) => [
            formatClassLabel(row.className),
            String(row.count),
            row.avgLevel.toFixed(1),
            row.countGrowth,
          ])}
          classColors={snapshot.classTable.map((row) => CLASS_COLORS[row.className] ?? '#c9961a')}
        />
      </details>

      <div style={{ marginBottom: 12 }}>
        <p style={sectionLabel}>Races</p>
        <p style={monoSm}>{snapshot.raceSummaryLine}</p>
      </div>

      <div style={{ marginBottom: 12 }}>
        <p style={sectionLabel}>Class spread (Lv 40+)</p>
        <ClassChips items={snapshot.classSpread40} />
        {snapshot.wantedNote40 && (
          <p style={{ ...bodyText, marginTop: 8, fontStyle: 'italic', color: 'var(--be-portal)', fontSize: '0.82rem' }}>
            {snapshot.wantedNote40}
          </p>
        )}
      </div>

      <div>
        <p style={sectionLabel}>Ranks</p>
        <RankCountsLine ranks={snapshot.rankCounts} />
      </div>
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
    <div style={{ overflowX: 'auto', marginTop: 4 }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 280 }}>
        <thead>
          <tr>
            {headers.map((h) => (
              <th
                key={h}
                scope="col"
                style={{
                  textAlign: h === 'Now' || h === 'Count' || h === 'Avg Lv' ? 'right' : 'left',
                  fontFamily: 'var(--be-font-display)',
                  fontSize: '0.55rem',
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  color: 'rgba(138,122,90,0.85)',
                  padding: '4px 6px',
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
                    fontSize: j === 0 ? '0.65rem' : '0.68rem',
                    color: j === 0 && classColors ? classColors[i] : 'rgba(240,230,200,0.9)',
                    padding: '5px 6px',
                    borderBottom: '1px solid rgba(61,46,21,0.25)',
                    whiteSpace: j === headers.length - 1 ? 'nowrap' : 'normal',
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

function RankCountsLine({ ranks }: { ranks: { rankName: string; count: number }[] }) {
  return (
    <p style={{ ...bodyText, fontSize: '0.82rem', color: 'rgba(200,190,160,0.9)' }}>
      {ranks.map((r) => `${r.rankName} ${r.count}`).join(' · ')}
    </p>
  )
}