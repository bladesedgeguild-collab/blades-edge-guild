'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

type Props = {
  hasEvents: boolean
  isLoggedIn: boolean
}

export function EventSuggestionBox({ hasEvents, isLoggedIn }: Props) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [idea, setIdea] = useState('')
  const [details, setDetails] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)

  const prompt = hasEvents
    ? 'Have an idea for another event? Suggest it to the officers.'
    : 'Have an idea? Suggest it to the officers.'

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

  return (
    <div
      className="events-suggestion-card"
      style={{
        border: '1px solid rgba(61,46,21,0.55)',
        borderRadius: 4,
        background: 'rgba(26,18,8,0.75)',
        padding: '24px 28px',
      }}
    >
      <p
        style={{
          margin: '0 0 14px',
          fontFamily: "'Spectral', serif",
          fontSize: '1.05rem',
          color: 'rgba(240,230,200,0.9)',
          lineHeight: 1.55,
          textWrap: 'pretty',
        }}
      >
        {prompt}
      </p>

      {done && (
        <p style={{ margin: '0 0 12px', fontFamily: "'Spectral', serif", fontSize: '0.95rem', color: 'var(--be-portal)' }}>
          Thanks — the officers received your suggestion.
        </p>
      )}

      {!isLoggedIn ? (
        <p style={{ margin: 0, fontFamily: "'Spectral', serif", fontSize: '0.92rem', color: 'var(--be-muted)', lineHeight: 1.5 }}>
          <a href="/login" style={{ color: 'var(--be-gold)' }}>Log in with Discord</a>
          {' '}
          to suggest an event after you have claimed your characters.
        </p>
      ) : !open ? (
        <button
          type="button"
          onClick={() => { setOpen(true); setDone(false) }}
          style={{
            padding: '9px 22px',
            backgroundColor: 'transparent',
            border: '1px solid var(--be-gold)',
            color: 'var(--be-gold)',
            borderRadius: 'var(--be-radius)',
            fontFamily: 'var(--be-font-display)',
            fontSize: '0.72rem',
            letterSpacing: '0.08em',
            cursor: 'pointer',
          }}
        >
          Share an idea
        </button>
      ) : (
        <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 14, maxWidth: 520 }}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <span style={{ fontFamily: 'var(--be-font-display)', fontSize: '0.72rem', letterSpacing: '0.06em', color: 'var(--be-gold)' }}>
              Event idea
            </span>
            <input
              value={idea}
              onChange={(ev) => setIdea(ev.target.value)}
              maxLength={120}
              required
              placeholder="e.g. Winter Veil hide-and-seek in Stormwind"
              style={{
                padding: '10px 12px',
                background: 'rgba(10,8,5,0.8)',
                border: '1px solid rgba(61,46,21,0.6)',
                borderRadius: 4,
                color: '#f0e6c8',
                fontFamily: "'Spectral', serif",
                fontSize: '1rem',
              }}
            />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <span style={{ fontFamily: 'var(--be-font-display)', fontSize: '0.72rem', letterSpacing: '0.06em', color: 'rgba(201,150,26,0.75)' }}>
              Details (optional)
            </span>
            <textarea
              value={details}
              onChange={(ev) => setDetails(ev.target.value)}
              maxLength={500}
              rows={3}
              placeholder="Anything else officers should know"
              style={{
                padding: '10px 12px',
                background: 'rgba(10,8,5,0.8)',
                border: '1px solid rgba(61,46,21,0.6)',
                borderRadius: 4,
                color: '#f0e6c8',
                fontFamily: "'Spectral', serif",
                fontSize: '1rem',
                resize: 'vertical',
              }}
            />
          </label>
          {error && (
            <p style={{ margin: 0, color: '#f48cba', fontFamily: "'Spectral', serif", fontSize: '0.9rem' }}>{error}</p>
          )}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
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
                letterSpacing: '0.08em',
                cursor: busy ? 'wait' : 'pointer',
                opacity: busy ? 0.7 : 1,
              }}
            >
              {busy ? 'Sending…' : 'Send to officers'}
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              style={{
                padding: '9px 16px',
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
  )
}