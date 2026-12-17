'use client'

export const dynamic = 'force-dynamic'

import { useEffect, useRef, useState } from 'react'
import { getCharacterArt } from '@/lib/character-art'
import { CharacterArtImg } from '@/components/CharacterArtImg'
import { GUILD, RACE_CLASSES } from '@/lib/guild-config'
import { fullName } from '@/lib/names'
import { RosterFinder, type RosterPick } from '@/components/RosterFinder'

const CLASS_COLORS: Record<string, string> = {
  MAGE: '#3fc7eb', PALADIN: '#f48cba', WARRIOR: '#c69b3a',
  PRIEST: '#ffffff', DRUID: '#ff7c0a', HUNTER: '#aad372',
  ROGUE: '#fff468', WARLOCK: '#8788ee', SHAMAN: '#0070dd',
  DEATH_KNIGHT: '#c41e3a', MONK: '#00ff98', DEMON_HUNTER: '#a330c9',
}

type Step =
  | 'form' | 'confirm'
  | 'cinematic'
  | 'alts' | 'altForm' | 'altConfirm'

type CharForm   = { name: string; lastName: string; race: string; cls: string; level: string }
type CharErrors = { name?: string; lastName?: string; race?: string; cls?: string; level?: string }

type AltEntry = { id: string; name: string; lastName: string; class: string }

const emptyForm: CharForm = { name: '', lastName: '', race: '', cls: '', level: '' }

const selectStyle: React.CSSProperties = {
  background: 'rgba(20,14,4,0.9)',
  border: '1px solid rgba(61,46,21,0.6)',
  color: '#f0e6c8',
  fontFamily: 'var(--be-font-body)',
  fontSize: '1rem',
  padding: '12px 16px',
  borderRadius: 4,
  width: '100%',
  cursor: 'pointer',
  outline: 'none',
}

const labelStyle: React.CSSProperties = {
  fontFamily: 'var(--be-font-display)',
  fontSize: '0.72rem',
  letterSpacing: '0.16em',
  textTransform: 'uppercase',
  color: 'rgba(201,150,26,0.8)',
  marginBottom: 6,
  display: 'block',
}

const errorStyle: React.CSSProperties = {
  fontSize: '0.8rem',
  color: '#ff6b6b',
  marginTop: 4,
  fontFamily: 'var(--be-font-body)',
}

function StepHeader({ current, total, label }: { current: number; total: number; label: string }) {
  return (
    <div className="mb-6 text-center">
      <p style={{ fontFamily: 'var(--be-font-display)', fontSize: 11, letterSpacing: '0.15em', color: 'var(--be-gold)', textTransform: 'uppercase' }}>
        Step {String(current).padStart(2, '0')} · of · {String(total).padStart(2, '0')}
      </p>
      <div className="flex justify-center gap-2 mt-2 mb-3">
        {Array.from({ length: total }).map((_, i) => (
          <span key={i} style={{ display: 'inline-block', width: 8, height: 8, borderRadius: '50%', backgroundColor: i < current ? 'var(--be-gold)' : 'var(--be-iron-3)' }} />
        ))}
      </div>
      <h2 style={{ fontFamily: 'var(--be-font-display)', fontSize: 22, color: 'var(--be-ink)', margin: 0 }}>
        {label}
      </h2>
    </div>
  )
}

function CharFormFields({ form, errors, onChange, onSubmit, submitLabel }: {
  form: CharForm; errors: CharErrors; onChange: (f: CharForm) => void; onSubmit: () => void; submitLabel: string
}) {
  const availableClasses = form.race ? (RACE_CLASSES[form.race] ?? []) : []
  const inlineNameError = form.name.length >= 1 ? validateWowName(form.name) : null
  const shownNameError = inlineNameError ?? errors.name
  const nameHasError = !!shownNameError
  const inlineLastNameError = form.lastName.length >= 1 ? validateWowName(form.lastName) : null
  const shownLastNameError = inlineLastNameError ?? errors.lastName
  const lastNameHasError = !!shownLastNameError
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div>
        <label style={labelStyle}>First Name</label>
        <input
          type="text" autoComplete="off" placeholder="Exactly as it appears in game"
          maxLength={12}
          value={form.name} onChange={(e) => onChange({ ...form, name: e.target.value })}
          style={{ width: '100%', padding: '12px 16px', background: 'rgba(20,14,4,0.9)', border: `1px solid ${nameHasError ? 'rgba(255,107,107,0.6)' : 'rgba(61,46,21,0.6)'}`, color: '#f0e6c8', fontFamily: 'var(--be-font-body)', fontSize: '1rem', borderRadius: 4, outline: 'none', boxSizing: 'border-box' }}
          onFocus={(e) => { (e.target as HTMLInputElement).style.borderColor = 'rgba(201,150,26,0.7)' }}
          onBlur={(e) => {
            if (form.name.length > 0) {
              const cap = form.name.replace(/^[a-z]/, (c) => c.toUpperCase())
              if (cap !== form.name) onChange({ ...form, name: cap })
            }
            ;(e.target as HTMLInputElement).style.borderColor = nameHasError ? 'rgba(255,107,107,0.6)' : 'rgba(61,46,21,0.6)'
          }}
        />
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginTop: 4 }}>
          <span style={{ flex: 1 }}>{shownNameError && <span style={errorStyle}>{shownNameError}</span>}</span>
          <span style={{ fontFamily: 'var(--be-font-body)', fontSize: '0.72rem', color: form.name.length >= 12 ? 'var(--be-gold)' : 'rgba(138,122,90,0.5)', flexShrink: 0, marginLeft: 8 }}>
            {form.name.length} / 12
          </span>
        </div>
      </div>
      <div>
        <label style={labelStyle}>Last Name</label>
        <input
          type="text" autoComplete="off" placeholder="Your surname"
          maxLength={12}
          value={form.lastName} onChange={(e) => onChange({ ...form, lastName: e.target.value })}
          style={{ width: '100%', padding: '12px 16px', background: 'rgba(20,14,4,0.9)', border: `1px solid ${lastNameHasError ? 'rgba(255,107,107,0.6)' : 'rgba(61,46,21,0.6)'}`, color: '#f0e6c8', fontFamily: 'var(--be-font-body)', fontSize: '1rem', borderRadius: 4, outline: 'none', boxSizing: 'border-box' }}
          onFocus={(e) => { (e.target as HTMLInputElement).style.borderColor = 'rgba(201,150,26,0.7)' }}
          onBlur={(e) => {
            if (form.lastName.length > 0) {
              const cap = form.lastName.replace(/^[a-z]/, (c) => c.toUpperCase())
              if (cap !== form.lastName) onChange({ ...form, lastName: cap })
            }
            ;(e.target as HTMLInputElement).style.borderColor = lastNameHasError ? 'rgba(255,107,107,0.6)' : 'rgba(61,46,21,0.6)'
          }}
        />
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginTop: 4 }}>
          <span style={{ flex: 1 }}>{shownLastNameError && <span style={errorStyle}>{shownLastNameError}</span>}</span>
          <span style={{ fontFamily: 'var(--be-font-body)', fontSize: '0.72rem', color: form.lastName.length >= 12 ? 'var(--be-gold)' : 'rgba(138,122,90,0.5)', flexShrink: 0, marginLeft: 8 }}>
            {form.lastName.length} / 12
          </span>
        </div>
      </div>
      <div>
        <label style={labelStyle}>Race</label>
        <select
          value={form.race} onChange={(e) => onChange({ ...form, race: e.target.value, cls: '' })}
          style={{ ...selectStyle, borderColor: errors.race ? 'rgba(255,107,107,0.6)' : 'rgba(61,46,21,0.6)' }}
          onFocus={(e) => { (e.target as HTMLSelectElement).style.borderColor = 'rgba(201,150,26,0.7)' }}
          onBlur={(e) => { (e.target as HTMLSelectElement).style.borderColor = errors.race ? 'rgba(255,107,107,0.6)' : 'rgba(61,46,21,0.6)' }}
        >
          <option value="">Select your race...</option>
          {Object.keys(RACE_CLASSES).map((r) => <option key={r} value={r}>{r}</option>)}
        </select>
        {errors.race && <p style={errorStyle}>{errors.race}</p>}
      </div>
      <div>
        <label style={labelStyle}>Class</label>
        <select
          value={form.cls} disabled={!form.race} onChange={(e) => onChange({ ...form, cls: e.target.value })}
          style={{ ...selectStyle, borderColor: errors.cls ? 'rgba(255,107,107,0.6)' : 'rgba(61,46,21,0.6)', opacity: form.race ? 1 : 0.5 }}
          onFocus={(e) => { (e.target as HTMLSelectElement).style.borderColor = 'rgba(201,150,26,0.7)' }}
          onBlur={(e) => { (e.target as HTMLSelectElement).style.borderColor = errors.cls ? 'rgba(255,107,107,0.6)' : 'rgba(61,46,21,0.6)' }}
        >
          <option value="">{form.race ? 'Select your class...' : 'Select race first...'}</option>
          {availableClasses.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        {errors.cls && <p style={errorStyle}>{errors.cls}</p>}
      </div>
      <div>
        <label style={labelStyle}>Current Level</label>
        <input
          type="text" inputMode="numeric" pattern="[0-9]*" placeholder="e.g. 12"
          value={form.level} onChange={(e) => onChange({ ...form, level: e.target.value.replace(/[^0-9]/g, '') })}
          style={{ width: '100%', padding: '12px 16px', background: 'rgba(20,14,4,0.9)', border: `1px solid ${errors.level ? 'rgba(255,107,107,0.6)' : 'rgba(61,46,21,0.6)'}`, color: '#f0e6c8', fontFamily: 'var(--be-font-body)', fontSize: '1rem', borderRadius: 4, outline: 'none', boxSizing: 'border-box' }}
          onFocus={(e) => { (e.target as HTMLInputElement).style.borderColor = 'rgba(201,150,26,0.7)' }}
          onBlur={(e) => { (e.target as HTMLInputElement).style.borderColor = errors.level ? 'rgba(255,107,107,0.6)' : 'rgba(61,46,21,0.6)' }}
        />
        {errors.level && <p style={errorStyle}>{errors.level}</p>}
      </div>
      <button
        onClick={onSubmit}
        style={{ width: '100%', padding: '14px 0', backgroundColor: 'var(--be-gold)', color: '#0d0b07', border: 'none', borderRadius: 'var(--be-radius)', fontFamily: 'var(--be-font-display)', fontSize: '0.9rem', letterSpacing: '0.08em', cursor: 'pointer', marginTop: 4 }}
      >
        {submitLabel}
      </button>
    </div>
  )
}

function ghostBtn(label: string, onClick: () => void) {
  return (
    <button
      onClick={onClick}
      style={{ background: 'none', border: 'none', color: 'var(--be-gold-2)', fontFamily: 'var(--be-font-display)', fontSize: '0.75rem', letterSpacing: '0.1em', cursor: 'pointer', padding: '0 0 20px', display: 'block' }}
    >
      {label}
    </button>
  )
}

const WOW_NAME_REGEX = /^[A-Za-zÀ-ÖØ-öø-ÿÐðÞþÆæŒœÅåÄäÖöÜüÑñ]+$/

function validateWowName(name: string): string | null {
  if (!name || name.trim().length === 0) return 'Name is required.'
  if (name.length < 2) return 'Name must be at least 2 characters.'
  if (name.length > 12) return 'Name must be 12 characters or fewer.'
  if (!WOW_NAME_REGEX.test(name)) return 'Names can only contain letters. No numbers, spaces, or symbols.'
  return null
}

function validateForm(form: CharForm): CharErrors {
  const errs: CharErrors = {}
  const nameError = validateWowName(form.name.trim())
  if (nameError) errs.name = nameError
  const lastNameError = validateWowName(form.lastName.trim())
  if (lastNameError) errs.lastName = lastNameError
  if (!form.race) errs.race = 'Please select a race.'
  if (!form.cls) errs.cls = 'Please select a class.'
  const lvl = parseInt(form.level)
  if (!form.level.trim() || isNaN(lvl) || lvl < 1 || lvl > GUILD.maxLevel) errs.level = `Please enter a level between 1 and ${GUILD.maxLevel}`
  return errs
}

export default function OnboardingPage() {
  const [step, setStep] = useState<Step>('form')

  // Main character
  const [form, setForm]     = useState<CharForm>(emptyForm)
  const [errors, setErrors] = useState<CharErrors>({})
  const [mainChar, setMainChar] = useState<{ id: string; name: string; lastName: string; race: string; cls: string; level: number } | null>(null)

  // Alts
  const [addedAlts, setAddedAlts] = useState<AltEntry[]>([])
  const [altForm, setAltForm]     = useState<CharForm>(emptyForm)
  const [altErrors, setAltErrors] = useState<CharErrors>({})

  // Shared
  const [loading, setLoading]           = useState(false)
  const [error, setError]               = useState<string | null>(null)
  const [mainAlreadyClaimedHint, setMainAlreadyClaimedHint] = useState(false)
  const [hasExistingMain, setHasExistingMain] = useState(false)
  const [confirmRank, setConfirmRank] = useState('Fresh Recruit')
  const [confirmProfessions, setConfirmProfessions] = useState('To Be Determined')
  const [showContinue, setShowContinue] = useState(false)
  const [maleOnRight, setMaleOnRight]   = useState(true)

  const cinematicTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    if (step !== 'cinematic') return
    setShowContinue(false)
    cinematicTimer.current = setTimeout(() => setShowContinue(true), 3300)
    return () => { if (cinematicTimer.current) clearTimeout(cinematicTimer.current) }
  }, [step])

  useEffect(() => { setMaleOnRight(Math.random() > 0.5) }, [])

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const res = await fetch('/api/users/onboarding-state')
        const data = await res.json()
        if (cancelled || !res.ok) return
        if (data.has_completed_onboarding) {
          window.location.href = '/dashboard'
          return
        }
        if (data.claimed_character_id && data.main) {
          const m = data.main
          setHasExistingMain(true)
          setMainChar({
            id: m.id,
            name: m.name,
            lastName: m.last_name ?? '',
            race: m.race ?? '',
            cls: (m.class ?? '').toUpperCase(),
            level: m.level,
          })
          setAddedAlts(
            (data.alts ?? []).map((alt: { id: string; name: string; last_name: string | null; class: string }) => ({
              id: alt.id,
              name: alt.name,
              lastName: alt.last_name ?? '',
              class: (alt.class ?? '').toUpperCase(),
            }))
          )
          setStep('alts')
        }
      } catch (e) {
        console.error(e)
      }
    })()
    return () => { cancelled = true }
  }, [])

  async function handleFormSubmit() {
    const errs = validateForm(form)
    setErrors(errs)
    if (Object.keys(errs).length > 0) return
    setMainAlreadyClaimedHint(false)
    if (hasExistingMain) {
      setStep('alts')
      return
    }
    setConfirmRank('Fresh Recruit')
    setConfirmProfessions('To Be Determined')
    try {
      const params = new URLSearchParams({
        name: form.name.trim(),
        last_name: form.lastName.trim(),
      })
      const res = await fetch(`/api/characters/roster-match?${params}`)
      const data = await res.json()
      if (res.ok && data.onRoster) {
        if (data.rank_name) setConfirmRank(data.rank_name)
        if (data.professionsDisplay) setConfirmProfessions(data.professionsDisplay)
        else if ((data.professions ?? []).length > 0) setConfirmProfessions('To Be Determined')
      }
    } catch (e) {
      console.error(e)
    }
    setStep('confirm')
  }

  async function handleClaim() {
    setLoading(true); setError(null); setMainAlreadyClaimedHint(false)
    const res = await fetch('/api/characters/claim-new', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: form.name.trim(), last_name: form.lastName.trim(), race: form.race, class: form.cls.toUpperCase(), level: parseInt(form.level) }),
    })
    const data = await res.json()
    setLoading(false)
    if (data.alreadyClaimed && data.character) {
      setHasExistingMain(true)
      setMainChar({
        id: data.character.id,
        name: data.character.name,
        lastName: data.character.last_name ?? '',
        race: data.character.race ?? form.race,
        cls: (data.character.class ?? form.cls).toUpperCase(),
        level: data.character.level,
      })
      setStep('alts')
      return
    }
    if (!res.ok) {
      if (data.mainAlreadyClaimed) setMainAlreadyClaimedHint(true)
      setError(data.detail ? `${data.error}: ${data.detail} (${data.code})` : (data.error ?? 'Failed to create character'))
      return
    }
    setMainChar({ id: data.character.id, name: data.character.name, lastName: data.character.last_name, race: form.race, cls: form.cls.toUpperCase(), level: data.character.level })
    setStep('cinematic')
  }

  // Found their name on the imported guild roster → claim that row
  async function handleClaimFromRoster(pick: RosterPick, as: 'main' | 'alt') {
    setLoading(true); setError(null)
    const res = await fetch('/api/characters/claim-existing', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ character_id: pick.id, as }),
    })
    const data = await res.json()
    setLoading(false)
    if (!res.ok) { setError(data.error ?? 'Could not claim that character'); return }
    const c = data.character
    if (as === 'main') {
      setMainChar({ id: c.id, name: c.name, lastName: c.last_name ?? '', race: c.race ?? '', cls: (c.class ?? '').toUpperCase(), level: c.level })
      setStep('cinematic')
    } else {
      setAddedAlts((prev) => [...prev, { id: c.id, name: c.name, lastName: c.last_name ?? '', class: (c.class ?? '').toUpperCase() }])
      setStep('alts')
    }
  }

  async function handleFinish() {
    setLoading(true)
    try { await fetch('/api/users/complete-onboarding', { method: 'PATCH' }) } catch (e) { console.error(e) }
    finally { window.location.href = '/dashboard' }
  }

  function handleAltFormSubmit() {
    const errs = validateForm(altForm)
    setAltErrors(errs)
    if (Object.keys(errs).length > 0) return
    setStep('altConfirm')
  }

  async function handleAltClaim() {
    setLoading(true); setError(null)
    const res = await fetch('/api/characters/claim-alt', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: altForm.name.trim(), last_name: altForm.lastName.trim(), race: altForm.race, class: altForm.cls, level: parseInt(altForm.level) }),
    })
    const data = await res.json()
    setLoading(false)
    if (!res.ok) { setError(data.detail ? `${data.error}: ${data.detail}` : (data.error ?? 'Failed to create alt')); return }
    setAddedAlts((prev) => [...prev, { id: data.character.id, name: data.character.name, lastName: data.character.last_name, class: altForm.cls.toUpperCase() }])
    setAltForm(emptyForm); setStep('alts')
  }

  const newFormClassColor = CLASS_COLORS[form.cls.toUpperCase()] ?? '#888'
  const altFormClassColor = CLASS_COLORS[altForm.cls.toUpperCase()] ?? '#888'

  // ── CINEMATIC ──
  if (step === 'cinematic') {
    const art = getCharacterArt(mainChar?.race ?? null, mainChar?.cls ?? null)
    const leftFigure  = art ? (maleOnRight ? art.female : art.male)   : null
    const rightFigure = art ? (maleOnRight ? art.male   : art.female) : null
    const embers = Array.from({ length: 28 }, (_, i) => ({
      id: i, left: `${Math.random() * 100}%`, size: 3 + Math.random() * 2,
      delay: Math.random() * 6, duration: 6 + Math.random() * 6, emberX: `${(Math.random() - 0.5) * 120}px`,
    }))
    return (
      <div style={{ position: 'fixed', inset: 0, background: `radial-gradient(ellipse 60% 40% at 50% 30%, rgba(120, 70, 10, 0.15) 0%, transparent 70%), radial-gradient(ellipse at center, rgba(60, 35, 5, 0.95) 0%, rgba(30, 18, 3, 0.98) 45%, rgba(10, 7, 2, 1) 100%)`, overflow: 'hidden' }}>
        {embers.map((e) => (
          <span key={e.id} style={{ position: 'absolute', bottom: '-10px', left: e.left, width: e.size, height: e.size, borderRadius: '50%', backgroundColor: 'var(--be-gold)', boxShadow: '0 0 4px var(--be-gold)', animation: `be-ember-rise ${e.duration}s ease-in ${e.delay}s infinite`, ['--ember-x' as string]: e.emberX } as React.CSSProperties} />
        ))}
        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'center', width: '100%', minHeight: '100vh', position: 'relative' }}>

          <div className="figure-column figure-column-left">
            {leftFigure && (
              <div className="figure-container">
                <div className="layer-positioner">
                  <CharacterArtImg src={leftFigure} className="figure-ghost ghost-drift-left" />
                </div>
                <div className="layer-positioner">
                  <CharacterArtImg src={leftFigure} className="figure-echo echo-drift-left" />
                </div>
                <div className="layer-positioner">
                  <CharacterArtImg src={leftFigure} className="figure-hero" frameClassName="figure-hero-glow-wrap" />
                </div>
              </div>
            )}
          </div>

          <div className="oath-center-content" style={{ padding: '40px 20px', animation: 'be-sigil-rise 1.4s ease-out both', position: 'relative' }}>
          <div className="oath-reveal-stack">
          <div style={{ position: 'relative', width: 280, height: 280 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/guild-crest.png" alt="Guild Crest" style={{ width: '280px', height: '280px', borderRadius: '50%', objectFit: 'cover', border: '3px solid rgba(201,150,26,0.6)', boxShadow: '0 0 0 6px rgba(201,150,26,0.15), 0 0 40px rgba(26,255,110,0.4), 0 0 80px rgba(26,255,110,0.2)', opacity: 0, animation: 'be-stamp 1.4s cubic-bezier(0.22, 1, 0.36, 1) 0.4s both' }} />
            <div style={{ position: 'absolute', top: 0, left: 0, width: '280px', height: '280px', borderRadius: '50%', border: '2px solid rgba(201,150,26,0.8)', opacity: 0, animation: 'be-stamp-ring 0.8s ease-out 1.4s both', pointerEvents: 'none' }} />
          </div>
          <p style={{ fontFamily: 'var(--be-font-display)', fontSize: '1.4rem', letterSpacing: '0.25em', color: 'var(--be-portal)', textTransform: 'uppercase', margin: 0, opacity: 0, animation: 'be-fade-in 0.8s ease-out 1.8s both' }}>
            The Charter Is Signed
          </p>
          <p className="character-name oath-name" style={{ fontFamily: "'Cinzel Decorative', serif", fontSize: 'clamp(3rem, 6.5vw, 6rem)', color: 'var(--be-ink)', lineHeight: 1.05, margin: 0, opacity: 0, animation: 'be-fade-in 0.8s ease-out 2.1s both', textAlign: 'center', overflowWrap: 'anywhere' }}>
            {fullName(mainChar?.name, mainChar?.lastName)}
          </p>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, opacity: 0, animation: 'be-fade-in 0.6s ease-out 2.4s both' }}>
            <span style={{ display: 'inline-block', width: 16, height: 16, borderRadius: '50%', backgroundColor: CLASS_COLORS[mainChar?.cls ?? ''] ?? '#888' }} />
            <span style={{ fontFamily: 'var(--be-font-display)', fontSize: '1.2rem', color: 'var(--be-ink-2)', letterSpacing: '0.12em' }}>
              {mainChar?.cls} · FOUNDING MEMBER
            </span>
          </div>
          <p style={{ fontFamily: "'Spectral', serif", fontStyle: 'italic', color: 'var(--be-ink-3)', fontSize: '0.95rem', margin: 0, opacity: 0, animation: 'be-fade-in 0.6s ease-out 2.6s both' }}>
            Among the first to carry the Blades Edge banner into {GUILD.game}.
          </p>
          <div className="oath-button-slot">
            {showContinue && (
              <button
                onClick={() => setStep('alts')}
                className="oath-continue-btn"
                style={{ padding: '18px 48px', backgroundColor: 'var(--be-gold)', color: '#0d0b07', border: 'none', borderRadius: 'var(--be-radius)', fontFamily: 'var(--be-font-display)', fontSize: '1.1rem', letterSpacing: '0.1em', cursor: 'pointer', animation: 'be-fade-in 0.6s ease-out both', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              >
                Continue →
              </button>
            )}
          </div>
          </div>
          </div>

          <div className="figure-column figure-column-right">
            {rightFigure && (
              <div className="figure-container">
                <div className="layer-positioner">
                  <CharacterArtImg src={rightFigure} className="figure-ghost ghost-drift-right" />
                </div>
                <div className="layer-positioner">
                  <CharacterArtImg src={rightFigure} className="figure-echo echo-drift-right" />
                </div>
                <div className="layer-positioner">
                  <CharacterArtImg src={rightFigure} className="figure-hero" frameClassName="figure-hero-glow-wrap" />
                </div>
              </div>
            )}
          </div>

        </div>
      </div>
    )
  }

  // ── SHELL ──
  return (
    <div style={{ minHeight: '100vh', width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-start', paddingTop: 56, paddingBottom: 64, paddingLeft: 16, paddingRight: 16, background: "url('/images/home-hero-avatar-odys.webp') center/cover no-repeat fixed" }}>
      <div style={{ width: '100%', maxWidth: 560 }}>

        <div className="onboarding-crest-wrap" style={{ textAlign: 'center', marginBottom: -60, position: 'relative', zIndex: 2 }}>
          <div className="onboarding-guild-crest" style={{ display: 'inline-block', width: 120, height: 120, borderRadius: '50%', overflow: 'hidden', boxShadow: '0 0 0 2px rgba(201,150,26,0.4), 0 0 30px rgba(26,255,110,0.35), 0 0 60px rgba(26,255,110,0.15)', animation: 'be-aura-pulse 4.5s ease-in-out infinite' }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/guild-crest.png" alt="Blades Edge" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
          </div>
        </div>

        <div className="onboarding-panel" style={{ backgroundColor: 'rgba(10,8,5,0.88)', backdropFilter: 'blur(8px)', border: '1px solid rgba(201,150,26,0.25)', borderRadius: 12, padding: '72px 40px 40px', position: 'relative' }}>
          {error && (
            <div style={{ marginBottom: 16, padding: '10px 14px', backgroundColor: 'rgba(165,30,30,0.3)', border: '1px solid rgba(200,60,60,0.4)', borderRadius: 4, color: '#f87171', fontSize: 14, fontFamily: 'var(--be-font-ui)' }}>
              {error}
              {mainAlreadyClaimedHint && (
                <button
                  type="button"
                  onClick={() => { setError(null); setMainAlreadyClaimedHint(false); setStep('alts') }}
                  style={{ display: 'block', marginTop: 10, padding: '8px 12px', backgroundColor: 'var(--be-gold)', color: '#0d0b07', border: 'none', borderRadius: 4, fontFamily: 'var(--be-font-display)', fontSize: 12, letterSpacing: '0.06em', cursor: 'pointer', width: '100%' }}
                >
                  Go to add alts / finish onboarding →
                </button>
              )}
            </div>
          )}

          {/* ── FORM ── */}
          {step === 'form' && (
            <div>
              <StepHeader current={1} total={3} label="Claim Your Main" />
              <p style={{ fontFamily: 'var(--be-font-body)', fontStyle: 'italic', color: 'var(--be-ink-3)', fontSize: 15, marginBottom: 20, textAlign: 'center' }}>
                Declare the founding member who will carry your banner into {GUILD.game}.
              </p>
              <RosterFinder disabled={loading} onPick={(p) => handleClaimFromRoster(p, 'main')} />
              <CharFormFields form={form} errors={errors} onChange={setForm} onSubmit={handleFormSubmit} submitLabel="Continue →" />
            </div>
          )}

          {/* ── CONFIRM ── */}
          {step === 'confirm' && (
            <div>
              <StepHeader current={2} total={3} label="Is this correct?" />
              <div style={{ background: 'linear-gradient(135deg, var(--be-bg-1) 0%, var(--be-bg-2) 100%)', border: '1px solid var(--be-iron-3)', borderLeft: `4px solid ${newFormClassColor}`, borderRadius: 'var(--be-radius)', padding: 24, marginBottom: 20 }}>
                <p style={{ fontFamily: 'var(--be-font-display)', fontSize: 11, letterSpacing: '0.15em', color: newFormClassColor, marginBottom: 6 }}>{form.cls.toUpperCase()}</p>
                <h1 className="onboarding-char-name" style={{ fontFamily: 'var(--be-font-display)', fontSize: 48, color: 'var(--be-ink)', margin: '0 0 6px', lineHeight: 1 }}>
                  {form.name} <span style={{ color: 'var(--be-ink-3)', fontSize: '0.55em' }}>{form.lastName}</span>
                </h1>
                <p style={{ fontFamily: 'var(--be-font-body)', fontStyle: 'italic', color: 'var(--be-ink-3)', fontSize: 15, marginBottom: 16 }}>{form.race} · Level {form.level}</p>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px 20px' }}>
                  <div>
                    <p style={{ fontSize: 10, letterSpacing: '0.12em', color: 'var(--be-ink-4)', fontFamily: 'var(--be-font-display)', marginBottom: 2 }}>GUILD RANK</p>
                    <span style={{ display: 'inline-block', padding: '2px 8px', border: '1px solid var(--be-gold-3)', borderRadius: 2, fontSize: 13, color: 'var(--be-gold)', fontFamily: 'var(--be-font-display)' }}>{confirmRank}</span>
                  </div>
                  <div>
                    <p style={{ fontSize: 10, letterSpacing: '0.12em', color: 'var(--be-ink-4)', fontFamily: 'var(--be-font-display)', marginBottom: 2 }}>PROFESSIONS</p>
                    <p style={{ fontSize: 13, color: 'var(--be-ink-3)', fontFamily: 'var(--be-font-body)', fontStyle: 'italic' }}>{confirmProfessions}</p>
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 12, marginBottom: 16 }}>
                <button onClick={() => setStep('form')} style={{ flex: 1, padding: '12px 0', backgroundColor: 'transparent', border: '1px solid var(--be-iron-3)', borderRadius: 'var(--be-radius)', color: 'var(--be-iron-2)', fontFamily: 'var(--be-font-display)', fontSize: 13, cursor: 'pointer' }}>← Make Edits</button>
                <button onClick={handleClaim} disabled={loading} style={{ flex: 2, padding: '12px 0', backgroundColor: 'var(--be-gold)', color: '#0d0b07', border: 'none', borderRadius: 'var(--be-radius)', fontFamily: 'var(--be-font-display)', fontSize: 13, cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.5 : 1 }}>
                  {loading ? 'Signing…' : `Yes, sign the charter`}
                </button>
              </div>
              <p style={{ fontSize: 12, color: 'var(--be-ink-4)', fontFamily: 'var(--be-font-body)', fontStyle: 'italic', textAlign: 'center' }}>You&apos;ll be added to the guild roster as a founding recruit.</p>
            </div>
          )}

          {/* ── ALTS ── */}
          {step === 'alts' && (
            <div>
              <StepHeader current={3} total={3} label="Add your alts" />
              {hasExistingMain && mainChar && (
                <p style={{ fontFamily: 'var(--be-font-body)', fontSize: 15, textAlign: 'center', marginBottom: 16, color: 'var(--be-gold)', lineHeight: 1.5 }}>
                  Your main, {fullName(mainChar.name, mainChar.lastName)}, is already claimed. Add any alts below or click Done to head into the Guild Hall.
                </p>
              )}
              <p style={{ fontFamily: 'var(--be-font-body)', color: 'var(--be-ink-3)', fontSize: 15, textAlign: 'center', marginBottom: 6 }}>
                Rolling other characters for {GUILD.game}? Add them here.
              </p>
              <p style={{ fontSize: 12, color: 'var(--be-ink-4)', fontFamily: 'var(--be-font-body)', fontStyle: 'italic', textAlign: 'center', marginBottom: 20 }}>
                You can come back and add more anytime.
              </p>
              {addedAlts.length > 0 && (
                <div style={{ marginBottom: 16 }}>
                  {addedAlts.map((alt) => {
                    const color = CLASS_COLORS[alt.class] ?? '#888'
                    return (
                      <div key={alt.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 0', borderBottom: '1px solid rgba(61,46,21,0.4)' }}>
                        <span style={{ width: 4, height: 24, backgroundColor: color, borderRadius: 2, flexShrink: 0 }} />
                        <span style={{ fontFamily: 'var(--be-font-display)', fontSize: '1rem', color: 'var(--be-gold)', flex: 1 }}>{alt.name} <span style={{ color: 'var(--be-ink-4)', fontSize: '0.85em' }}>{alt.lastName}</span></span>
                        <span style={{ fontFamily: 'var(--be-font-body)', fontSize: '0.85rem', color, flexShrink: 0 }}>
                          {alt.class.charAt(0) + alt.class.slice(1).toLowerCase().replace('_', ' ')}
                        </span>
                      </div>
                    )
                  })}
                </div>
              )}
              <button
                onClick={() => { setAltForm(emptyForm); setAltErrors({}); setStep('altForm') }}
                style={{ width: '100%', padding: '12px 0', marginBottom: 12, backgroundColor: 'transparent', border: '1px solid rgba(201,150,26,0.4)', borderRadius: 6, color: 'var(--be-gold)', fontFamily: 'var(--be-font-display)', fontSize: '0.85rem', letterSpacing: '0.05em', cursor: 'pointer' }}
                onMouseEnter={(e) => { ;(e.currentTarget as HTMLElement).style.backgroundColor = 'rgba(201,150,26,0.08)'; (e.currentTarget as HTMLElement).style.borderColor = 'rgba(201,150,26,0.7)' }}
                onMouseLeave={(e) => { ;(e.currentTarget as HTMLElement).style.backgroundColor = 'transparent'; (e.currentTarget as HTMLElement).style.borderColor = 'rgba(201,150,26,0.4)' }}
              >
                + Add an Alt
              </button>
              <button onClick={handleFinish} disabled={loading} style={{ width: '100%', padding: '14px 0', backgroundColor: 'var(--be-gold)', color: '#0d0b07', border: 'none', borderRadius: 'var(--be-radius)', fontFamily: 'var(--be-font-display)', fontSize: '0.9rem', letterSpacing: '0.08em', cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.5 : 1 }}>
                {loading ? 'Entering the Hall…' : 'Done, take me to the Hall →'}
              </button>
            </div>
          )}

          {/* ── ALT FORM ── */}
          {step === 'altForm' && (
            <div>
              {ghostBtn('← Back to alts', () => setStep('alts'))}
              <h2 style={{ fontFamily: 'var(--be-font-display)', fontSize: 22, color: 'var(--be-ink)', margin: '0 0 20px', textAlign: 'center' }}>Add an alt</h2>
              <RosterFinder disabled={loading} pickLabel="Add as alt" onPick={(p) => handleClaimFromRoster(p, 'alt')} />
              <CharFormFields form={altForm} errors={altErrors} onChange={setAltForm} onSubmit={handleAltFormSubmit} submitLabel="Continue →" />
            </div>
          )}

          {/* ── ALT CONFIRM ── */}
          {step === 'altConfirm' && (
            <div>
              {ghostBtn('← Make Edits', () => setStep('altForm'))}
              <h2 style={{ fontFamily: 'var(--be-font-display)', fontSize: 22, color: 'var(--be-ink)', margin: '0 0 16px', textAlign: 'center' }}>Add this alt?</h2>
              <div style={{ background: 'linear-gradient(135deg, var(--be-bg-1) 0%, var(--be-bg-2) 100%)', border: '1px solid var(--be-iron-3)', borderLeft: `4px solid ${altFormClassColor}`, borderRadius: 'var(--be-radius)', padding: 24, marginBottom: 20 }}>
                <p style={{ fontFamily: 'var(--be-font-display)', fontSize: 11, letterSpacing: '0.15em', color: altFormClassColor, marginBottom: 6 }}>{altForm.cls.toUpperCase()}</p>
                <h1 className="onboarding-char-name" style={{ fontFamily: 'var(--be-font-display)', fontSize: 40, color: 'var(--be-ink)', margin: '0 0 6px', lineHeight: 1 }}>
                  {altForm.name} <span style={{ color: 'var(--be-ink-3)', fontSize: '0.6em' }}>{altForm.lastName}</span>
                </h1>
                <p style={{ fontFamily: 'var(--be-font-body)', fontStyle: 'italic', color: 'var(--be-ink-3)', fontSize: 15 }}>Level {altForm.level} · {altForm.race} · Fresh Recruit</p>
              </div>
              <div style={{ display: 'flex', gap: 12 }}>
                <button onClick={() => setStep('altForm')} style={{ flex: 1, padding: '12px 0', backgroundColor: 'transparent', border: '1px solid var(--be-iron-3)', borderRadius: 'var(--be-radius)', color: 'var(--be-iron-2)', fontFamily: 'var(--be-font-display)', fontSize: 13, cursor: 'pointer' }}>← Make Edits</button>
                <button onClick={handleAltClaim} disabled={loading} style={{ flex: 2, padding: '12px 0', backgroundColor: 'var(--be-gold)', color: '#0d0b07', border: 'none', borderRadius: 'var(--be-radius)', fontFamily: 'var(--be-font-display)', fontSize: 13, cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.5 : 1 }}>
                  {loading ? 'Adding…' : `Yes, add ${altForm.name}`}
                </button>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  )
}
