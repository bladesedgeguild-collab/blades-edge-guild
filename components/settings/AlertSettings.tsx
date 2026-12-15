'use client'

import { useState } from 'react'
import { BeCheckbox } from '@/components/settings/BeCheckbox'
import { displayClassName, effectiveRoles, type LfgRole } from '@/lib/roles'
import { fullName } from '@/lib/names'

export type AlertCharacter = {
  id: string
  name: string
  last_name: string | null
  class: string
  level: number
  isMain: boolean
  roles: string[] | null
}

export function AlertSettings({
  characters,
  discordLinked,
  initialBanner,
  initialDiscord,
  initialMatchIds,
}: {
  characters: AlertCharacter[]
  discordLinked: boolean
  initialBanner: boolean
  initialDiscord: boolean
  initialMatchIds: string[] | null
}) {
  const [siteBanner, setSiteBanner] = useState(initialBanner)
  const [discordMentions, setDiscordMentions] = useState(discordLinked && initialDiscord)
  const [matched, setMatched] = useState<string[]>(
    initialMatchIds ?? characters.map(character => character.id),
  )
  const [roles, setRoles] = useState<Record<string, LfgRole[]>>(() => {
    const next: Record<string, LfgRole[]> = {}
    for (const character of characters) next[character.id] = effectiveRoles(character.class, character.roles)
    return next
  })
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  function toggleMatch(id: string) {
    setMatched(prev => prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id])
  }

  function toggleRole(id: string, role: LfgRole, allowed: LfgRole[]) {
    setRoles(prev => {
      const current = prev[id] ?? allowed
      const next = current.includes(role) ? current.filter(item => item !== role) : [...current, role]
      return { ...prev, [id]: next.length > 0 ? next : current }
    })
  }

  async function save() {
    setSaving(true)
    setMessage(null)
    try {
      const res = await fetch('/api/settings/alerts', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          siteBanner,
          discordMentions,
          matchCharacterIds: matched,
          characters: characters.map(character => ({ id: character.id, roles: roles[character.id] ?? [] })),
        }),
      })
      const data = await res.json().catch(() => ({}))
      setMessage(res.ok ? 'Alert settings saved.' : (data.error ?? 'Could not save.'))
    } catch {
      setMessage('Could not save.')
    } finally {
      setSaving(false)
    }
  }

  const infoLineStyle = {
    fontFamily: "'Spectral', serif",
    fontStyle: 'italic' as const,
    color: 'rgba(138,122,90,0.8)',
    fontSize: '0.85rem',
    margin: '0.2rem 0 0',
  }

  return (
    <section className="settings-section">
      <h2 className="settings-heading">LFG Alerts</h2>
      <p style={{ fontFamily: "'Spectral', serif", color: 'rgba(138,122,90,0.9)', marginTop: 0 }}>
        The banner and Discord mentions use your claimed main and alts. A character matches when its level is in the dungeon&apos;s green range and it can fill an open role.
      </p>
      <div className="settings-row">
        <span className="settings-label">Site banner</span>
        <BeCheckbox
          checked={siteBanner}
          onChange={event => setSiteBanner(event.target.checked)}
          aria-label="Site banner"
        />
      </div>
      <div className="settings-row">
        <span className="settings-label">Discord mentions</span>
        {discordLinked ? (
          <BeCheckbox
            checked={discordMentions}
            onChange={event => setDiscordMentions(event.target.checked)}
            aria-label="Discord mentions"
          />
        ) : (
          <span className="settings-hint">Connect Discord above to allow @mentions.</span>
        )}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '0.5rem' }}>
        {characters.length === 0 && (
          <p style={{ fontFamily: "'Spectral', serif", fontStyle: 'italic', color: 'rgba(138,122,90,0.7)' }}>
            Claim a character to choose who gets matched.
          </p>
        )}
        {characters.map(character => {
          const allowed = effectiveRoles(character.class, null)
          const picked = roles[character.id] ?? allowed
          const included = matched.includes(character.id)
          return (
            <div key={character.id} style={{ border: '1px solid rgba(61,46,21,0.5)', borderRadius: 6, padding: '0.8rem 1rem' }}>
              <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
                <BeCheckbox
                  checked={included}
                  onChange={() => toggleMatch(character.id)}
                  aria-label={`Include ${fullName(character.name, character.last_name)}`}
                />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ fontFamily: "'Cinzel', serif", color: '#f0e6c8', display: 'block' }}>
                    {character.isMain ? '★ ' : ''}{fullName(character.name, character.last_name)}
                  </span>
                  <p style={infoLineStyle}>
                    {displayClassName(character.class)} · Level {character.level}
                  </p>
                  <p style={{ ...infoLineStyle, marginTop: '0.55rem' }}>Dungeon role</p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.85rem', marginTop: '0.35rem' }}>
                    {allowed.map(role => (
                      <BeCheckbox
                        key={role}
                        label={role}
                        checked={picked.includes(role)}
                        disabled={!included}
                        onChange={() => toggleRole(character.id, role, allowed)}
                        aria-label={`${role} for ${fullName(character.name, character.last_name)}`}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )
        })}
      </div>
      <div style={{ marginTop: '1rem', display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
        <button className="settings-btn-secondary" type="button" onClick={save} disabled={saving}>
          {saving ? 'Saving…' : 'Save alert settings'}
        </button>
        {message && <span className="settings-hint">{message}</span>}
      </div>
    </section>
  )
}