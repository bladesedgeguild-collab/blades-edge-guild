import { Metadata } from 'next'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { EventSuggestionBox } from '@/components/events/EventSuggestionBox'
import { OfficerSantaTable, OfficerSecretSantaDrawPanel } from '@/components/events/OfficerEventsPanels'
import {
  OfficerSecretSantaReferencePanel,
  type OfficerSecretSantaAssignment,
} from '@/components/events/OfficerSecretSantaReferencePanel'
import { SecretSantaMemberRoster } from '@/components/events/SecretSantaMemberRoster'
import { SecretSantaSignupForm, type MySantaSignup } from '@/components/events/SecretSantaSignupForm'
import {
  countSecretSantaSignups,
  fetchMemberSecretSantaRoster,
  fetchOfficerSecretSantaRows,
  type OfficerSantaRow,
} from '@/lib/events-data'

export const dynamic = 'force-dynamic'
import { isOfficerRole } from '@/lib/officer'
import { isSecretSantaSignupOpen, isUsersActiveCharacter, type ActiveCharacterRow } from '@/lib/secret-santa'
import { GuildWatermark } from '@/components/landing/GuildWatermark'
import { SECRET_SANTA_EVENT_BANNER, SECRET_SANTA_EVENT_OVERLAY_GRADIENT } from '@/lib/guild-scenes'
import '../events.css'

export const metadata: Metadata = {
  title: 'Secret Santa | Blades Edge',
  description: 'Sign up for the guildie Secret Santa gift exchange.',
}

const DETAILS_PARAGRAPH =
  "Sign up your main, and add a few alts if you're feeling extra jolly. Mains get matched first, and alts fill odd numbers. You'll never be paired with your own alts, and we'll let you know if your alts aren't needed. Sign-ups close Sunday, December 20 at noon server time. Right after that, we'll draw names and mail everyone in game who they are Secret Santa for."

const NOTE_PARAGRAPH =
  'Note: Keep it cozy. Aim for 2 gold or less, 5 gold tops. Thoughtful beats pricey. If we end up with an odd number, the officers will cover the extra gift.'

export default async function SecretSantaPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const signupOpen = isSecretSantaSignupOpen()
  const signupCount = await countSecretSantaSignups()

  let isOfficer = false
  let mySignups: MySantaSignup[] = []
  let characters: ActiveCharacterRow[] = []

  if (user) {
    const { data: profile } = await supabase.from('users').select('role').eq('id', user.id).single()
    isOfficer = isOfficerRole(profile?.role)

    const { data: signups } = await supabase
      .from('secret_santa_signups')
      .select('id, character_id, spec, gift_wish, gift_ranking')
      .eq('user_id', user.id)

    mySignups = (signups ?? []) as MySantaSignup[]

    const admin = createAdminClient()
    const { data: chars } = await admin
      .from('characters')
      .select('id, name, last_name, class, is_main, claimed_by, user_id, left_guild_at, hide_from_roster')
      .or(`claimed_by.eq.${user.id},user_id.eq.${user.id}`)

    characters = (chars ?? [])
      .filter((c) => isUsersActiveCharacter(c, user.id))
      .map((c) => ({
        id: c.id,
        name: c.name,
        last_name: c.last_name,
        class: c.class,
        is_main: c.is_main,
      }))
  }

  const memberRoster = user ? await fetchMemberSecretSantaRoster() : []
  let officerRows: OfficerSantaRow[] = []
  let assignments: OfficerSecretSantaAssignment[] = []

  if (isOfficer) {
    officerRows = await fetchOfficerSecretSantaRows()
    try {
      const { data, error } = await supabase
        .from('secret_santa_assignments')
        .select(
          'id, event_year, queue_order, giver_name, recipient_name, recipient_spec, mail_subject, mail_body, coordination_note, is_self',
        )
        .eq('event_year', 2026)
        .order('queue_order', { ascending: true })

      assignments = !error && data ? (data as OfficerSecretSantaAssignment[]) : []
    } catch {
      assignments = []
    }
  }

  return (
    <div className="events-page">
      <GuildWatermark place="dungeons" />
      <div className="events-page-inner page-container secret-santa-page">
        <section className="secret-santa-hero" aria-label="Secret Santa event details">
          <div
            className="secret-santa-hero-art"
            aria-hidden
            style={{ backgroundImage: `url('${SECRET_SANTA_EVENT_BANNER.src}')` }}
          />
          <div
            className="secret-santa-hero-fade"
            aria-hidden
            style={{ background: SECRET_SANTA_EVENT_OVERLAY_GRADIENT }}
          />
          <div className="secret-santa-hero-content">
            <header>
              <p className="events-eyebrow">Winter Veil · Guild event</p>
              <h1>Guildie Secret Santa Gift Exchange</h1>
            </header>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 16,
                padding: '12px 22px',
                border: '1px solid rgba(232,184,56,0.45)',
                background: 'rgba(201,150,26,0.12)',
                borderRadius: 6,
                marginBottom: 16,
              }}
              aria-label={`${signupCount} signed up so far`}
            >
              <span
                style={{
                  fontFamily: 'var(--be-font-display)',
                  fontSize: '3rem',
                  lineHeight: 1,
                  fontWeight: 700,
                  color: '#f5c84c',
                  textShadow: '0 2px 16px rgba(232,184,56,0.35)',
                }}
              >
                {signupCount}
              </span>
              <span
                style={{
                  fontFamily: 'var(--be-font-display)',
                  fontSize: '0.9rem',
                  letterSpacing: '0.14em',
                  textTransform: 'uppercase',
                  color: '#f0e6c8',
                  lineHeight: 1.25,
                }}
              >
                Signed up so far
              </span>
            </div>
            <ul className="secret-santa-facts">
              <li><strong>When:</strong> Tuesday, December 22, 2026</li>
              <li><strong>Time:</strong> 6 PM server time</li>
              <li><strong>Where:</strong> Ironforge, between the Auction House and the Bank</li>
              <li><strong>What:</strong> Swap gifts with your guildies</li>
            </ul>
            <p className="secret-santa-details-label">Details:</p>
            <p className="events-lead">{DETAILS_PARAGRAPH}</p>
            <p className="events-lead secret-santa-note">{NOTE_PARAGRAPH}</p>
          </div>
        </section>

        <section className="secret-santa-columns">
          <div className="secret-santa-signup-panel events-panel">
            <h2 className="secret-santa-col-title">Your sign-ups</h2>
            <SecretSantaSignupForm
              characters={characters}
              existing={mySignups}
              signupOpen={signupOpen}
              isLoggedIn={!!user}
            />
          </div>

          <div className="secret-santa-roster-panel events-panel">
            <h2 className="secret-santa-col-title">
              Signed up so far ({signupCount})
            </h2>
            {user ? (
              <SecretSantaMemberRoster rows={memberRoster} />
            ) : (
              <p className="events-lead" style={{ margin: 0 }}>
                <a href="/login" style={{ color: 'var(--be-gold)' }}>Log in</a>
                {' '}
                to see the full sign-up roster.
              </p>
            )}
          </div>
        </section>

        {isOfficer && (
          <section className="events-officer-block" aria-label="Officer Secret Santa roster">
            <h2 className="secret-santa-col-title" style={{ marginBottom: 14 }}>
              Full sign-up roster (officers)
            </h2>
            <OfficerSantaTable rows={officerRows} />
            {assignments.length > 0 && (
              <OfficerSecretSantaReferencePanel assignments={assignments} />
            )}
            {assignments.length > 0 ? (
              <details
                style={{
                  marginTop: 8,
                  border: '1px solid rgba(201,150,26,0.35)',
                  borderRadius: 4,
                  background: 'rgba(10,8,5,0.35)',
                  padding: '10px 14px',
                }}
              >
                <summary
                  style={{
                    cursor: 'pointer',
                    fontFamily: 'var(--be-font-display)',
                    fontSize: '0.85rem',
                    letterSpacing: '0.06em',
                    color: 'var(--be-gold)',
                  }}
                >
                  Show Randomizer / Draw Tool
                </summary>
                <OfficerSecretSantaDrawPanel rows={officerRows} />
              </details>
            ) : (
              <OfficerSecretSantaDrawPanel rows={officerRows} />
            )}
          </section>
        )}

        <EventSuggestionBox hasEvents isLoggedIn={!!user} />
      </div>
    </div>
  )
}