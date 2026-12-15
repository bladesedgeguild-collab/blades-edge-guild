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
  membersRegistered,
  charactersClaimed,
}: {
  yourCharCount: number
  mainLine: string
  membersRegistered: number
  charactersClaimed: number
}) {
  return (
    <div className="hall-member-stats" style={tile}>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: 16,
          textAlign: 'center',
        }}
      >
        <div>
          <p style={eyebrow}>Your characters</p>
          <p className="be-stat" style={{ margin: 0 }}>{yourCharCount}</p>
          <p className="be-stat-label" style={{ textWrap: 'pretty' }}>{mainLine}</p>
        </div>
        <div>
          <p style={eyebrow}>Guildies on the site</p>
          <p className="be-stat" style={{ margin: 0 }}>{membersRegistered}</p>
          <p className="be-stat-label" style={{ textWrap: 'pretty' }}>members registered</p>
        </div>
        <div>
          <p style={eyebrow}>Characters claimed</p>
          <p className="be-stat" style={{ margin: 0 }}>{charactersClaimed}</p>
          <p className="be-stat-label" style={{ textWrap: 'pretty' }}>on the roster</p>
        </div>
      </div>
    </div>
  )
}