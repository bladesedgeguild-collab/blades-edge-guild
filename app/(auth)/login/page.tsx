'use client'

import { createClient } from '@/lib/supabase/client'
import { GUILD_BANNER, GUILD_SCENES } from '@/lib/guild-scenes'
import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useRef, useState } from 'react'

const DiscordIcon = () => (
  <svg width="20" height="20" viewBox="0 0 71 55" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M60.1045 4.8978C55.5792 2.8214 50.7265 1.2916 45.6527 0.41542C45.5603 0.39851 45.468 0.44077 45.4204 0.52529C44.7963 1.6353 44.105 3.0834 43.6209 4.2216C38.1637 3.4046 32.7345 3.4046 27.3892 4.2216C26.905 3.0581 26.1886 1.6353 25.5617 0.52529C25.5141 0.44359 25.4218 0.40133 25.3294 0.41542C20.2584 1.2888 15.4057 2.8186 10.8776 4.8978C10.8384 4.9147 10.8048 4.9429 10.7825 4.9795C1.57795 18.7309 -0.943561 32.1443 0.293408 45.3914C0.299005 45.4562 0.335386 45.5182 0.385761 45.5576C6.45866 50.0174 12.3413 52.7249 18.1147 54.5195C18.2071 54.5477 18.305 54.5139 18.3638 54.4378C19.7295 52.5728 20.9469 50.6063 21.9907 48.5383C22.0523 48.4172 21.9935 48.2735 21.8676 48.2256C19.9366 47.4931 18.0979 46.6 16.3292 45.5858C16.1893 45.5041 16.1781 45.304 16.3068 45.2082C16.679 44.9293 17.0513 44.6391 17.4067 44.3461C17.471 44.2926 17.5606 44.2813 17.6362 44.3151C29.2558 49.6202 41.8354 49.6202 53.3179 44.3151C53.3935 44.2785 53.4831 44.2898 53.5502 44.3433C53.9057 44.6363 54.2779 44.9293 54.6529 45.2082C54.7816 45.304 54.7732 45.5041 54.6333 45.5858C52.8646 46.6197 51.0259 47.4931 49.0921 48.2228C48.9662 48.2707 48.9102 48.4172 48.9718 48.5383C50.038 50.6034 51.2554 52.5699 52.5959 54.435C52.6519 54.5139 52.7526 54.5477 52.845 54.5195C58.6464 52.7249 64.529 50.0174 70.6019 45.5576C70.6551 45.5182 70.6887 45.459 70.6943 45.3942C72.1747 30.0791 68.2147 16.7757 60.1968 4.9823C60.1772 4.9429 60.1437 4.9147 60.1045 4.8978Z" fill="white" />
  </svg>
)

function humanizeError(msg: string): string {
  if (msg.includes('Invalid login credentials')) return 'Wrong email or password.'
  if (msg.includes('Email not confirmed')) return 'Please confirm your email before signing in.'
  if (msg.includes('User already registered')) return 'An account with this email already exists. Try signing in.'
  if (msg.includes('Password should be')) return 'Password must be at least 6 characters.'
  return msg
}

const GOLD_GLOW = '0 0 0 2px rgba(232, 184, 56, 0.35), 0 0 12px rgba(232, 184, 56, 0.22)'

const fieldPromptBannerStyle = {
  border: '1px solid rgba(232, 184, 56, 0.55)',
  background: 'rgba(201, 150, 26, 0.14)',
  color: '#f5d061',
} as const

function LoginCard() {
  const params = useSearchParams()
  const router = useRouter()
  const oauthError = params.get('error')

  const emailRef = useRef<HTMLInputElement>(null)
  const passwordRef = useRef<HTMLInputElement>(null)

  const [mode, setMode] = useState<'main' | 'forgot'>('main')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [authError, setAuthError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [resetSent, setResetSent] = useState(false)
  const [missingEmail, setMissingEmail] = useState(false)
  const [missingPassword, setMissingPassword] = useState(false)
  const [fieldPrompt, setFieldPrompt] = useState<string | null>(null)
  const [hintContext, setHintContext] = useState<'create' | 'signin'>('signin')

  function clearFieldValidation() {
    setMissingEmail(false)
    setMissingPassword(false)
    setFieldPrompt(null)
  }

  function enterForgotMode() {
    setMode('forgot')
    setAuthError(null)
    clearFieldValidation()
  }

  async function handleDiscordLogin() {
    const supabase = createClient()
    await supabase.auth.signInWithOAuth({
      provider: 'discord',
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    })
  }

  async function afterEmailAuth() {
    await fetch('/api/auth/sync-user', { method: 'POST' })
    router.push('/dashboard')
    router.refresh()
  }

  async function handleSignIn() {
    const needsEmail = !email.trim()
    const needsPassword = !password
    if (needsEmail || needsPassword) {
      setAuthError(null)
      setHintContext('signin')
      setMissingEmail(needsEmail)
      setMissingPassword(needsPassword)
      if (needsEmail && needsPassword) {
        setFieldPrompt('Enter your email and password above to sign in.')
      } else if (needsEmail) {
        setFieldPrompt('Enter your email address above to sign in.')
      } else {
        setFieldPrompt('Enter your password above to sign in.')
      }
      if (needsEmail) emailRef.current?.focus()
      else passwordRef.current?.focus()
      return
    }
    setAuthError(null)
    clearFieldValidation()
    setLoading(true)
    const supabase = createClient()
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    setLoading(false)
    if (error) { setAuthError(humanizeError(error.message)); return }
    await afterEmailAuth()
  }

  async function handleCreateAccount() {
    const needsEmail = !email.trim()
    const needsPassword = !password
    if (needsEmail || needsPassword) {
      setAuthError(null)
      setHintContext('create')
      setMissingEmail(needsEmail)
      setMissingPassword(needsPassword)
      if (needsEmail && needsPassword) {
        setFieldPrompt(
          "You're already in the right place — enter the email and password you want to use for your new account above and click Create account again, or create your account with Discord using the button above.",
        )
      } else if (needsEmail) {
        setFieldPrompt(
          'Enter the email address you want to use for your new account above and click Create account again, or create your account with Discord using the button above.',
        )
      } else {
        setFieldPrompt(
          'Enter the password you want to use for your new account above and click Create account again, or create your account with Discord using the button above.',
        )
      }
      if (needsEmail) emailRef.current?.focus()
      else passwordRef.current?.focus()
      return
    }
    setAuthError(null)
    clearFieldValidation()
    setLoading(true)
    const supabase = createClient()
    const { error } = await supabase.auth.signUp({ email, password })
    setLoading(false)
    if (error) { setAuthError(humanizeError(error.message)); return }
    await afterEmailAuth()
  }

  async function handleForgotPassword() {
    if (!email) { setAuthError('Enter your email first.'); return }
    setAuthError(null)
    setLoading(true)
    const supabase = createClient()
    await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/reset`,
    })
    setLoading(false)
    setResetSent(true)
  }

  const inputClass = 'w-full px-3 py-2 rounded-md text-sm outline-none focus:ring-1 focus:ring-[#c9961a]'
  const inputStyle = {
    backgroundColor: '#241a0e',
    border: '1px solid #3d2e15',
    color: '#f0e6c8',
    fontFamily: "'Crimson Pro', serif",
  }
  const goldFieldStyle = {
    border: '1px solid #e8b838',
    boxShadow: GOLD_GLOW,
  }
  const fieldHintStyle = {
    fontFamily: "'Crimson Pro', serif",
    color: '#e8b838',
    fontSize: '0.75rem',
  }

  const emailHint =
    hintContext === 'create' ? 'Enter the email you want to use' : 'Enter your email'
  const passwordHint =
    hintContext === 'create' ? 'Choose a password for your new account' : 'Enter your password'

  return (
    <div
      className="w-full rounded-xl border p-8 flex flex-col items-center gap-5"
      style={{
        backgroundColor: 'rgba(26,18,8,0.92)',
        borderColor: '#3d2e15',
        boxShadow: '0 0 40px rgba(201,150,26,0.12), 0 0 0 1px #3d2e15',
      }}
    >
      <div className="text-center">
        <h1
          className="text-2xl font-bold mb-1"
          style={{ fontFamily: "'Cinzel Decorative', serif", color: '#c9961a', textWrap: 'balance', lineHeight: 1.25 }}
        >
          Welcome to Blades Edge
        </h1>
        <p
          className="text-sm italic"
          style={{ fontFamily: "'Crimson Pro', serif", color: '#8a7a5a' }}
        >
          Log in to sign the Founding Charter
        </p>
      </div>

      {oauthError === 'auth_failed' && (
        <p className="text-sm text-red-400 text-center">Authentication failed. Please try again.</p>
      )}

      {mode === 'main' ? (
        <>
          {/* Discord */}
          <button
            onClick={handleDiscordLogin}
            className="w-full flex items-center justify-center gap-3 py-3 px-6 rounded-md font-semibold text-white transition-all duration-200 hover:opacity-90 hover:scale-[1.02]"
            style={{ backgroundColor: '#5865F2', fontFamily: "'Cinzel', serif" }}
          >
            <DiscordIcon />
            Continue with Discord
          </button>

          {/* Divider */}
          <div className="w-full flex items-center gap-3">
            <div className="flex-1 h-px" style={{ backgroundColor: '#3d2e15' }} />
            <span className="text-xs" style={{ color: '#8a7a5a' }}>or</span>
            <div className="flex-1 h-px" style={{ backgroundColor: '#3d2e15' }} />
          </div>

          {/* Email/password */}
          <div className="w-full flex flex-col gap-3">
            {authError && (
              <p className="text-sm text-red-400 text-center">{authError}</p>
            )}
            <div className="flex flex-col gap-1">
              <input
                ref={emailRef}
                type="email"
                placeholder="Email"
                value={email}
                onChange={(e) => {
                  const v = e.target.value
                  setEmail(v)
                  if (v.trim()) {
                    setMissingEmail(false)
                    if (password) setFieldPrompt(null)
                  }
                }}
                className={inputClass}
                style={{ ...inputStyle, ...(missingEmail ? goldFieldStyle : {}) }}
              />
              {missingEmail && (
                <p style={fieldHintStyle}>{emailHint}</p>
              )}
            </div>
            <div className="flex flex-col gap-1">
              <input
                ref={passwordRef}
                type="password"
                placeholder="Password"
                value={password}
                onChange={(e) => {
                  const v = e.target.value
                  setPassword(v)
                  if (v) {
                    setMissingPassword(false)
                    if (email.trim()) setFieldPrompt(null)
                  }
                }}
                onKeyDown={(e) => e.key === 'Enter' && handleSignIn()}
                className={inputClass}
                style={{ ...inputStyle, ...(missingPassword ? goldFieldStyle : {}) }}
              />
              {missingPassword && (
                <p style={fieldHintStyle}>{passwordHint}</p>
              )}
            </div>
            {fieldPrompt && (
              <p
                className="text-sm text-center rounded-md px-3 py-2"
                style={{ ...fieldPromptBannerStyle, fontFamily: "'Crimson Pro', serif" }}
              >
                {fieldPrompt}
              </p>
            )}
            <div className="flex gap-2">
              <button
                onClick={handleSignIn}
                disabled={loading}
                className="flex-1 py-2 rounded-md text-sm font-semibold transition-all hover:opacity-90 disabled:opacity-50"
                style={{ backgroundColor: '#c9961a', color: '#0d0b07', fontFamily: "'Cinzel', serif" }}
              >
                Sign In
              </button>
              <button
                onClick={handleCreateAccount}
                disabled={loading}
                className="flex-1 py-2 rounded-md text-sm font-semibold transition-all hover:opacity-90 disabled:opacity-50"
                style={{ backgroundColor: '#241a0e', color: '#8a7a5a', border: '1px solid #3d2e15', fontFamily: "'Cinzel', serif" }}
              >
                Create Account
              </button>
            </div>
            <button
              onClick={enterForgotMode}
              className="text-xs text-center hover:text-white transition-colors"
              style={{ fontFamily: "'Crimson Pro', serif", color: '#8a7a5a' }}
            >
              Forgot password?
            </button>
          </div>
        </>
      ) : (
        <div className="w-full flex flex-col gap-3">
          <p
            className="text-sm text-center"
            style={{ fontFamily: "'Crimson Pro', serif", color: '#8a7a5a' }}
          >
            {resetSent
              ? 'Check your email for a reset link.'
              : 'Enter your email to receive a reset link.'}
          </p>
          {!resetSent && (
            <>
              {authError && <p className="text-sm text-red-400 text-center">{authError}</p>}
              <input
                type="email"
                placeholder="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputClass}
                style={inputStyle}
              />
              <button
                onClick={handleForgotPassword}
                disabled={loading}
                className="w-full py-2 rounded-md text-sm font-semibold transition-all hover:opacity-90 disabled:opacity-50"
                style={{ backgroundColor: '#c9961a', color: '#0d0b07', fontFamily: "'Cinzel', serif" }}
              >
                {loading ? 'Sending…' : 'Send reset link'}
              </button>
            </>
          )}
          <button
            onClick={() => { setMode('main'); setResetSent(false); setAuthError(null); clearFieldValidation() }}
            className="text-xs text-center hover:text-white transition-colors"
            style={{ fontFamily: "'Crimson Pro', serif", color: '#8a7a5a' }}
          >
            Back to login
          </button>
        </div>
      )}
    </div>
  )
}

export default function LoginPage() {
  return (
    <div
      className="min-h-screen flex flex-col px-4 py-8"
      style={{
        backgroundColor: '#0d0b07',
        backgroundImage: `linear-gradient(rgba(13,11,7,0.78), rgba(13,11,7,0.86)), url('${GUILD_SCENES.campfire.src}')`,
        backgroundSize: 'cover',
        backgroundPosition: GUILD_SCENES.campfire.position,
      }}
    >
      <div className="m-auto flex w-full max-w-md flex-col items-center gap-5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={GUILD_BANNER.src}
          width={GUILD_BANNER.width}
          height={GUILD_BANNER.height}
          alt={GUILD_BANNER.alt}
          style={{ width: '100%', height: 'auto', borderRadius: 8 }}
        />
        <Suspense>
          <LoginCard />
        </Suspense>
      </div>
    </div>
  )
}