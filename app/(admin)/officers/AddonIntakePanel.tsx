'use client'

import { useRef, useState } from 'react'
import { ADDON_ZIP_URL, COMPANION_ZIP_URL } from '@/lib/addon-downloads'
import type { AddonOfficersSnapshot } from '@/lib/addon-officers-data'

const ADDON_SAVEDVARS_HINT =
  'C:\\Program Files (x86)\\World of Warcraft\\_forever_\\WTF\\Account\\<ACCOUNT>\\SavedVariables\\BladesEdge.lua'

const sectionHeading: React.CSSProperties = {
  fontFamily: "'Cinzel', serif",
  color: '#c9961a',
  fontSize: '1.1rem',
  letterSpacing: '0.1em',
  textTransform: 'uppercase' as const,
  marginBottom: '1rem',
}

const cardStyle: React.CSSProperties = {
  backgroundColor: '#1a1208',
  border: '1px solid #3d2e15',
  borderRadius: 12,
  padding: '1.5rem',
  marginTop: '2rem',
}

type TokenRow = {
  id: string
  label: string
  created_at: string
  revoked_at: string | null
  last_used_at: string | null
}

type AddonProfession = { name: string; skill: number }

type AddonChar = {
  name: string
  class: string | null
  level: number | null
  account_key: string
  is_main: boolean
  professions?: AddonProfession[]
  siteClaimed: boolean
}

type AltGroup = {
  account_key: string
  main_name: string | null
  member_names: string[]
}

function mapSnapshot(initial: AddonOfficersSnapshot) {
  return {
    tokens: (initial.tokens ?? []) as TokenRow[],
    chars: (initial.characters ?? []) as AddonChar[],
    altGroups: (initial.altGroups ?? []) as AltGroup[],
  }
}

export function AddonIntakePanel({ initial }: { initial: AddonOfficersSnapshot }) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [tokens, setTokens] = useState(() => mapSnapshot(initial).tokens)
  const [chars, setChars] = useState(() => mapSnapshot(initial).chars)
  const [altGroups, setAltGroups] = useState(() => mapSnapshot(initial).altGroups)
  const [newToken, setNewToken] = useState<string | null>(null)
  const [tokenLoading, setTokenLoading] = useState(false)
  const [tokenError, setTokenError] = useState<string | null>(null)
  const [uploadMsg, setUploadMsg] = useState<string | null>(null)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [pathCopied, setPathCopied] = useState(false)

  async function refreshSnapshot() {
    const res = await fetch('/api/officers/addon-reports')
    if (!res.ok) return
    const data = (await res.json()) as AddonOfficersSnapshot
    const mapped = mapSnapshot(data)
    setChars(mapped.chars)
    setAltGroups(mapped.altGroups)
    setTokens(mapped.tokens)
  }

  async function handleCreateToken() {
    setTokenLoading(true)
    setTokenError(null)
    setNewToken(null)
    try {
      const res = await fetch('/api/officers/addon-tokens', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ label: 'GM test PC' }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? 'Failed')
      setNewToken(data.token as string)
      await refreshSnapshot()
    } catch (e) {
      setTokenError(e instanceof Error ? e.message : 'Error')
    } finally {
      setTokenLoading(false)
    }
  }

  async function handleRevoke(id: string) {
    await fetch('/api/officers/addon-tokens', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    })
    await refreshSnapshot()
  }

  async function handleUploadFile(file: File) {
    setUploadError(null)
    setUploadMsg(null)
    const text = await file.text()
    const res = await fetch('/api/officers/addon-upload', {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body: text,
    })
    const data = await res.json()
    if (!res.ok) {
      setUploadError(data.error ?? 'Upload failed')
      return
    }
    setUploadMsg(`Stored report ${data.reportId} (${data.characters} characters).`)
    await refreshSnapshot()
  }

  function copyPath() {
    void navigator.clipboard.writeText(ADDON_SAVEDVARS_HINT).then(() => {
      setPathCopied(true)
      setTimeout(() => setPathCopied(false), 2000)
    })
  }

  return (
    <section style={cardStyle} id="addon-intake">
      <h2 style={sectionHeading}>Guild addon intake (unverified)</h2>
      <p style={{ color: '#8a7a5a', marginBottom: '1rem', fontFamily: "'Spectral', serif" }}>
        Data below is reported by the in-game addon and companion uploader only. It does not change
        site claims or the GRM roster import.
      </p>

      <div>
        <strong style={{ color: '#f0e6c8' }}>Downloads</strong>
        <p style={{ color: '#8a7a5a', fontSize: '0.9rem' }}>
          <a href={ADDON_ZIP_URL} style={{ color: '#c9961a' }} rel="noopener noreferrer">
            Blades Edge addon (.zip)
          </a>
          {' · '}
          <a href={COMPANION_ZIP_URL} style={{ color: '#c9961a' }} rel="noopener noreferrer">
            Windows companion uploader (.zip)
          </a>
        </p>
      </div>

      <div style={{ marginTop: '1.25rem' }}>
        <strong style={{ color: '#f0e6c8' }}>Companion upload tokens</strong>
        <div style={{ marginTop: '0.5rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => void handleCreateToken()}
            disabled={tokenLoading}
            style={btnStyle}
          >
            {tokenLoading ? 'Creating…' : 'Generate token'}
          </button>
        </div>
        {tokenError && <p style={{ color: '#ff6b6b' }}>{tokenError}</p>}
        {newToken && (
          <p style={{ color: '#1aff6e', marginTop: '0.5rem', wordBreak: 'break-all' }}>
            New token (copy now): <code>{newToken}</code>
          </p>
        )}
        {tokens.length > 0 && (
          <ul style={{ color: '#8a7a5a', fontSize: '0.85rem', marginTop: '0.75rem' }}>
            {tokens.map((t) => (
              <li key={t.id}>
                {t.label} — created {new Date(t.created_at).toLocaleString()}
                {t.last_used_at ? ` · last used ${new Date(t.last_used_at).toLocaleString()}` : ''}
                {' '}
                <button type="button" style={linkBtn} onClick={() => void handleRevoke(t.id)}>
                  Revoke
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div style={{ marginTop: '1.5rem' }}>
        <strong style={{ color: '#f0e6c8' }}>Manual addon file upload</strong>
        <p style={{ color: '#8a7a5a', fontSize: '0.85rem' }}>
          <button type="button" onClick={copyPath} style={linkBtn}>
            {pathCopied ? 'Copied!' : 'Copy SavedVariables path hint'}
          </button>
          <br />
          <code style={{ fontSize: '0.75rem' }}>{ADDON_SAVEDVARS_HINT}</code>
        </p>
        <input
          ref={fileRef}
          type="file"
          accept=".lua"
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) void handleUploadFile(f)
          }}
          style={{ marginTop: '0.5rem', color: '#f0e6c8' }}
        />
        {uploadMsg && <p style={{ color: '#1aff6e' }}>{uploadMsg}</p>}
        {uploadError && <p style={{ color: '#ff6b6b' }}>{uploadError}</p>}
      </div>

      <div style={{ marginTop: '1.5rem' }}>
        <strong style={{ color: '#f0e6c8' }}>Addon-reported alt groups</strong>
        {altGroups.length === 0 ? (
          <p style={{ color: '#8a7a5a' }}>No uploads yet.</p>
        ) : (
          <ul style={{ color: '#f0e6c8', fontSize: '0.9rem' }}>
            {altGroups.map((g, i) => (
              <li key={`${g.account_key}-${i}`}>
                <span style={{ color: '#c9961a' }}>{g.account_key}</span>
                {g.main_name ? ` · main ${g.main_name}` : ''} — {g.member_names.join(', ')}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div style={{ marginTop: '1.25rem' }}>
        <strong style={{ color: '#f0e6c8' }}>Addon-reported characters</strong>
        {chars.length === 0 ? (
          <p style={{ color: '#8a7a5a' }}>No characters yet.</p>
        ) : (
          <table style={{ width: '100%', marginTop: '0.5rem', fontSize: '0.85rem', color: '#f0e6c8' }}>
            <thead>
              <tr style={{ color: '#8a7a5a', textAlign: 'left' }}>
                <th>Name</th>
                <th>Class</th>
                <th>Lvl</th>
                <th>Professions</th>
                <th>Account</th>
                <th>Site claim</th>
              </tr>
            </thead>
            <tbody>
              {chars.map((c, i) => (
                <tr key={`${c.name}-${i}`}>
                  <td>{c.name}{c.is_main ? ' ★' : ''}</td>
                  <td>{c.class ?? '—'}</td>
                  <td>{c.level ?? '—'}</td>
                  <td style={{ color: '#8a7a5a' }}>
                    {(c.professions ?? [])
                      .map((p) => `${p.name} ${p.skill}`)
                      .join(' · ') || '—'}
                  </td>
                  <td style={{ color: '#8a7a5a' }}>{c.account_key}</td>
                  <td>{c.siteClaimed ? 'claimed' : 'unclaimed'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </section>
  )
}

const btnStyle: React.CSSProperties = {
  background: '#3d2e15',
  color: '#f0e6c8',
  border: '1px solid #c9961a',
  borderRadius: 8,
  padding: '0.4rem 0.9rem',
  cursor: 'pointer',
  fontFamily: "'Cinzel', serif",
}

const linkBtn: React.CSSProperties = {
  background: 'none',
  border: 'none',
  color: '#c9961a',
  cursor: 'pointer',
  textDecoration: 'underline',
  padding: 0,
  font: 'inherit',
}