'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import type { OfficerSantaRow } from '@/lib/events-data'
import {
  SECRET_SANTA_GIFT_CATEGORIES,
  giftCategoryShortLabel,
  type SecretSantaGiftCategory,
} from '@/lib/secret-santa-gifts'
import { GiftRankingInput } from '@/components/events/GiftRankingInput'

const STORAGE_KEY = 'be_secret_santa_draw_2026_v2'
const MAIL_SUBJECT = 'Secret Santa Assignment!'
const WOW_MAIL_CHAR_LIMIT = 500

const ULORLA_MANUAL_ID = 'default_ulorla'
const ROLAREN_MANUAL_ID = 'default_rolaren'
const CAINNAN_MANUAL_ID = 'default_cainnan'

const KELRAH_RANKING_FALLBACK: SecretSantaGiftCategory[] = [
  'Cute pets',
  'Toys and costumes',
  'Gold or surprise me',
  'Gear or weapons',
  'Bags',
  'Potions and elixirs',
  'Crafting mats',
  'Fun consumables (food, drinks, fireworks)',
]

const KEEP_APART_NAME_GROUPS: string[][] = [
  ['kelrah noreaster', 'ulorla noreaster'],
  ['lucia deathbringer', 'draste borgicca'],
  ['beardy shorttank', 'rolaren emberbraid', 'nodagorn thunderforge'],
  ['lyssara firae', 'moradachi hyperion'],
]

const KEEP_APART_RULES_SUMMARY = [
  'Same website account (main + alts never draw each other)',
  'Kelrah & Ulorla Noreaster',
  'Lucia Deathbringer & Draste Borgicca',
  'Beardy Shorttank, Rolaren Emberbraid & Nodagorn Thunderforge',
  'Lyssara Firae & Moradachi Hyperion',
]

type ManualParticipant = {
  id: string
  characterName: string
  spec: string
  giftRanking: SecretSantaGiftCategory[] | null
}

type StoredDraw = {
  generatedAt: string
  participantKeys: string[]
  pairs: { giverKey: string; recipientKey: string }[]
}

type StoredState = {
  v: 2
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
  ownerGroupKey: string
}

function normalizeCharName(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ')
}

function kelrahRankingFromRows(rows: OfficerSantaRow[]): SecretSantaGiftCategory[] {
  const hit = rows.find((r) => normalizeCharName(r.characterName) === 'kelrah noreaster')
  if (
    hit?.giftRanking?.length === SECRET_SANTA_GIFT_CATEGORIES.length
  ) {
    return hit.giftRanking as SecretSantaGiftCategory[]
  }
  return [...KELRAH_RANKING_FALLBACK]
}

function buildDefaultManuals(rows: OfficerSantaRow[]): ManualParticipant[] {
  return [
    {
      id: ULORLA_MANUAL_ID,
      characterName: 'Ulorla Noreaster',
      spec: 'Druid',
      giftRanking: kelrahRankingFromRows(rows),
    },
    {
      id: ROLAREN_MANUAL_ID,
      characterName: 'Rolaren Emberbraid',
      spec: 'Hunter',
      giftRanking: null,
    },
    {
      id: CAINNAN_MANUAL_ID,
      characterName: 'Cainnan Stormforge',
      spec: 'Shaman',
      giftRanking: null,
    },
  ]
}

function defaultAbsentTuesday(): Record<string, boolean> {
  return { [manualKey(CAINNAN_MANUAL_ID)]: true }
}

function emptyState(): StoredState {
  return {
    v: 2,
    manual: buildDefaultManuals([]),
    absentTuesday: defaultAbsentTuesday(),
    draw: null,
    mailed: {},
  }
}

function cycleOrderToPairs(order: string[]): { giverKey: string; recipientKey: string }[] {
  if (order.length < 2) return []
  const out: { giverKey: string; recipientKey: string }[] = []
  for (let i = 0; i < order.length; i++) {
    out.push({
      giverKey: order[i],
      recipientKey: order[(i + 1) % order.length],
    })
  }
  return out
}

function loadStored(): StoredState {
  if (typeof window === 'undefined') return emptyState()
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return emptyState()
    const parsed = JSON.parse(raw) as StoredState & {
      draw?: (StoredDraw & { order?: string[] }) | null
    }
    if (parsed?.v !== 2) return emptyState()
    let draw: StoredDraw | null = null
    if (parsed.draw) {
      const d = parsed.draw
      const pairs =
        d.pairs ??
        (d as { order?: string[] }).order
          ? cycleOrderToPairs((d as { order: string[] }).order)
          : []
      draw = {
        generatedAt: d.generatedAt,
        participantKeys: d.participantKeys ?? [],
        pairs,
      }
    }
    return {
      v: 2,
      manual: parsed.manual?.length ? parsed.manual : buildDefaultManuals([]),
      absentTuesday: { ...defaultAbsentTuesday(), ...parsed.absentTuesday },
      draw,
      mailed: parsed.mailed ?? {},
    }
  } catch {
    return emptyState()
  }
}

function groupKeyFromRow(r: OfficerSantaRow): string {
  if (r.userId) return `uid:${r.userId}`
  if (r.ownerMainName && r.ownerMainName !== '—') return `owner:${r.ownerMainName}`
  return `char:${r.characterName}`
}

export function rowsToAllParticipants(rows: OfficerSantaRow[]): DrawParticipant[] {
  const participants: DrawParticipant[] = rows.map((r) => ({
    key: `live:${r.id}`,
    displayName: r.characterName,
    spec: r.spec,
    giftRanking: r.giftRanking,
    giftWish: r.giftWish,
    source: 'live' as const,
    ownerGroupKey: groupKeyFromRow(r),
  }))
  participants.sort((a, b) => a.displayName.localeCompare(b.displayName))
  return participants
}

function manualKey(id: string): string {
  return `manual:${id}`
}

function ownerGroupKeyForManual(m: ManualParticipant): string {
  return `manual:${m.id}`
}

function resolveManualGiftRanking(
  m: ManualParticipant,
  rows: OfficerSantaRow[],
): SecretSantaGiftCategory[] | null {
  if (m.id === ULORLA_MANUAL_ID) {
    return kelrahRankingFromRows(rows)
  }
  return m.giftRanking
}

function fisherYatesShuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function buildKeepApartIndex(): Map<string, number> {
  const index = new Map<string, number>()
  KEEP_APART_NAME_GROUPS.forEach((group, groupIdx) => {
    for (const name of group) {
      index.set(normalizeCharName(name), groupIdx)
    }
  })
  return index
}

const KEEP_APART_BY_NAME = buildKeepApartIndex()

function sharesKeepApartGroup(a: DrawParticipant, b: DrawParticipant): boolean {
  const na = normalizeCharName(a.displayName)
  const nb = normalizeCharName(b.displayName)
  const ga = KEEP_APART_BY_NAME.get(na)
  const gb = KEEP_APART_BY_NAME.get(nb)
  return ga !== undefined && ga === gb
}

function isForbiddenPair(giver: DrawParticipant, recipient: DrawParticipant): boolean {
  if (giver.key === recipient.key) return true
  if (giver.ownerGroupKey === recipient.ownerGroupKey) return true
  if (sharesKeepApartGroup(giver, recipient)) return true
  return false
}

function buildForbiddenRecipientSets(
  participants: DrawParticipant[],
): Map<string, Set<string>> {
  const byKey = new Map(participants.map((p) => [p.key, p]))
  const forbidden = new Map<string, Set<string>>()
  for (const giver of participants) {
    const blocked = new Set<string>()
    for (const recipient of participants) {
      if (isForbiddenPair(giver, recipient)) blocked.add(recipient.key)
    }
    forbidden.set(giver.key, blocked)
  }
  return forbidden
}

function verifyDrawPairs(
  pairs: { giverKey: string; recipientKey: string }[],
  participants: DrawParticipant[],
): boolean {
  const keys = participants.map((p) => p.key)
  if (keys.length !== pairs.length) return false
  const giverSet = new Set(pairs.map((p) => p.giverKey))
  const recipientSet = new Set(pairs.map((p) => p.recipientKey))
  const allKeys = new Set(keys)
  if (giverSet.size !== keys.length || recipientSet.size !== keys.length) return false
  for (const k of keys) {
    if (!giverSet.has(k) || !recipientSet.has(k)) return false
  }
  const byKey = new Map(participants.map((p) => [p.key, p]))
  for (const pair of pairs) {
    const giver = byKey.get(pair.giverKey)
    const recipient = byKey.get(pair.recipientKey)
    if (!giver || !recipient) return false
    if (isForbiddenPair(giver, recipient)) return false
  }
  return true
}

function backtrackAssign(
  giverIndex: number,
  givers: string[],
  forbidden: Map<string, Set<string>>,
  usedRecipients: Set<string>,
  assignment: Map<string, string>,
  recipientOrder: string[],
): boolean {
  if (giverIndex >= givers.length) return true
  const giverKey = givers[giverIndex]
  const blocked = forbidden.get(giverKey) ?? new Set()
  const candidates = recipientOrder.filter((r) => !usedRecipients.has(r) && !blocked.has(r))
  const shuffled = fisherYatesShuffle(candidates)
  for (const recipientKey of shuffled) {
    assignment.set(giverKey, recipientKey)
    usedRecipients.add(recipientKey)
    if (backtrackAssign(giverIndex + 1, givers, forbidden, usedRecipients, assignment, recipientOrder)) {
      return true
    }
    usedRecipients.delete(recipientKey)
    assignment.delete(giverKey)
  }
  return false
}

export function generateConstrainedSantaDraw(
  participants: DrawParticipant[],
): { giverKey: string; recipientKey: string }[] | null {
  if (participants.length < 2) return null
  const forbidden = buildForbiddenRecipientSets(participants)
  const givers = participants.map((p) => p.key)
  const recipientKeys = participants.map((p) => p.key)

  for (let attempt = 0; attempt < 80; attempt++) {
    const recipientOrder = fisherYatesShuffle(recipientKeys)
    const giverOrder = fisherYatesShuffle(givers)
    const assignment = new Map<string, string>()
    const used = new Set<string>()
    if (backtrackAssign(0, giverOrder, forbidden, used, assignment, recipientOrder)) {
      const pairs = giverOrder.map((giverKey) => ({
        giverKey,
        recipientKey: assignment.get(giverKey)!,
      }))
      if (verifyDrawPairs(pairs, participants)) return pairs
    }
  }

  const recipientOrder = [...recipientKeys].sort()
  const giverOrder = [...givers].sort()
  const assignment = new Map<string, string>()
  const used = new Set<string>()
  if (backtrackAssign(0, giverOrder, forbidden, used, assignment, recipientOrder)) {
    const pairs = giverOrder.map((giverKey) => ({
      giverKey,
      recipientKey: assignment.get(giverKey)!,
    }))
    if (verifyDrawPairs(pairs, participants)) return pairs
  }
  return null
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
  return 'Gift prefs: Surprise them — anything fun or thoughtful!'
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
  const [drawError, setDrawError] = useState<string | null>(null)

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

  const liveParticipants = useMemo(() => rowsToAllParticipants(rows), [rows])

  const manualParticipants: DrawParticipant[] = useMemo(
    () =>
      stored.manual.map((m) => ({
        key: manualKey(m.id),
        displayName: m.characterName,
        spec: m.spec,
        giftRanking: resolveManualGiftRanking(m, rows),
        giftWish: '',
        source: 'manual' as const,
        ownerGroupKey: ownerGroupKeyForManual(m),
      })),
    [stored.manual, rows],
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
    if (!stored.draw?.pairs?.length) return []
    return stored.draw.pairs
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
    const drawInvalid =
      stored.draw?.pairs?.some((p) => p.giverKey === key || p.recipientKey === key) ?? false
    persist({
      ...stored,
      manual: stored.manual.filter((m) => m.id !== id),
      absentTuesday: restAbsent,
      mailed: restMailed,
      draw: drawInvalid ? null : stored.draw,
    })
  }

  function runDraw() {
    setDrawError(null)
    const keys = allParticipants.map((p) => p.key)
    if (keys.length < 2) return
    const pairs = generateConstrainedSantaDraw(allParticipants)
    if (!pairs || !verifyDrawPairs(pairs, allParticipants)) {
      setDrawError(
        'Could not find a valid draw with current keep-apart rules. Add or remove participants and try again.',
      )
      return
    }
    persist({
      ...stored,
      draw: {
        generatedAt: new Date().toISOString(),
        participantKeys: [...keys].sort(),
        pairs,
      },
      mailed: {},
    })
  }

  function clearDraw() {
    setDrawError(null)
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
          {liveParticipants.length} live sign-up{liveParticipants.length === 1 ? '' : 's'}
        </strong>
        {' + '}
        <strong style={{ color: 'var(--be-gold)' }}>
          {manualParticipants.length} manual
        </strong>
        {' = '}
        <strong style={{ color: '#f5c84c' }}>{totalInDraw} total in draw</strong>
        . Every signed-up character is its own slot (alts included); same-account alts never draw
        each other.
      </p>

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
          {newSinceDraw} new participant{newSinceDraw === 1 ? '' : 's'} since this draw — click
          Re-roll to include everyone.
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
        drawError={drawError}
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
  drawError,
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
  drawError: string | null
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
      <div
        style={{
          ...panelCard,
          marginBottom: 14,
          padding: '10px 14px',
        }}
      >
        <p
          style={{
            margin: '0 0 6px',
            fontFamily: 'var(--be-font-display)',
            fontSize: '0.72rem',
            letterSpacing: '0.05em',
            color: 'var(--be-gold)',
          }}
        >
          Keep-apart rules (enforced on draw)
        </p>
        <ul
          style={{
            margin: 0,
            paddingLeft: 18,
            fontFamily: "'Spectral', serif",
            fontSize: '0.86rem',
            color: 'rgba(240,230,200,0.88)',
            lineHeight: 1.4,
          }}
        >
          {KEEP_APART_RULES_SUMMARY.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </div>

      {drawError && (
        <p
          style={{
            margin: '0 0 14px',
            padding: '10px 14px',
            border: '1px solid rgba(248,113,113,0.45)',
            background: 'rgba(127,29,29,0.25)',
            borderRadius: 4,
            fontFamily: "'Spectral', serif",
            color: '#fca5a5',
          }}
        >
          {drawError}
        </p>
      )}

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