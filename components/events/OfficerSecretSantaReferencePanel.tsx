'use client'

import { useMemo, useState } from 'react'

export type OfficerSecretSantaAssignment = {
  id: string
  event_year: number
  queue_order: number
  giver_name: string
  recipient_name: string
  recipient_spec: string
  mail_subject: string
  mail_body: string
  coordination_note: string | null
  is_self: boolean
}

type FilterKey = 'all' | 'coordination' | 'self'

type Props = {
  assignments: OfficerSecretSantaAssignment[]
}

const officerBtnMuted: React.CSSProperties = {
  padding: '8px 18px',
  backgroundColor: 'transparent',
  color: 'var(--be-gold)',
  border: '1px solid rgba(201,150,26,0.45)',
  borderRadius: 'var(--be-radius)',
  fontFamily: 'var(--be-font-display)',
  fontSize: '0.78rem',
  letterSpacing: '0.06em',
  cursor: 'pointer',
}

const panelCard: React.CSSProperties = {
  border: '1px solid rgba(61,46,21,0.45)',
  borderRadius: 4,
  padding: '16px 18px',
  background: 'rgba(10,8,5,0.4)',
}

const badgeStyle: React.CSSProperties = {
  fontSize: '0.75rem',
  padding: '3px 9px',
  borderRadius: 3,
  border: '1px solid rgba(232,184,56,0.4)',
  color: '#f5c84c',
  fontFamily: 'var(--be-font-display)',
  letterSpacing: '0.04em',
}

const mailBoxStyle: React.CSSProperties = {
  margin: 0,
  padding: '12px 14px',
  borderRadius: 4,
  border: '1px solid rgba(61,46,21,0.45)',
  background: 'rgba(5,4,3,0.5)',
  fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
  fontSize: '0.95rem',
  lineHeight: 1.5,
  color: 'rgba(240,230,200,0.95)',
  whiteSpace: 'pre-wrap',
  wordBreak: 'break-word',
  userSelect: 'all',
  WebkitUserSelect: 'all',
}

function hasCoordinationNote(row: OfficerSecretSantaAssignment): boolean {
  return Boolean(row.coordination_note?.trim()) && !row.is_self
}

function matchesQuery(row: OfficerSecretSantaAssignment, query: string): boolean {
  if (!query) return true
  const haystack = [
    row.giver_name,
    row.recipient_name,
    row.recipient_spec,
    row.coordination_note ?? '',
  ]
    .join(' ')
    .toLowerCase()
  return haystack.includes(query)
}

export function OfficerSecretSantaReferencePanel({ assignments }: Props) {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<FilterKey>('all')
  const [copyFlash, setCopyFlash] = useState<string | null>(null)

  const normalizedQuery = query.trim().toLowerCase()

  const visible = useMemo(() => {
    return assignments.filter((row) => {
      if (filter === 'coordination' && !hasCoordinationNote(row)) return false
      if (filter === 'self' && !row.is_self) return false
      return matchesQuery(row, normalizedQuery)
    })
  }, [assignments, filter, normalizedQuery])

  function copyText(label: string, text: string) {
    navigator.clipboard.writeText(text).then(() => {
      setCopyFlash(label)
      setTimeout(() => setCopyFlash(null), 2000)
    })
  }

  const filterBtn = (key: FilterKey, label: string) => {
    const active = filter === key
    return (
      <button
        type="button"
        onClick={() => setFilter(key)}
        aria-pressed={active}
        style={{
          ...officerBtnMuted,
          backgroundColor: active ? 'rgba(201,150,26,0.22)' : 'transparent',
          color: active ? '#f5c84c' : 'var(--be-gold)',
          borderColor: active ? 'rgba(232,184,56,0.7)' : 'rgba(201,150,26,0.45)',
        }}
      >
        {label}
      </button>
    )
  }

  return (
    <section
      className="officer-santa-reference"
      aria-label="Officer Secret Santa Reference (2026)"
      style={{ marginBottom: 22 }}
    >
      <header
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: 10,
          marginBottom: 14,
        }}
      >
        <h3
          style={{
            margin: 0,
            fontFamily: 'var(--be-font-display)',
            fontSize: '1.15rem',
            color: '#f0e6c8',
            lineHeight: 1.3,
          }}
        >
          Officer Secret Santa Reference (2026)
        </h3>
        <span
          style={{
            ...badgeStyle,
            background: 'rgba(201,150,26,0.14)',
          }}
        >
          {assignments.length} assignment{assignments.length === 1 ? '' : 's'}
        </span>
        <span
          style={{
            ...badgeStyle,
            borderColor: 'rgba(248,113,113,0.45)',
            color: '#fca5a5',
          }}
        >
          Officers Only · Private
        </span>
      </header>

      <p
        style={{
          margin: '0 0 14px',
          fontFamily: "'Spectral', serif",
          fontSize: '1rem',
          color: 'rgba(240,230,200,0.9)',
          lineHeight: 1.5,
        }}
      >
        Final 2026 pairings and the exact in-game mail that was sent. Search a guildie name to see
        both who they are buying for and who is buying for them.
      </p>

      <label style={{ display: 'block', marginBottom: 12 }}>
        <span
          style={{
            fontFamily: 'var(--be-font-display)',
            fontSize: '0.78rem',
            letterSpacing: '0.06em',
            color: 'var(--be-gold)',
            display: 'block',
            marginBottom: 6,
          }}
        >
          Search assignments
        </span>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Giver, recipient, spec, or coordination note"
          autoComplete="off"
          style={{
            width: '100%',
            maxWidth: 560,
            padding: '10px 12px',
            borderRadius: 4,
            border: '1px solid rgba(61,46,21,0.55)',
            background: 'rgba(10,8,5,0.55)',
            color: '#f0e6c8',
            fontFamily: "'Spectral', serif",
            fontSize: '1rem',
          }}
        />
      </label>

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 8,
          marginBottom: 16,
        }}
      >
        {filterBtn('all', 'All')}
        {filterBtn('coordination', 'Needs Coordination')}
        {filterBtn('self', 'My Assignment')}
      </div>

      {visible.length === 0 ? (
        <p
          style={{
            margin: 0,
            fontFamily: "'Spectral', serif",
            fontSize: '1rem',
            color: 'var(--be-muted)',
          }}
        >
          No assignments match this search or filter.
        </p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {visible.map((row) => {
            const note = row.coordination_note?.trim() ?? ''
            const subjKey = `subj:${row.id}`
            const bodyKey = `body:${row.id}`
            return (
              <article key={row.id} style={panelCard}>
                <header
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    gap: 8,
                    marginBottom: 12,
                  }}
                >
                  <span
                    style={{
                      fontFamily: 'var(--be-font-display)',
                      fontSize: '0.85rem',
                      color: 'var(--be-gold)',
                      letterSpacing: '0.04em',
                    }}
                  >
                    #{row.queue_order}
                  </span>
                  <h4
                    style={{
                      margin: 0,
                      fontFamily: 'var(--be-font-display)',
                      fontSize: '1.02rem',
                      color: '#f0e6c8',
                      lineHeight: 1.35,
                    }}
                  >
                    {row.giver_name} → {row.recipient_name}
                    {row.recipient_spec ? ` (${row.recipient_spec})` : ''}
                  </h4>
                  {row.is_self && <span style={badgeStyle}>Your Assignment</span>}
                  {hasCoordinationNote(row) && (
                    <span
                      style={{
                        ...badgeStyle,
                        borderColor: 'rgba(245, 158, 11, 0.55)',
                        color: '#fbbf24',
                      }}
                    >
                      Coordination Needed
                    </span>
                  )}
                </header>

                {note ? (
                  <p
                    style={{
                      margin: '0 0 14px',
                      padding: '10px 14px',
                      border: '1px solid rgba(245, 158, 11, 0.5)',
                      background: 'rgba(180, 83, 9, 0.22)',
                      borderRadius: 4,
                      fontFamily: "'Spectral', serif",
                      fontSize: '0.98rem',
                      color: '#fcd34d',
                      lineHeight: 1.5,
                    }}
                  >
                    {note}
                  </p>
                ) : null}

                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    marginBottom: 6,
                  }}
                >
                  <p
                    style={{
                      margin: 0,
                      fontFamily: 'var(--be-font-display)',
                      fontSize: '0.78rem',
                      letterSpacing: '0.06em',
                      color: 'var(--be-gold)',
                    }}
                  >
                    Subject
                  </p>
                  <button
                    type="button"
                    style={officerBtnMuted}
                    onClick={() => copyText(subjKey, row.mail_subject)}
                  >
                    {copyFlash === subjKey ? 'Copied!' : 'Copy Subject'}
                  </button>
                </div>
                <pre style={mailBoxStyle}>{row.mail_subject}</pre>

                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    margin: '12px 0 6px',
                  }}
                >
                  <p
                    style={{
                      margin: 0,
                      fontFamily: 'var(--be-font-display)',
                      fontSize: '0.78rem',
                      letterSpacing: '0.06em',
                      color: 'var(--be-gold)',
                    }}
                  >
                    Mail Body
                  </p>
                  <button
                    type="button"
                    style={officerBtnMuted}
                    onClick={() => copyText(bodyKey, row.mail_body)}
                  >
                    {copyFlash === bodyKey ? 'Copied!' : 'Copy Mail Body'}
                  </button>
                </div>
                <pre style={mailBoxStyle}>{row.mail_body}</pre>
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}
