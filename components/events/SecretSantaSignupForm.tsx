'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { GiftRankingInput } from '@/components/events/GiftRankingInput'
import { CLASS_COLORS, CharacterClass } from '@/types'
import { fullName } from '@/lib/names'
import {
  SECRET_SANTA_GIFT_CATEGORIES,
  type SecretSantaGiftCategory,
} from '@/lib/secret-santa-gifts'
import type { ActiveCharacterRow } from '@/lib/secret-santa'

export type MySantaSignup = {
  id: string
  character_id: string
  spec: string
  gift_wish: string
  gift_ranking: string[] | null
}

type Props = {
  characters: ActiveCharacterRow[]
  existing: MySantaSignup[]
  signupOpen: boolean
  isLoggedIn: boolean
}

const defaultRanking = [...SECRET_SANTA_GIFT_CATEGORIES]

function rankingFromSignup(row: MySantaSignup): SecretSantaGiftCategory[] {
  if (row.gift_ranking?.length === SECRET_SANTA_GIFT_CATEGORIES.length) {
    return row.gift_ranking as SecretSantaGiftCategory[]
  }
  return defaultRanking
}

export function SecretSantaSignupForm({ characters, existing, signupOpen, isLoggedIn }: Props) {
  const router = useRouter()
  const [selected, setSelected] = useState<Set<string>>(() => new Set())
  const [spec, setSpec] = useState('')
  const [giftRanking, setGiftRanking] = useState<SecretSantaGiftCategory[]>(defaultRanking)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editSpec, setEditSpec] = useState('')
  const [editRanking, setEditRanking] = useState<SecretSantaGiftCategory[]>(defaultRanking)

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
    if (s.length < 2) {
      setError('Tell us your spec with a short phrase.')
      return
    }
    setBusy(true)
    setError(null)
    try {
      for (const characterId of ids) {
        const res = await fetch('/api/events/secret-santa', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ characterId, spec: s, giftRanking }),
        })
        const json = await res.json().catch(() => ({})) as { error?: string }
        if (!res.ok) {
          setError(json.error ?? 'Sign-up failed. Try again.')
          return
        }
      }
      setSelected(new Set())
      setSpec('')
      setGiftRanking(defaultRanking)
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
          giftRanking: editRanking,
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
      <p className="santa-signup-login">
        <a href="/login" style={{ color: 'var(--be-gold)' }}>Log in with Discord</a>
        {' '}
        and claim your characters to sign up for Secret Santa.
      </p>
    )
  }

  const charById = new Map(characters.map((c) => [c.id, c]))

  return (
    <div className="santa-signup-col">
      {existing.length > 0 && (
        <section className="santa-signup-section">
          <ul className="santa-signup-list">
            {existing.map((row) => {
              const c = charById.get(row.character_id)
              const name = c ? fullName(c.name, c.last_name) : 'Character'
              const color = CLASS_COLORS[(c?.class ?? '') as CharacterClass] ?? '#888'
              const editing = editingId === row.id
              return (
                <li key={row.id} className="santa-signup-item">
                  <div className="santa-signup-item-head">
                    <span className="santa-class-dot" style={{ backgroundColor: color }} />
                    <span className="santa-signup-char-name">{name}</span>
                    {c?.is_main && <span className="santa-main-tag">MAIN</span>}
                  </div>
                  {editing ? (
                    <div className="santa-signup-edit">
                      <label className="santa-field">
                        <span className="santa-field-label">What spec are you?</span>
                        <input value={editSpec} onChange={(e) => setEditSpec(e.target.value)} style={inputStyle} />
                      </label>
                      <GiftRankingInput value={editRanking} onChange={setEditRanking} disabled={busy} />
                      <div className="santa-signup-btn-row">
                        <button type="button" onClick={() => saveEdit(row.id)} disabled={busy} style={goldBtn}>Save</button>
                        <button type="button" onClick={() => setEditingId(null)} style={ghostBtn}>Cancel</button>
                      </div>
                    </div>
                  ) : (
                    <>
                      {signupOpen && (
                        <div className="santa-signup-btn-row">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(row.id)
                              setEditSpec(row.spec)
                              setEditRanking(rankingFromSignup(row))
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
        <form onSubmit={submitNew} className="santa-signup-section">
          <h3 className="santa-signup-heading">Sign up characters</h3>
          <div className="santa-char-picks">
            {available.map((c) => {
              const color = CLASS_COLORS[c.class as CharacterClass] ?? '#888'
              const checked = selected.has(c.id)
              return (
                <label key={c.id} className={`santa-char-pick${checked ? ' santa-char-pick--on' : ''}`}>
                  <input type="checkbox" checked={checked} onChange={() => toggleChar(c.id)} />
                  <span className="santa-class-dot" style={{ backgroundColor: color }} />
                  <span className="santa-signup-char-name">{fullName(c.name, c.last_name)}</span>
                  {c.is_main && <span className="santa-main-tag">MAIN</span>}
                </label>
              )
            })}
          </div>
          <label className="santa-field">
            <span className="santa-field-label">What spec are you?</span>
            <input value={spec} onChange={(e) => setSpec(e.target.value)} maxLength={80} style={inputStyle} placeholder="e.g. Holy priest" />
          </label>
          <div className="santa-field">
            <span className="santa-field-label">Gift preferences</span>
            <GiftRankingInput value={giftRanking} onChange={setGiftRanking} disabled={busy} />
          </div>
          {error && <p className="santa-form-error">{error}</p>}
          <button type="submit" disabled={busy} style={{ ...goldBtn, alignSelf: 'flex-start' }}>
            {busy ? 'Signing up…' : 'Join Secret Santa'}
          </button>
        </form>
      )}

      {!signupOpen && (
        <p className="santa-signup-closed">
          Sign-ups are closed. See you at the gift exchange in Ironforge.
        </p>
      )}

      {signupOpen && available.length === 0 && existing.length === 0 && characters.length === 0 && (
        <p className="santa-signup-closed">
          Claim an active guild character on My Roster before you can sign up.
        </p>
      )}
    </div>
  )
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