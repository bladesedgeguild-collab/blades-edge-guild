'use client'

import { useState } from 'react'
import type { EventSuggestionRow, OfficerSantaRow } from '@/lib/events-data'
import { CLASS_COLORS, CharacterClass } from '@/types'

export { OfficerSecretSantaDrawPanel } from '@/components/events/OfficerSecretSantaDrawPanel'

export function OfficerSantaTable({ rows }: { rows: OfficerSantaRow[] }) {
  const [copied, setCopied] = useState(false)

  function toCsv(): string {
    const header = ['Character', 'Class', 'MainOrAlt', 'OwnerMain', 'Spec', 'GiftRanking', 'GiftWishLegacy']
    const lines = rows.map((r) => [
      r.characterName,
      r.characterClass,
      r.isMain ? 'Main' : 'Alt',
      r.ownerMainName,
      r.spec,
      r.giftRanking?.join(' > ') ?? '',
      r.giftWish,
    ].map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    return [header.join(','), ...lines].join('\n')
  }

  async function copyCsv() {
    try {
      await navigator.clipboard.writeText(toCsv())
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    } catch {
      setCopied(false)
    }
  }

  if (!rows.length) {
    return (
      <p style={{ margin: 0, fontFamily: "'Spectral', serif", color: 'var(--be-muted)' }}>No sign-ups yet.</p>
    )
  }

  return (
    <div style={{ overflowX: 'auto' }}>
      <div style={{ marginBottom: 12, display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
        <button type="button" onClick={copyCsv} style={officerBtn}>
          {copied ? 'Copied CSV' : 'Copy CSV for draw'}
        </button>
      </div>
      <table className="events-officer-table" style={{ width: '100%', borderCollapse: 'collapse', fontFamily: "'Spectral', serif", fontSize: '0.92rem' }}>
        <thead>
          <tr>
            {['Character', 'Main/Alt', 'Owner main', 'Spec', 'Gift preferences'].map((h) => (
              <th key={h} style={thStyle}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const color = CLASS_COLORS[r.characterClass as CharacterClass] ?? '#888'
            return (
              <tr key={r.id}>
                <td style={tdStyle}>
                  <span style={{ color }}>{r.characterName}</span>
                  <span style={{ color: 'var(--be-muted)', marginLeft: 6 }}>({r.characterClass})</span>
                </td>
                <td style={tdStyle}>{r.isMain ? 'Main' : 'Alt'}</td>
                <td style={tdStyle}>{r.ownerMainName}</td>
                <td style={tdStyle}>{r.spec}</td>
                <td style={tdStyle}>
                  {r.giftRanking?.length
                    ? r.giftRanking.map((c, i) => `${i + 1}. ${c}`).join(' · ')
                    : r.giftWish || '—'}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

export function OfficerSuggestionsList({ rows }: { rows: EventSuggestionRow[] }) {
  if (!rows.length) {
    return (
      <p style={{ margin: 0, fontFamily: "'Spectral', serif", color: 'var(--be-muted)' }}>No suggestions yet.</p>
    )
  }

  return (
    <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 14 }}>
      {rows.map((r) => (
        <li
          key={r.id}
          style={{
            border: '1px solid rgba(61,46,21,0.45)',
            borderRadius: 4,
            padding: '14px 16px',
            background: 'rgba(10,8,5,0.4)',
          }}
        >
          <p style={{ margin: '0 0 6px', fontFamily: 'var(--be-font-display)', color: '#f0e6c8', fontSize: '0.95rem' }}>
            {r.idea}
          </p>
          {r.details && (
            <p style={{ margin: '0 0 8px', fontFamily: "'Spectral', serif", color: 'rgba(240,230,200,0.82)', lineHeight: 1.5 }}>
              {r.details}
            </p>
          )}
          <p style={{ margin: 0, fontFamily: "'Spectral', serif", fontSize: '0.82rem', color: 'var(--be-muted)' }}>
            {r.submitterName}
            {' · '}
            {new Date(r.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
          </p>
        </li>
      ))}
    </ul>
  )
}

const thStyle: React.CSSProperties = {
  textAlign: 'left',
  padding: '10px 12px',
  borderBottom: '1px solid rgba(61,46,21,0.55)',
  fontFamily: 'var(--be-font-display)',
  fontSize: '0.72rem',
  letterSpacing: '0.06em',
  color: 'var(--be-gold)',
}

const tdStyle: React.CSSProperties = {
  padding: '10px 12px',
  borderBottom: '1px solid rgba(61,46,21,0.35)',
  color: 'rgba(240,230,200,0.9)',
  verticalAlign: 'top',
}

const officerBtn: React.CSSProperties = {
  padding: '8px 18px',
  backgroundColor: 'var(--be-gold)',
  color: '#0d0b07',
  border: 'none',
  borderRadius: 'var(--be-radius)',
  fontFamily: 'var(--be-font-display)',
  fontSize: '0.72rem',
  letterSpacing: '0.06em',
  cursor: 'pointer',
}