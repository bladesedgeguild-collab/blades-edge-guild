'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import type { CSSProperties } from 'react'
import { EventSuggestionCalendarSide } from '@/components/events/EventCalendarSide'

const eyebrow: CSSProperties = {
  fontFamily: 'var(--be-font-display)',
  fontSize: '0.7rem',
  letterSpacing: '0.18em',
  textTransform: 'uppercase',
  margin: '0 0 12px',
}

const shell: CSSProperties = {
  background: 'rgba(26,18,8,0.6)',
  border: '1px solid rgba(61,46,21,0.5)',
  borderRadius: 4,
  minHeight: 320,
  position: 'relative',
  overflow: 'hidden',
  width: '100%',
  display: 'grid',
  gridTemplateColumns: 'minmax(0, 1fr) minmax(280px, 42%)',
  alignItems: 'stretch',
}

type Props = {
  hasEvents: boolean
  isLoggedIn: boolean
}

export function EventSuggestionCard({ hasEvents, isLoggedIn }: Props) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [idea, setIdea] = useState('')
  const [details, setDetails] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)

  const headline = hasEvents ? 'Have an idea for another event?' : 'Have an idea for an event?'
  const subhead = hasEvents ? 'Suggest it to the officers' : 'Suggest it to the officers'

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!isLoggedIn) return
    const trimmed = idea.trim()
    if (trimmed.length < 3) {
      setError('Please describe your event idea in a few words.')
      return
    }
    setBusy(true)
    setError(null)
    try {
      const res = await fetch('/api/events/suggestions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idea: trimmed, details: details.trim() || null }),
      })
      const json = await res.json().catch(() => ({})) as { error?: string }
      if (!res.ok) {
        setError(json.error ?? 'Could not send your suggestion. Try again in a moment.')
        return
      }
      setDone(true)
      setOpen(false)
      setIdea('')
      setDetails('')
      router.refresh()
    } finally {
      setBusy(false)
    }
  }

  function openSuggest() {
    if (!isLoggedIn) {
      router.push('/login')
      return
    }
    setOpen(true)
    setDone(false)
  }

  return (
    <div className="events-featured-card" style={shell}>
      <div className="events-featured-art" style={{ position: 'relative', minHeight: 320 }}>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: 'linear-gradient(135deg, rgba(12,10,6,0.94) 0%, rgba(26,18,8,0.88) 55%, rgba(40,28,12,0.75) 100%)',
          }}
        />
        <div
          className="campaign-banner-content events-featured-copy"
          style={{ position: 'absolute', bottom: 0, left: 0, right: 0, padding: 24, zIndex: 2 }}
        >
        <p style={{ ...eyebrow, color: 'var(--be-gold)' }}>{headline}</p>
        <h2
          style={{
            fontFamily: 'var(--be-font-display)',
            fontSize: '1.35rem',
            color: '#f0e6c8',
            margin: '0 0 10px',
            lineHeight: 1.25,
            textWrap: 'balance',
          }}
        >
          {subhead}
        </h2>

        {done && (
          <p style={{ margin: '0 0 12px', fontFamily: "'Spectral', serif", fontSize: '0.9rem', color: 'var(--be-portal)' }}>
            Thanks — the officers received your suggestion.
          </p>
        )}

        {!open ? (
          <>
            <button
              type="button"
              onClick={openSuggest}
              style={{
                padding: '9px 22px',
                backgroundColor: 'var(--be-gold)',
                color: '#0d0b07',
                border: 'none',
                borderRadius: 'var(--be-radius)',
                fontFamily: 'var(--be-font-display)',
                fontSize: '0.72rem',
                letterSpacing: '0.08em',
                cursor: 'pointer',
              }}
            >
              Share an idea
            </button>
            {!isLoggedIn && (
              <p style={{ margin: '10px 0 0', fontFamily: "'Spectral', serif", fontSize: '0.85rem', color: 'rgba(138,122,90,0.85)', lineHeight: 1.5 }}>
                Sign in to send your suggestion to the officers.
              </p>
            )}
          </>
        ) : (
          <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 10, maxWidth: 420 }}>
            <input
              value={idea}
              onChange={(ev) => setIdea(ev.target.value)}
              maxLength={120}
              required
              placeholder="Your event idea"
              style={{
                padding: '8px 10px',
                background: 'rgba(10,8,5,0.8)',
                border: '1px solid rgba(61,46,21,0.6)',
                borderRadius: 4,
                color: '#f0e6c8',
                fontFamily: "'Spectral', serif",
                fontSize: '0.95rem',
              }}
            />
            <textarea
              value={details}
              onChange={(ev) => setDetails(ev.target.value)}
              maxLength={500}
              rows={2}
              placeholder="Details (optional)"
              style={{
                padding: '8px 10px',
                background: 'rgba(10,8,5,0.8)',
                border: '1px solid rgba(61,46,21,0.6)',
                borderRadius: 4,
                color: '#f0e6c8',
                fontFamily: "'Spectral', serif",
                fontSize: '0.95rem',
                resize: 'vertical',
              }}
            />
            {error && (
              <p style={{ margin: 0, color: '#f48cba', fontFamily: "'Spectral', serif", fontSize: '0.85rem' }}>{error}</p>
            )}
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="submit"
                disabled={busy}
                style={{
                  padding: '9px 22px',
                  backgroundColor: 'var(--be-gold)',
                  color: '#0d0b07',
                  border: 'none',
                  borderRadius: 'var(--be-radius)',
                  fontFamily: 'var(--be-font-display)',
                  fontSize: '0.72rem',
                  cursor: busy ? 'wait' : 'pointer',
                }}
              >
                {busy ? 'Sending…' : 'Send to officers'}
              </button>
              <button type="button" onClick={() => setOpen(false)} style={{
                padding: '9px 14px',
                background: 'transparent',
                border: 'none',
                color: 'var(--be-muted)',
                fontFamily: 'var(--be-font-display)',
                fontSize: '0.72rem',
                cursor: 'pointer',
              }}
              >
                Cancel
              </button>
            </div>
          </form>
        )}
        </div>
      </div>
      <EventSuggestionCalendarSide />
    </div>
  )
}