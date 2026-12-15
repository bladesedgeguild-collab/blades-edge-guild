import { giftCategoryShortLabel } from '@/lib/secret-santa-gifts'
import type { MemberSantaRosterRow } from '@/lib/events-data'

function formatProfessions(row: MemberSantaRosterRow): string {
  const primary = row.professions.filter((p) => p.is_primary).slice(0, 2)
  if (!primary.length) return '—'
  return primary.map((p) => p.abbr || p.name).join(', ')
}

function GiftDisplay({ row }: { row: MemberSantaRosterRow }) {
  if (row.giftRanking?.length) {
    return (
      <span className="santa-roster-gifts">
        {row.giftRanking.map((cat, i) => (
          <span key={cat} className="santa-gift-chip" title={cat}>
            {i + 1}. {giftCategoryShortLabel(cat)}
          </span>
        ))}
      </span>
    )
  }
  if (row.giftWish?.trim()) {
    return <span className="santa-roster-legacy-wish">{row.giftWish}</span>
  }
  return <span className="santa-roster-muted">—</span>
}

export function SecretSantaMemberRoster({ rows }: { rows: MemberSantaRosterRow[] }) {
  if (!rows.length) {
    return (
      <p style={{ margin: 0, fontFamily: "'Spectral', serif", color: 'var(--be-muted)' }}>
        Be the first guildie on the list — sign up on the left.
      </p>
    )
  }

  return (
    <div className="santa-member-roster-wrap">
      <table className="santa-member-roster">
        <thead>
          <tr>
            {['Character', 'Level', 'Professions', 'Spec', 'Gift preferences'].map((h) => (
              <th key={h} scope="col">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.signupId}>
              <td>
                <span style={{ color: row.classColor }}>{row.name}</span>
                <span className="santa-roster-muted"> · {row.class}</span>
              </td>
              <td>{row.level}</td>
              <td>{formatProfessions(row)}</td>
              <td>{row.spec || '—'}</td>
              <td>
                <GiftDisplay row={row} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}