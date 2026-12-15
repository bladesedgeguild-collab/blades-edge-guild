import type { CSSProperties } from 'react'

type InviteRow = {
  id: string
  name: string
  last_name: string | null
  class: string
  level: number
  created_at: string
  claimLabel: string
}

const cardStyle: CSSProperties = {
  backgroundColor: '#1a1208',
  border: '1px solid rgba(201, 150, 26, 0.35)',
  borderRadius: 12,
  padding: '1.25rem 1.5rem',
  marginBottom: '1.5rem',
}

export function GuildInvitePanel({ rows }: { rows: InviteRow[] }) {
  if (rows.length === 0) return null

  return (
    <section style={cardStyle} aria-label="Characters that might need a guild invite">
      <h2
        style={{
          fontFamily: "'Cinzel', serif",
          color: '#c9961a',
          fontSize: '1rem',
          letterSpacing: '0.08em',
          textTransform: 'uppercase',
          margin: '0 0 12px',
        }}
      >
        These characters might need a guild invite
      </h2>
      <p style={{ fontFamily: "'Spectral', serif", color: '#8a7a5a', fontSize: '0.88rem', margin: '0 0 14px', lineHeight: 1.5 }}>
        Active characters registered on the site but not confirmed in the latest GRM roster. Read-only list — nothing is removed automatically.
      </p>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid #3d2e15' }}>
              {['Character', 'Class', 'Level', 'Claimed by', 'Created'].map((h) => (
                <th
                  key={h}
                  style={{
                    textAlign: 'left',
                    padding: '6px 10px',
                    fontFamily: "'Cinzel', serif",
                    color: '#8a7a5a',
                    fontSize: '0.72rem',
                    fontWeight: 600,
                  }}
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} style={{ borderBottom: '1px solid rgba(61, 46, 21, 0.45)' }}>
                <td style={{ padding: '8px 10px', fontFamily: "'Cinzel', serif", color: '#f0e6c8' }}>
                  {[row.name, row.last_name].filter(Boolean).join(' ')}
                </td>
                <td style={{ padding: '8px 10px', color: '#c4b490' }}>{row.class}</td>
                <td style={{ padding: '8px 10px', color: '#c4b490' }}>{row.level}</td>
                <td style={{ padding: '8px 10px', color: '#c4b490', fontFamily: "'Spectral', serif" }}>{row.claimLabel}</td>
                <td style={{ padding: '8px 10px', color: '#8a7a5a', whiteSpace: 'nowrap' }}>
                  {new Date(row.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}