'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import type { OfficerSantaRow } from '@/lib/events-data'
import {
  SECRET_SANTA_GIFT_CATEGORIES,
  giftCategoryShortLabel,
  type SecretSantaGiftCategory,
} from '@/lib/secret-santa-gifts'
import { GiftRankingInput } from '@/components/events/GiftRankingInput'

const STORAGE_KEY = 'be_secret_santa_draw_2026_v1'
const MAIL_SUBJECT = 'Secret Santa Assignment!'
const WOW_MAIL_CHAR_LIMIT = 500

type ManualParticipant = {
  id: string
  characterName: string
  spec: string
  giftRanking: SecretSantaGiftCategory[] | null
}

type StoredDraw = {
  generatedAt: string
  participantKeys: string[]
  order: string[]
}

type StoredState = {
  v: 1
  manual: ManualParticipant[]
  absentTuesday: Record<string, boolean>
  draw: StoredDraw | null
  mailed: Record<string, boolean>
}

export type DrawParticipant = {
  key: string
  displayName: string
  spec: string
  giftRanking: string[] | null
  giftWish: string
  source: 'live' | 'manual'
  droppedAlts: string[]
}

function emptyState(): StoredState {
  return { v: 1, manual: [], absentTuesday: {}, draw: null, mailed: {} }
}

function loadStored(): StoredState {
  if (typeof window === 'undefined') return emptyState()
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return emptyState()
    const parsed = JSON.parse(raw) as StoredState
    if (parsed?.v !== 1) return emptyState()
    return {
      v: 1,
      manual: parsed.manual ?? [],
      absentTuesday: parsed.absentTuesday ?? {},
      draw: parsed.draw ?? null,
      mailed: parsed.mailed ?? {},
    }
  } catch {
    return emptyState()
  }
}

function playerKeyFromRow(r: OfficerSantaRow): string {
  if (r.userId) return `live:${r.userId}`
  if (r.ownerMainName && r.ownerMainName !== '—') return `live:owner:${r.ownerMainName}`
  return `live:char:${r.characterName}`
}

function groupKeyFromRow(r: OfficerSantaRow): string {
  if (r.userId) return `uid:${r.userId}`
  if (r.ownerMainName && r.ownerMainName !== '—') return `owner:${r.ownerMainName}`
  return `char:${r.characterName}`
}

export function dedupeLiveRows(rows: OfficerSantaRow[]): {
  participants: DrawParticipant[]
  duplicateNotes: { label: string; kept: string; dropped: string[] }[]
} {
  const groups = new Map<string, OfficerSantaRow[]>()
  for (const r of rows) {
    const gk = groupKeyFromRow(r)
    const list = groups.get(gk) ?? []
    list.push(r)
    groups.set(gk, list)
  }

  const participants: DrawParticipant[] = []
  const duplicateNotes: { label: string; kept: string; dropped: string[] }[] = []

  for (const [, group] of groups) {
    const picked = group.find((r) => r.isMain) ?? group[0]
    const dropped = group.filter((r) => r.id !== picked.id).map((r) => r.characterName)
    const label =
      picked.ownerMainName && picked.ownerMainName !== '—'
        ? picked.ownerMainName
        : picked.characterName
    if (dropped.length) {
      duplicateNotes.push({ label, kept: picked.characterName, dropped })
    }
    participants.push({
      key: playerKeyFromRow(picked),
      displayName: picked.characterName,
      spec: picked.spec,
      giftRanking: picked.giftRanking,
      giftWish: picked.giftWish,
      source: 'live',
      droppedAlts: dropped,
    })
  }

  participants.sort((a, b) => a.displayName.localeCompare(b.displayName))
  return { participants, duplicateNotes }
}

function manualKey(id: string): string {
  return `manual:${id}`
}

function fisherYatesShuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function compactRanking(
  ranking: string[] | null,
  giftWish: string,
  maxItems = 8,
): string {
  if (ranking?.length) {
    return ranking
      .slice(0, maxItems)
      .map((g, i) => `${i + 1}. ${giftCategoryShortLabel(g)}`)
      .join(', ')
  }
  if (giftWish.trim()) return `Legacy wish: ${giftWish.trim()}`
  return 'No prefs listed — surprise them!'
}

export function buildSantaMailBody(
  recipient: DrawParticipant,
  giverAbsent: boolean,
  recipientAbsent: boolean,
): string {
  const specPart = recipient.spec?.trim() ? ` (${recipient.spec.trim()})` : ''
  const prefs = compactRanking(recipient.giftRanking, recipient.giftWish)

  const base =
    `Hi! You are Secret Santa for ${recipient.displayName}${specPart}. ` +
    `Wants: ${prefs}. ` +
    `Aim for 2g or less (5g tops; thoughtful 10s is fine). ` +
    `Bring it Tue Dec 22, 6 PM server, Ironforge (AH/Bank). Keep it secret!`

  let body = base
  if (giverAbsent) {
    body +=
      ' Since you work Tue night, Avatar Odys will tell your recipient privately and coordinate the handoff in secret.'
  } else if (recipientAbsent) {
    body +=
      ' Your recipient cannot attend Tue — Avatar Odys will coordinate with both of you to swap the gift in secret.'
  }

  if (body.length > WOW_MAIL_CHAR_LIMIT) {
    const shorterPrefs = compactRanking(recipient.giftRanking, recipient.giftWish, 5)
    body =
      `Secret Santa for ${recipient.displayName}${specPart}. Wants: ${shorterPrefs}. ` +
      `2g or less (5g max). Tue Dec 22, 6 PM, Ironforge AH/Bank. Keep secret!`
    if (giverAbsent) {
      body += ' Avatar Odys will coordinate your Tue absence with your recipient.'
    } else if (recipientAbsent) {
      body += ' Recipient skips Tue — Avatar Odys will coordinate the swap privately.'
    }
  }

  if (body.length > WOW_MAIL_CHAR_LIMIT) {
    body = body.slice(0, WOW_MAIL_CHAR_LIMIT - 3) + '...'
  }
  return body
}

function newManualId(): string {
  return `m_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`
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

const officerBtnMuted: React.CSSProperties = {
  ...officerBtn,
  backgroundColor: 'transparent',
  color: 'var(--be-gold)',
  border: '1px solid rgba(201,150,26,0.45)',
}

const panelCard: React.CSSProperties = {
  border: '1px solid rgba(61,46,21,0.45)',
  borderRadius: 4,
  padding: '14px 16px',
  background: 'rgba(10,8,5,0.4)',
  marginBottom: 12,
}

type Props = { rows: OfficerSantaRow[] }

export function OfficerSecretSantaDrawPanel({ rows }: Props) {
  const [stored, setStored] = useState<StoredState>(emptyState)
  const [hydrated, setHydrated] = useState(false)

  const [manualName, setManualName] = useState('')
  const [manualSpec, setManualSpec] = useState('')
  const [manualAbsent, setManualAbsent] = useState(false)
  const [copyFromSignupId, setCopyFromSignupId] = useState('')
  const [manualRanking, setManualRanking] = useState<SecretSantaGiftCategory[]>([
    ...SECRET_SANTA_GIFT_CATEGORIES,
  ])

  const [copyFlash, setCopyFlash] = useState<string | null>(null)

  useEffect(() => {
    setStored(loadStored())
    setHydrated(true)
  }, [])

  const persist = useCallback((next: StoredState) => {
    setStored(next)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  }, [])

  const { participants: liveParticipants, duplicateNotes } = useMemo(
    () => dedupeLiveRows(rows),
    [rows],
  )

  const manualParticipants: DrawParticipant[] = useMemo(
    () =>
      stored.manual.map((m) => ({
        key: manualKey(m.id),
        displayName: m.characterName,
        spec: m.spec,
        giftRanking: m.giftRanking,
        giftWish: '',
        source: 'manual' as const,
        droppedAlts: [],
      })),
    [stored.manual],
  )

  const allParticipants = useMemo(() => {
    const byKey = new Map<string, DrawParticipant>()
    for (const p of liveParticipants) byKey.set(p.key, p)
    for (const p of manualParticipants) byKey.set(p.key, p)
    return Array.from(byKey.values()).sort((a, b) => a.displayName.localeCompare(b.displayName))
  }, [liveParticipants, manualParticipants])

  const participantByKey = useMemo(() => {
    const m = new Map<string, DrawParticipant>()
    for (const p of allParticipants) m.set(p.key, p)
    return m
  }, [allParticipants])

  const currentKeys = useMemo(
    () => allParticipants.map((p) => p.key).sort(),
    [allParticipants],
  )

  const newSinceDraw = useMemo(() => {
    if (!stored.draw) return 0
    const atDraw = new Set(stored.draw.participantKeys)
    return currentKeys.filter((k) => !atDraw.has(k)).length
  }, [stored.draw, currentKeys])

  const pairings = useMemo(() => {
    if (!stored.draw?.order?.length || stored.draw.order.length < 2) return []
    const order = stored.draw.order
    const out: { giverKey: string; recipientKey: string }[] = []
    for (let i = 0; i < order.length; i++) {
      out.push({
        giverKey: order[i],
        recipientKey: order[(i + 1) % order.length],
      })
    }
    return out
  }, [stored.draw])

  const mailedCount = useMemo(() => {
    if (!pairings.length) return 0
    return pairings.filter((p) => stored.mailed[p.giverKey]).length
  }, [pairings, stored.mailed])

  function setAbsent(key: string, value: boolean) {
    persist({
      ...stored,
      absentTuesday: { ...stored.absentTuesday, [key]: value },
    })
  }

  function addManual() {
    const name = manualName.trim()
    if (!name) return
    const entry: ManualParticipant = {
      id: newManualId(),
      characterName: name,
      spec: manualSpec.trim(),
      giftRanking: manualRanking.length === SECRET_SANTA_GIFT_CATEGORIES.length ? manualRanking : null,
    }
    const key = manualKey(entry.id)
    persist({
      ...stored,
      manual: [...stored.manual, entry],
      absentTuesday: manualAbsent ? { ...stored.absentTuesday, [key]: true } : stored.absentTuesday,
    })
    setManualName('')
    setManualSpec('')
    setManualAbsent(false)
    setCopyFromSignupId('')
    setManualRanking([...SECRET_SANTA_GIFT_CATEGORIES])
  }

  function removeManual(id: string) {
    const key = manualKey(id)
    const { [key]: _, ...restAbsent } = stored.absentTuesday
    const { [key]: __, ...restMailed } = stored.mailed
    persist({
      ...stored,
      manual: stored.manual.filter((m) => m.id !== id),
      absentTuesday: restAbsent,
      mailed: restMailed,
      draw:
        stored.draw && stored.draw.order.includes(key)
          ? null
          : stored.draw,
    })
  }

  function runDraw() {
    const keys = allParticipants.map((p) => p.key)
    if (keys.length < 2) return
    const shuffled = fisherYatesShuffle(keys)
    persist({
      ...stored,
      draw: {
        generatedAt: new Date().toISOString(),
        participantKeys: [...keys].sort(),
        order: shuffled,
      },
      mailed: {},
    })
  }

  function clearDraw() {
    persist({ ...stored, draw: null, mailed: {} })
  }

  function reroll() {
    const anyMailed = Object.values(stored.mailed).some(Boolean)
    if (anyMailed) {
      const ok = window.confirm(
        'Some assignments are already marked mailed. Re-roll anyway? This replaces the current draw.',
      )
      if (!ok) return
    }
    runDraw()
  }

  function copyText(label: string, text: string) {
    navigator.clipboard.writeText(text).then(() => {
      setCopyFlash(label)
      setTimeout(() => setCopyFlash(null), 2000)
    })
  }

  function copyAllAssignments() {
    if (!pairings.length) return
    const lines = pairings.map((p) => {
      const g = participantByKey.get(p.giverKey)
      const r = participantByKey.get(p.recipientKey)
      return `${g?.displayName ?? p.giverKey} -> ${r?.displayName ?? p.recipientKey}`
    })
    copyText('summary', lines.join('\n'))
  }

  function applyCopyFrom(signupId: string) {
    setCopyFromSignupId(signupId)
    if (!signupId) {
      setManualRanking([...SECRET_SANTA_GIFT_CATEGORIES])
      return
    }
    const row = rows.find((r) => r.id === signupId)
    if (row?.giftRanking?.length === SECRET_SANTA_GIFT_CATEGORIES.length) {
      setManualRanking(row.giftRanking as SecretSantaGiftCategory[])
    }
    if (row?.spec) setManualSpec(row.spec)
  }

  if (!hydrated) {
    return (
      <p style={{ margin: 0, fontFamily: "'Spectral', serif", color: 'var(--be-muted)' }}>
        Loading officer draw tools…
      </p>
    )
  }

  const totalInDraw = allParticipants.length
  const labelStyle: React.CSSProperties = {
    fontFamily: 'var(--be-font-display)',
    fontSize: '0.72rem',
    letterSpacing: '0.06em',
    color: 'var(--be-gold)',
    display: 'block',
    marginBottom: 6,
  }

  return (
    <div className="officer-santa-draw" style={{ marginTop: 20 }}>
      <h3
        style={{
          fontFamily: 'var(--be-font-display)',
          fontSize: '1rem',
          color: '#f0e6c8',
          margin: '0 0 12px',
        }}
      >
        Draw &amp; in-game mail builder
      </h3>

      <p
        style={{
          margin: '0 0 12px',
          fontFamily: "'Spectral', serif",
          color: 'rgba(240,230,200,0.9)',
          lineHeight: 1.5,
        }}
      >
        <strong style={{ color: 'var(--be-gold)' }}>
          {liveParticipants.length} live player{liveParticipants.length === 1 ? '' : 's'}
        </strong>
        {' + '}
        <strong style={{ color: 'var(--be-gold)' }}>
          {manualParticipants.length} manual
        </strong>
        {' = '}
        <strong style={{ color: '#f5c84c' }}>{totalInDraw} total in draw</strong>
        . One entry per real player (main preferred, else first alt).
      </p>

      {duplicateNotes.length > 0 && (
        <div style={{ ...panelCard, marginBottom: 16 }}>
          <p style={{ margin: '0 0 8px', fontFamily: 'var(--be-font-display)', fontSize: '0.8rem', color: 'var(--be-gold)' }}>
            Excluded duplicate sign-ups (not in draw)
          </p>
          <ul style={{ margin: 0, paddingLeft: 18, fontFamily: "'Spectral', serif", color: 'rgba(240,230,200,0.85)', lineHeight: 1.45 }}>
            {duplicateNotes.map((n) => (
              <li key={n.label}>
                <strong>{n.label}</strong>: using {n.kept}
                {n.dropped.length ? ` — alts skipped: ${n.dropped.join(', ')}` : ''}
              </li>
            ))}
          </ul>
        </div>
      )}

      {stored.draw && newSinceDraw > 0 && (
        <p
          style={{
            margin: '0 0 14px',
            padding: '10px 14px',
            border: '1px solid rgba(232,184,56,0.45)',
            background: 'rgba(201,150,26,0.12)',
            borderRadius: 4,
            fontFamily: "'Spectral', serif",
            color: '#f5c84c',
          }}
        >
          {newSinceDraw} new player{newSinceDraw === 1 ? '' : 's'} signed up since this draw — click Re-roll to include everyone.
        </p>
      )}

      <CardListSection
        labelStyle={labelStyle}
        allParticipants={allParticipants}
        stored={stored}
        setAbsent={setAbsent}
        removeManual={removeManual}
      />

      <div style={{ ...panelCard, marginTop: 16 }}>
        <p style={{ margin: '0 0 12px', fontFamily: 'var(--be-font-display)', color: '#f0e6c8', fontSize: '0.85rem' }}>
          Add off-site participant
        </p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <label>
            <span style={labelStyle}>Character name *</span>
            <input
              value={manualName}
              onChange={(e) => setManualName(e.target.value)}
              placeholder="Ulorla Noreaster"
              style={inputStyle}
            />
          </label>
          <label>
            <span style={labelStyle}>Spec (optional)</span>
            <input
              value={manualSpec}
              onChange={(e) => setManualSpec(e.target.value)}
              placeholder="Restoration"
              style={inputStyle}
            />
          </label>
          <label>
            <span style={labelStyle}>Copy preferences from…</span>
            <select
              value={copyFromSignupId}
              onChange={(e) => applyCopyFrom(e.target.value)}
              style={inputStyle}
            >
              <option value="">Default ranking</option>
              {rows.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.characterName}
                </option>
              ))}
            </select>
          </label>
          <GiftRankingInput value={manualRanking} onChange={setManualRanking} />
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontFamily: "'Spectral', serif", color: 'rgba(240,230,200,0.9)' }}>
            <input
              type="checkbox"
              checked={manualAbsent}
              onChange={(e) => setManualAbsent(e.target.checked)}
            />
            Can&apos;t attend Tuesday exchange
          </label>
          <button type="button" style={officerBtn} onClick={addManual} disabled={!manualName.trim()}>
            Add participant
          </button>
        </div>
      </div>

      <DrawAndMailSection
        pairings={pairings}
        participantByKey={participantByKey}
        stored={stored}
        persist={persist}
        totalInDraw={totalInDraw}
        mailedCount={mailedCount}
        copyFlash={copyFlash}
        copyText={copyText}
        copyAllAssignments={copyAllAssignments}
        runDraw={runDraw}
        reroll={reroll}
        clearDraw={clearDraw}
        hasDraw={!!stored.draw}
      />
    </div>
  )
}

const inputStyle: React.CSSProperties = {
  width: '100%',
  maxWidth: 480,
  padding: '8px 10px',
  borderRadius: 4,
  border: '1px solid rgba(61,46,21,0.55)',
  background: 'rgba(10,8,5,0.55)',
  color: '#f0e6c8',
  fontFamily: "'Spectral', serif",
  fontSize: '0.92rem',
}

function CardListSection({
  labelStyle,
  allParticipants,
  stored,
  setAbsent,
  removeManual,
}: {
  labelStyle: React.CSSProperties
  allParticipants: DrawParticipant[]
  stored: StoredState
  setAbsent: (key: string, value: boolean) => void
  removeManual: (id: string) => void
}) {
  if (!allParticipants.length) {
    return (
      <p style={{ margin: '12px 0', fontFamily: "'Spectral', serif", color: 'var(--be-muted)' }}>
        No participants yet — wait for sign-ups or add manual entries.
      </p>
    )
  }
  return (
    <div style={panelCard}>
      <span style={labelStyle}>Participants in draw pool</span>
      <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
        {allParticipants.map((p) => {
          const absent = !!stored.absentTuesday[p.key]
          const manualId = p.source === 'manual' ? p.key.replace(/^manual:/, '') : null
          return (
            <li
              key={p.key}
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                gap: 10,
                padding: '8px 0',
                borderBottom: '1px solid rgba(61,46,21,0.25)',
              }}
            >
              <span style={{ fontFamily: "'Spectral', serif", color: 'rgba(240,230,200,0.95)', minWidth: 140 }}>
                {p.displayName}
                {p.spec ? ` · ${p.spec}` : ''}
                {p.source === 'manual' && (
                  <span style={{ marginLeft: 6, color: 'var(--be-muted)', fontSize: '0.82rem' }}>(manual)</span>
                )}
              </span>
              {absent && (
                <span
                  style={{
                    fontSize: '0.72rem',
                    padding: '2px 8px',
                    borderRadius: 3,
                    border: '1px solid rgba(232,184,56,0.4)',
                    color: '#f5c84c',
                    fontFamily: 'var(--be-font-display)',
                  }}
                >
                  Skips Tue
                </span>
              )}
              <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontFamily: "'Spectral', serif", fontSize: '0.88rem', color: 'rgba(240,230,200,0.85)' }}>
                <input
                  type="checkbox"
                  checked={absent}
                  onChange={(e) => setAbsent(p.key, e.target.checked)}
                />
                Can&apos;t attend Tuesday
              </label>
              {manualId && (
                <button type="button" style={{ ...officerBtnMuted, padding: '4px 12px', fontSize: '0.68rem' }} onClick={() => removeManual(manualId)}>
                  Remove
                </button>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}

function DrawAndMailSection({
  pairings,
  participantByKey,
  stored,
  persist,
  totalInDraw,
  mailedCount,
  copyFlash,
  copyText,
  copyAllAssignments,
  runDraw,
  reroll,
  clearDraw,
  hasDraw,
}: {
  pairings: { giverKey: string; recipientKey: string }[]
  participantByKey: Map<string, DrawParticipant>
  stored: StoredState
  persist: (next: StoredState) => void
  totalInDraw: number
  mailedCount: number
  copyFlash: string | null
  copyText: (label: string, text: string) => void
  copyAllAssignments: () => void
  runDraw: () => void
  reroll: () => void
  clearDraw: () => void
  hasDraw: boolean
}) {
  const canDraw = totalInDraw >= 2

  function toggleMailed(giverKey: string, checked: boolean) {
    persist({
      ...stored,
      mailed: { ...stored.mailed, [giverKey]: checked },
    })
  }

  return (
    <div style={{ marginTop: 20 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', marginBottom: 16 }}>
        <button type="button" style={officerBtn} onClick={runDraw} disabled={!canDraw || hasDraw}>
          Draw Names
        </button>
        <button type="button" style={officerBtnMuted} onClick={reroll} disabled={!canDraw || !hasDraw}>
          Re-roll
        </button>
        <button type="button" style={officerBtnMuted} onClick={clearDraw} disabled={!hasDraw}>
          Clear Draw
        </button>
        {pairings.length > 0 && (
          <button type="button" style={officerBtnMuted} onClick={copyAllAssignments}>
            {copyFlash === 'summary' ? 'Copied summary!' : 'Copy All Assignments'}
          </button>
        )}
        {!canDraw && (
          <span style={{ fontFamily: "'Spectral', serif", color: 'var(--be-muted)', fontSize: '0.88rem' }}>
            Need at least 2 participants to draw.
          </span>
        )}
      </div>

      {hasDraw && pairings.length > 0 && (
        <p
          style={{
            margin: '0 0 14px',
            fontFamily: 'var(--be-font-display)',
            fontSize: '0.8rem',
            color: '#f0e6c8',
          }}
        >
          Mail progress:{' '}
          <strong style={{ color: '#f5c84c' }}>
            {mailedCount} / {pairings.length}
          </strong>{' '}
          mailed
        </p>
      )}

      {pairings.map((pair) => {
        const giver = participantByKey.get(pair.giverKey)
        const recipient = participantByKey.get(pair.recipientKey)
        if (!giver || !recipient) return null

        const giverAbsent = !!stored.absentTuesday[pair.giverKey]
        const recipientAbsent = !!stored.absentTuesday[pair.recipientKey]
        const body = buildSantaMailBody(recipient, giverAbsent, recipientAbsent)
        const subjKey = `subj:${pair.giverKey}`
        const bodyKey = `body:${pair.giverKey}`

        return (
          <article key={pair.giverKey} style={{ ...panelCard, marginBottom: 14 }}>
            <header
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 10,
                alignItems: 'center',
                marginBottom: 10,
              }}
            >
              <h4
                style={{
                  margin: 0,
                  fontFamily: 'var(--be-font-display)',
                  fontSize: '0.95rem',
                  color: '#f0e6c8',
                }}
              >
                {giver.displayName} → {recipient.displayName}
              </h4>
              {giverAbsent && (
                <span style={badgeStyle}>Giver skips Tue</span>
              )}
              {recipientAbsent && (
                <span style={badgeStyle}>Recipient skips Tue</span>
              )}
              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  marginLeft: 'auto',
                  fontFamily: "'Spectral', serif",
                  color: 'rgba(240,230,200,0.9)',
                }}
              >
                <input
                  type="checkbox"
                  checked={!!stored.mailed[pair.giverKey]}
                  onChange={(e) => toggleMailed(pair.giverKey, e.target.checked)}
                />
                Mailed
              </label>
            </header>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
              <button type="button" style={officerBtnMuted} onClick={() => copyText(subjKey, MAIL_SUBJECT)}>
                {copyFlash === subjKey ? 'Copied!' : 'Copy Subject'}
              </button>
              <button type="button" style={officerBtnMuted} onClick={() => copyText(bodyKey, body)}>
                {copyFlash === bodyKey ? 'Copied!' : 'Copy Body'}
              </button>
            </div>

            <p style={{ margin: '0 0 4px', fontFamily: 'var(--be-font-display)', fontSize: '0.72rem', color: 'var(--be-gold)' }}>
              Subject
            </p>
            <pre style={mailPreviewStyle}>{MAIL_SUBJECT}</pre>
            <p style={{ margin: '8px 0 4px', fontFamily: 'var(--be-font-display)', fontSize: '0.72rem', color: 'var(--be-gold)' }}>
              Body{' '}
              <span style={{ color: body.length > WOW_MAIL_CHAR_LIMIT ? '#f87171' : 'var(--be-muted)' }}>
                ({body.length} / {WOW_MAIL_CHAR_LIMIT} chars)
              </span>
            </p>
            <pre style={mailPreviewStyle}>{body}</pre>
          </article>
        )
      })}

      {hasDraw && pairings.length === 0 && (
        <p style={{ fontFamily: "'Spectral', serif", color: 'var(--be-muted)' }}>
          Draw saved but pairings could not be resolved — try Clear Draw and draw again.
        </p>
      )}
    </div>
  )
}

const badgeStyle: React.CSSProperties = {
  fontSize: '0.72rem',
  padding: '2px 8px',
  borderRadius: 3,
  border: '1px solid rgba(232,184,56,0.4)',
  color: '#f5c84c',
  fontFamily: 'var(--be-font-display)',
}

const mailPreviewStyle: React.CSSProperties = {
  margin: 0,
  padding: '10px 12px',
  borderRadius: 4,
  border: '1px solid rgba(61,46,21,0.45)',
  background: 'rgba(5,4,3,0.5)',
  fontFamily: 'ui-monospace, monospace',
  fontSize: '0.82rem',
  lineHeight: 1.45,
  color: 'rgba(240,230,200,0.92)',
  whiteSpace: 'pre-wrap',
  wordBreak: 'break-word',
}