import type { CSSProperties } from 'react'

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
  margin: '0 0 8px',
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

  return (
    <div className="hall-member-stats" style={tile}>
      <div
        className="hall-member-stats-cols"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: 16,
          textAlign: 'left',
        }}
      >
        <div>
          <p style={eyebrow}>Your characters</p>
          <p className="be-stat" style={{ margin: 0 }}>{yourCharCount}</p>
          <p className="be-stat-label" style={{ textWrap: 'pretty' }}>{mainLine}</p>
        </div>
        <div>
          <p style={eyebrow}>Guildies</p>
          <p className="be-stat" style={{ margin: 0 }}>{guildActiveCount}</p>
          <p className="be-stat-label" style={{ textWrap: 'pretty' }}>total members</p>
        </div>
        <div>
          <p style={eyebrow}>Accounts</p>
          <p className="be-stat" style={{ margin: 0 }}>{accountsDisplay}</p>
          <p className="be-stat-label" style={{ textWrap: 'pretty' }}>Total # unique</p>
        </div>
      </div>
    </div>
  )
}