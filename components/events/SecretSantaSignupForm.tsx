'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { CLASS_COLORS, CharacterClass } from '@/types'
import { fullName } from '@/lib/names'
import type { ActiveCharacterRow } from '@/lib/secret-santa'

export type MySantaSignup = {
  id: string
  character_id: string
  spec: string
  gift_wish: string
}

type Props = {
  characters: ActiveCharacterRow[]
  existing: MySantaSignup[]
  signupOpen: boolean
  isLoggedIn: boolean
}

export function SecretSantaSignupForm({ characters, existing, signupOpen, isLoggedIn }: Props) {
  const router = useRouter()
  const [selected, setSelected] = useState<Set<string>>(() => new Set())
  const [spec, setSpec] = useState('')
  const [giftWish, setGiftWish] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editSpec, setEditSpec] = useState('')
  const [editGift, setEditGift] = useState('')

  const signedCharIds = useMemo(() => new Set(existing.map((e) => e.character_id)), [existing])
  const available = characters.filter((c) => !signedCharIds.has(c.id))

  function toggleChar(id: string) {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  async function submitNew(e: React.FormEvent) {
    e.preventDefault()
    if (!signupOpen) return
    const ids = [...selected]
    if (!ids.length) {
      setError('Pick at least one of your characters.')
      return
    }
    const s = spec.trim()
    const g = giftWish.trim()
    if (s.length < 2 || g.length < 2) {
      setError('Please answer both questions with a short phrase.')
      return
    }
    setBusy(true)
    setError(null)
    try {
      for (const characterId of ids) {
        const res = await fetch('/api/events/secret-santa', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ characterId, spec: s, giftWish: g }),
        })
        const json = await res.json().catch(() => ({})) as { error?: string }
        if (!res.ok) {
          setError(json.error ?? 'Sign-up failed. Try again.')
          return
        }
      }
      setSelected(new Set())
      setSpec('')
      setGiftWish('')
      router.refresh()
    } finally {
      setBusy(false)
    }
  }

  async function saveEdit(signupId: string) {
    if (!signupOpen) return
    setBusy(true)
    setError(null)
    try {
      const res = await fetch('/api/events/secret-santa', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          signupId,
          spec: editSpec.trim(),
          giftWish: editGift.trim(),
        }),
      })
      const json = await res.json().catch(() => ({})) as { error?: string }
      if (!res.ok) {
        setError(json.error ?? 'Could not save changes.')
        return
      }
      setEditingId(null)
      router.refresh()
    } finally {
      setBusy(false)
    }
  }

  async function withdraw(signupId: string) {
    if (!signupOpen) return
    if (!window.confirm('Withdraw this character from Secret Santa?')) return
    setBusy(true)
    setError(null)
    try {
      const res = await fetch(`/api/events/secret-santa?signupId=${encodeURIComponent(signupId)}`, {
        method: 'DELETE',
      })
      const json = await res.json().catch(() => ({})) as { error?: string }
      if (!res.ok) {
        setError(json.error ?? 'Could not withdraw.')
        return
      }
      router.refresh()
    } finally {
      setBusy(false)
    }
  }

  if (!isLoggedIn) {
    return (
      <div className="events-panel" style={{ padding: '24px 28px' }}>
        <p style={{ margin: 0, fontFamily: "'Spectral', serif", fontSize: '1.05rem', lineHeight: 1.55, color: 'rgba(240,230,200,0.88)', textWrap: 'pretty' }}>
          <a href="/login" style={{ color: 'var(--be-gold)' }}>Log in with Discord</a>
          {' '}
          and claim your characters to sign up for Secret Santa.
        </p>
      </div>
    )
  }

  const charById = new Map(characters.map((c) => [c.id, c]))

  return (
    <div className="events-panel" style={{ padding: '24px 28px', display: 'flex', flexDirection: 'column', gap: 28 }}>
      {existing.length > 0 && (
        <section>
          <h3 style={{ fontFamily: 'var(--be-font-display)', fontSize: '0.85rem', letterSpacing: '0.1em', color: 'var(--be-gold)', margin: '0 0 14px', textTransform: 'uppercase' }}>
            Your sign-ups
          </h3>
          <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 12 }}>
            {existing.map((row) => {
              const c = charById.get(row.character_id)
              const name = c ? fullName(c.name, c.last_name) : 'Character'
              const color = CLASS_COLORS[(c?.class ?? '') as CharacterClass] ?? '#888'
              const editing = editingId === row.id
              return (
                <li
                  key={row.id}
                  style={{
                    border: '1px solid rgba(61,46,21,0.45)',
                    borderRadius: 4,
                    padding: '14px 16px',
                    background: 'rgba(10,8,5,0.45)',
                  }}
                >
                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginBottom: editing ? 12 : 8 }}>
                    <span style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: color }} />
                    <span style={{ fontFamily: 'var(--be-font-display)', color: '#f0e6c8', fontSize: '0.95rem' }}>{name}</span>
                    {c?.is_main && (
                      <span style={{ fontSize: '0.65rem', letterSpacing: '0.08em', color: 'var(--be-gold)', fontFamily: 'var(--be-font-display)' }}>MAIN</span>
                    )}
                  </div>
                  {editing ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      <input value={editSpec} onChange={(e) => setEditSpec(e.target.value)} style={inputStyle} />
                      <input value={editGift} onChange={(e) => setEditGift(e.target.value)} style={inputStyle} />
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        <button type="button" onClick={() => saveEdit(row.id)} disabled={busy} style={goldBtn}>Save</button>
                        <button type="button" onClick={() => setEditingId(null)} style={ghostBtn}>Cancel</button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <p style={{ margin: '0 0 4px', fontFamily: "'Spectral', serif", fontSize: '0.92rem', color: 'var(--be-muted)' }}>
                        Spec and gift wish are visible to officers only.
                      </p>
                      {signupOpen && (
                        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 10 }}>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(row.id)
                              setEditSpec(row.spec)
                              setEditGift(row.gift_wish)
                            }}
                            style={outlineBtn}
                          >
                            Edit answers
                          </button>
                          <button type="button" onClick={() => withdraw(row.id)} disabled={busy} style={ghostBtn}>
                            Withdraw
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </li>
              )
            })}
          </ul>
        </section>
      )}

      {signupOpen && available.length > 0 && (
        <form onSubmit={submitNew} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <h3 style={{ fontFamily: 'var(--be-font-display)', fontSize: '0.85rem', letterSpacing: '0.1em', color: 'var(--be-gold)', margin: 0, textTransform: 'uppercase' }}>
            Sign up characters
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {available.map((c) => {
              const color = CLASS_COLORS[c.class as CharacterClass] ?? '#888'
              const checked = selected.has(c.id)
              return (
                <label
                  key={c.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '10px 12px',
                    border: `1px solid ${checked ? 'var(--be-gold)' : 'rgba(61,46,21,0.45)'}`,
                    borderRadius: 4,
                    cursor: 'pointer',
                    background: checked ? 'rgba(201,150,26,0.08)' : 'transparent',
                  }}
                >
                  <input type="checkbox" checked={checked} onChange={() => toggleChar(c.id)} />
                  <span style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: color }} />
                  <span style={{ fontFamily: 'var(--be-font-display)', color: '#f0e6c8' }}>{fullName(c.name, c.last_name)}</span>
                  {c.is_main && (
                    <span style={{ fontSize: '0.65rem', color: 'var(--be-gold)', fontFamily: 'var(--be-font-display)' }}>MAIN</span>
                  )}
                </label>
              )
            })}
          </div>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <span style={labelStyle}>What spec are you?</span>
            <input value={spec} onChange={(e) => setSpec(e.target.value)} maxLength={80} style={inputStyle} placeholder="e.g. Holy priest" />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <span style={labelStyle}>What kind of gift would make your day?</span>
            <input value={giftWish} onChange={(e) => setGiftWish(e.target.value)} maxLength={200} style={inputStyle} placeholder="e.g. Fun consumables, cute pets, crafting mats" />
          </label>
          {error && <p style={{ margin: 0, color: '#f48cba', fontFamily: "'Spectral', serif" }}>{error}</p>}
          <button type="submit" disabled={busy} style={{ ...goldBtn, alignSelf: 'flex-start' }}>
            {busy ? 'Signing up…' : 'Join Secret Santa'}
          </button>
        </form>
      )}

      {!signupOpen && (
        <p style={{ margin: 0, fontFamily: "'Spectral', serif", color: 'var(--be-muted)', fontSize: '0.95rem', lineHeight: 1.5 }}>
          Sign-ups are closed. See you at the gift exchange in Ironforge.
        </p>
      )}

      {signupOpen && available.length === 0 && existing.length === 0 && characters.length === 0 && (
        <p style={{ margin: 0, fontFamily: "'Spectral', serif", color: 'var(--be-muted)' }}>
          Claim an active guild character on My Roster before you can sign up.
        </p>
      )}
    </div>
  )
}

const labelStyle: React.CSSProperties = {
  fontFamily: 'var(--be-font-display)',
  fontSize: '0.72rem',
  letterSpacing: '0.06em',
  color: 'var(--be-gold)',
}

const inputStyle: React.CSSProperties = {
  padding: '10px 12px',
  background: 'rgba(10,8,5,0.8)',
  border: '1px solid rgba(61,46,21,0.6)',
  borderRadius: 4,
  color: '#f0e6c8',
  fontFamily: "'Spectral', serif",
  fontSize: '1rem',
  width: '100%',
}

const goldBtn: React.CSSProperties = {
  padding: '9px 22px',
  backgroundColor: 'var(--be-gold)',
  color: '#0d0b07',
  border: 'none',
  borderRadius: 'var(--be-radius)',
  fontFamily: 'var(--be-font-display)',
  fontSize: '0.72rem',
  letterSpacing: '0.08em',
  cursor: 'pointer',
}

const outlineBtn: React.CSSProperties = {
  ...goldBtn,
  background: 'transparent',
  border: '1px solid var(--be-gold)',
  color: 'var(--be-gold)',
}

const ghostBtn: React.CSSProperties = {
  padding: '9px 14px',
  background: 'transparent',
  border: 'none',
  color: 'var(--be-muted)',
  fontFamily: 'var(--be-font-display)',
  fontSize: '0.72rem',
  cursor: 'pointer',
}