import type { CSSProperties } from 'react'

const tile: CSSProperties = {
  background: 'rgba(26,18,8,0.6)',
  border: '1px solid rgba(61,46,21,0.5)',
  borderRadius: 4,
  padding: '22px 22px 20px',
  display: 'flex',
  flexDirection: 'column',
  justifyContent: 'center',
}

const eyebrow: CSSProperties = {
  fontFamily: 'var(--be-font-display)',
  fontSize: '0.7rem',
  letterSpacing: '0.18em',
  textTransform: 'uppercase',
  color: 'rgba(201,150,26,0.85)',
  margin: 0,
  whiteSpace: 'nowrap',
}

const caption: CSSProperties = {
  fontFamily: "'Spectral', serif",
  fontSize: '0.85rem',
  color: 'rgba(138,122,90,0.8)',
  margin: 0,
  whiteSpace: 'nowrap',
}

export function HallMemberStats({
  yourCharCount,
  mainLine,
  guildActiveCount,
  uniqueAccountCount,
}: {
  yourCharCount: number
  mainLine: string
  guildActiveCount: number
  uniqueAccountCount: number | null
}) {
  const accountsDisplay = uniqueAccountCount != null ? String(uniqueAccountCount) : '—'
  const guildCaption = 'Total members'
  const accountsCaption = 'Total # unique'

  return (
    <div className="hall-member-stats" style={tile}>
      <div
        className="hall-member-stats-cols"
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(9rem, 1.35fr) minmax(4.5rem, 0.95fr) minmax(5.5rem, 1.1fr)',
          gridTemplateRows: 'auto auto auto',
          columnGap: 14,
          rowGap: 8,
          textAlign: 'left',
          alignItems: 'baseline',
        }}
      >
        <p style={eyebrow}>Your characters</p>
        <p style={{ ...eyebrow, paddingLeft: 4 }}>Guildies</p>
        <p style={eyebrow}>Accounts</p>

        <p className="be-stat" style={{ margin: 0 }}>{yourCharCount}</p>
        <p className="be-stat" style={{ margin: 0 }}>{guildActiveCount}</p>
        <p className="be-stat" style={{ margin: 0 }}>{accountsDisplay}</p>

        <p className="be-stat-label hall-member-caption" style={caption}>{mainLine}</p>
        <p className="be-stat-label hall-member-caption" style={caption}>{guildCaption}</p>
        <p className="be-stat-label hall-member-caption" style={caption}>{accountsCaption}</p>
      </div>
    </div>
  )
}