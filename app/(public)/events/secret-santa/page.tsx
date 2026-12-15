import { Metadata } from 'next'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { EventSuggestionBox } from '@/components/events/EventSuggestionBox'
import { OfficerSantaTable } from '@/components/events/OfficerEventsPanels'
import { SecretSantaSignupForm, type MySantaSignup } from '@/components/events/SecretSantaSignupForm'
import { fetchOfficerSecretSantaRows, fetchPublicSecretSantaSignups } from '@/lib/events-data'
import { isOfficerRole } from '@/lib/officer'
import { isSecretSantaSignupOpen, isUsersActiveCharacter, type ActiveCharacterRow } from '@/lib/secret-santa'
import { GuildWatermark } from '@/components/landing/GuildWatermark'
import '../events.css'

export const metadata: Metadata = {
  title: 'Secret Santa | Blades Edge',
  description: 'Sign up for the guildie Secret Santa gift exchange.',
}

const BODY_COPY =
  "Swap gifts with your guildies! Sign up your main, and add a few alts if you're feeling extra jolly. Mains get matched first, and alts only join in if we need them to even out the numbers. You'll never be paired with your own alts, and we'll let you know if any of yours sit this one out. Sign-ups close Sunday, Dec 20 at noon server time. Right after that we'll draw names and mail everyone their Secret Santa in game. Then meet us Tuesday, Dec 22 at 6 PM server time in Ironforge, between the Auction House and the Bank. Keep it cozy: aim for 2 gold or less, 5 gold tops. Thoughtful beats pricey! If we end up with an odd number, the officers will cover the extra gift."

export default async function SecretSantaPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const signupOpen = isSecretSantaSignupOpen()

  let isOfficer = false
  let mySignups: MySantaSignup[] = []
  let characters: ActiveCharacterRow[] = []

  if (user) {
    const { data: profile } = await supabase.from('users').select('role').eq('id', user.id).single()
    isOfficer = isOfficerRole(profile?.role)

    const { data: signups } = await supabase
      .from('secret_santa_signups')
      .select('id, character_id, spec, gift_wish')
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

  const publicList = await fetchPublicSecretSantaSignups()
  const officerRows = isOfficer ? await fetchOfficerSecretSantaRows() : []

  return (
    <div className="events-page">
      <GuildWatermark place="dungeons" />
      <div className="events-page-inner">
        <header>
          <p className="events-eyebrow">Winter Veil · Guild event</p>
          <h1>Guildie Secret Santa Gift Exchange</h1>
          <p className="events-lead" style={{ marginBottom: '0.75rem' }}>
            Tuesday, Dec 22, 2026 at 6 PM server time, Ironforge, between the Auction House and the Bank.
          </p>
          <p className="events-lead">{BODY_COPY}</p>
        </header>

        <SecretSantaSignupForm
          characters={characters}
          existing={mySignups}
          signupOpen={signupOpen}
          isLoggedIn={!!user}
        />

        <section className="events-panel" style={{ padding: '24px 28px' }}>
          <h2
            style={{
              fontFamily: 'var(--be-font-display)',
              fontSize: '0.85rem',
              letterSpacing: '0.1em',
              textTransform: 'uppercase',
              color: 'var(--be-gold)',
              margin: '0 0 16px',
            }}
          >
            Signed up so far ({publicList.length})
          </h2>
          {publicList.length === 0 ? (
            <p style={{ margin: 0, fontFamily: "'Spectral', serif", color: 'var(--be-muted)' }}>
              Be the first guildie on the list — sign up above.
            </p>
          ) : (
            <ul className="events-public-list">
              {publicList.map((row, i) => (
                <li key={`${row.name}-${i}`}>
                  <span style={{ color: row.classColor }}>{row.name}</span>
                  <span style={{ color: 'var(--be-muted)' }}>· {row.class}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {isOfficer && (
          <section className="events-officer-block" aria-label="Officer Secret Santa roster">
            <h2
              style={{
                fontFamily: 'var(--be-font-display)',
                fontSize: '0.85rem',
                letterSpacing: '0.1em',
                textTransform: 'uppercase',
                color: 'var(--be-gold)',
                margin: '0 0 14px',
              }}
            >
              Full sign-up roster (officers)
            </h2>
            <OfficerSantaTable rows={officerRows} />
          </section>
        )}

        <EventSuggestionBox hasEvents isLoggedIn={!!user} />
      </div>
    </div>
  )
}