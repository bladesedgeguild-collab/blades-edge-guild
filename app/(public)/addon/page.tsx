import type { Metadata } from 'next'
import { GuildWatermark } from '@/components/landing/GuildWatermark'
import { GUILD } from '@/lib/guild-config'
import { AddonWalkthrough, type WalkthroughShot } from './AddonWalkthrough'
import './addon.css'

const DOWNLOAD_HREF = '/downloads/BladesEdge-0.9.3.zip'
const DOWNLOAD_NAME = 'BladesEdge-0.9.3.zip'

export const metadata: Metadata = {
  title: 'Blades Edge LFG Add-on | Blades Edge',
  description:
    'Early guild preview of the Blades Edge in-game add-on. Download v0.9.3, install it, and help us test finding each other for dungeons, quests, and PvP.',
}

const SHOTS: WalkthroughShot[] = [
  {
    src: '/images/addon/guild-board.png',
    title: 'Guild Board',
    caption:
      'See every active guild dungeon, quest, and PvP group at a glance, who is already in, and which roles are still open for someone to fill.',
    alt: 'Blades Edge Guild Board showing active dungeon, quest, and PvP requests with role icons.',
  },
  {
    src: '/images/addon/my-roster.png',
    title: 'My Roster',
    caption:
      'Set your usual role for each character, silence alerts on bank alts, and link multiple accounts so your offline alts can match groups too when you are away.',
    alt: 'My Roster listing characters across accounts with professions, usual roles, and alert toggles.',
  },
  {
    src: '/images/addon/dungeons.png',
    title: 'Dungeons',
    caption:
      'Pick your role and the dungeons in your level range, add a quick note about vibe or quests, and launch a request to matching guildies who can fill it.',
    alt: 'Dungeons tab with role picker, level-matched dungeon list, notes, and Launch Request.',
  },
  {
    src: '/images/addon/pvp.png',
    title: 'Battlegrounds & World PvP',
    caption:
      'Rally guildies for Warsong Gulch, Arathi Basin, or World PvP defense and raids with clear level brackets and headcounts for each run you post.',
    alt: 'PvP tab showing Battlegrounds and World PvP request options with level brackets.',
  },
  {
    src: '/images/addon/bringing-an-alt.png',
    title: 'Bringing an Alt',
    caption:
      'When a group fits one of your alts instead of the character you are on, pick the alt and hold your spot for 10 minutes while you switch over to that character.',
    alt: 'Three-step alt switching flow: pick an alt, hold the spot, and let the group know you are logging in.',
    wide: true,
  },
  {
    src: '/images/addon/on-the-way.png',
    title: 'Your Group So Far & Minimap',
    caption:
      'Track who is in your party, who is switching over, and when an alt comes online ready to invite, plus live group status right from the minimap tooltip while you play.',
    alt: 'Your Group So Far panel with an alt on the way, next to live minimap tooltip states.',
    wide: true,
  },
]

export default function AddonPage() {
  return (
    <div className="addon-page">
      <GuildWatermark place="dungeons" />
      <div className="page-container">
        <div className="addon-inner">
          <header className="addon-hero">
            <p className="addon-eyebrow">
              Early guild preview · <span>v0.9.3</span> · WoW Forever
            </p>
            <h1>Blades Edge LFG Add-on</h1>
            <p className="addon-lead">
              I&apos;ve been building an in-game add-on for Blades Edge so we can find each other
              for dungeons, quests, and PvP without having to spam guild chat. Before we roll it
              out to everyone, I&apos;d love your help putting it through its paces with the guild.
            </p>
            <div className="addon-hero-actions">
              <a className="addon-download" href={DOWNLOAD_HREF} download={DOWNLOAD_NAME}>
                Download BladesEdge 0.9.3 (.zip)
              </a>
              <a className="addon-jump" href="#walkthrough">
                See what to expect
              </a>
            </div>
            <p className="addon-meta">
              v0.9.3 · 6.3 MB
              <span className="addon-meta-guilds">Alliance &lt;Blades Edge&gt; &amp; Horde &lt;Blades Ædge&gt;</span>
            </p>
          </header>

          <section className="addon-section" aria-labelledby="addon-install">
            <h2 id="addon-install">Quick install</h2>
            <ol className="addon-steps">
              <li className="addon-step">
                <span className="addon-step-num">1</span>
                <div>
                  <h3>Close WoW</h3>
                  <p>
                    Close the game completely before installing so WoW picks up every new
                    piece of art and every font file in the pack.
                  </p>
                </div>
              </li>
              <li className="addon-step">
                <span className="addon-step-num">2</span>
                <div>
                  <h3>Unzip the file</h3>
                  <p>
                    Unzip it and drop the <code>BladesEdge</code> folder into{' '}
                    <code>World of Warcraft\_forever_\Interface\AddOns</code>. Keep that folder
                    sitting directly in AddOns, not nested inside another copy of itself.
                  </p>
                </div>
              </li>
              <li className="addon-step">
                <span className="addon-step-num">3</span>
                <div>
                  <h3>Start WoW and type /be</h3>
                  <p>
                    You can also type <code>/blades</code>, or click the Blades Edge crest on
                    your minimap whenever you want the add-on window open in front of you.
                  </p>
                </div>
              </li>
              <li className="addon-step">
                <span className="addon-step-num">4</span>
                <div>
                  <h3>Open My Roster</h3>
                  <p>
                    Pick your usual role so the add-on knows which requests fit your
                    characters.
                  </p>
                </div>
              </li>
            </ol>
          </section>

          <section className="addon-section" aria-labelledby="addon-test">
            <h2 id="addon-test">How to test and send feedback</h2>
            <div className="addon-cards">
              <article className="addon-card">
                <h3>Jump in or take a solo tour</h3>
                <p>
                  Post a request or join one whenever you&apos;d normally look for a group. Want
                  a quick tour without messaging anyone? Type <code>/be demo</code> to step
                  through every popup and window on your own first.
                </p>
              </article>
              <article className="addon-card">
                <h3>Spot something weird?</h3>
                <p>
                  If anything looks off or feels confusing, send Aaron ({GUILD.guildMaster}) a
                  screenshot of it. If a popup acts strangely, type <code>/be log</code>, press{' '}
                  <code>Ctrl+C</code>, and paste that log to him as well if you can grab it.
                </p>
              </article>
            </div>
          </section>

          <section className="addon-section" id="walkthrough" aria-labelledby="addon-walkthrough">
            <h2 id="addon-walkthrough">What to expect</h2>
            <p className="addon-copy" style={{ marginBottom: '1.15rem', maxWidth: '42rem' }}>
              These screenshots show what you will actually see in game, and you can click
              any shot to open it larger on this page and look closer.
            </p>
            <AddonWalkthrough shots={SHOTS} />
          </section>

          <section className="addon-section" aria-labelledby="addon-privacy">
            <h2 id="addon-privacy">What it shares</h2>
            <div className="addon-privacy">
              <p className="addon-copy">
                Everything stays inside World of Warcraft between people running the add-on.
                Here is the honest rundown of what gets shared.
              </p>
              <ul>
                <li>
                  <strong>Guildies with the add-on</strong>{' '}
                  can see your characters&apos; names,
                  classes, levels, professions, and which character is your main, so everyone
                  knows who is joining the group they posted for that night.
                </li>
                <li>
                  <strong>Weekly guild stats</strong> for requests posted and groups filled are
                  whispered privately to the guild master inside the game.
                </li>
                <li>
                  <strong>Linked accounts</strong> share your roles and alts only between the
                  accounts you explicitly choose to link.
                </li>
                <li>
                  <strong>You&apos;re in control.</strong> Nothing else is collected, and you can
                  turn off character sharing or check <strong>Leave my name out</strong> at the
                  bottom of Options anytime.
                </li>
              </ul>
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
