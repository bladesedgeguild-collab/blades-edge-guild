import type { Metadata } from 'next'
import { GuildWatermark } from '@/components/landing/GuildWatermark'
import { GUILD } from '@/lib/guild-config'
import {
  AddonFeaturedShot,
  AddonWalkthrough,
  type WalkthroughShot,
} from './AddonWalkthrough'
import './addon.css'

const DOWNLOAD_HREF = '/downloads/BladesEdge-0.9.10.zip'
const DOWNLOAD_NAME = 'BladesEdge-0.9.10.zip'

function Keep({ children }: { children: React.ReactNode }) {
  return <span className="addon-keep">{children}</span>
}

export const metadata: Metadata = {
  title: 'Blades Edge Looking for Group Add-on | Blades Edge',
  description:
    'Download the Blades Edge in-game Looking for Group add-on v0.9.10 and find guildies for dungeons, quests, and PvP without spamming guild chat.',
}

const FEATURED_SHOT: WalkthroughShot = {
  src: '/images/addon/guild-board.png',
  title: 'Guild Board',
  caption:
    'The Guild Board shows every active dungeon, quest, and PvP request, who is already in the group, and which roles still need a guildie to fill them before the run starts.',
  alt: 'Blades Edge Guild Board showing active dungeon, quest, and PvP requests with role icons.',
}

const SHOTS: WalkthroughShot[] = [
  {
    src: '/images/addon/my-roster.png',
    title: 'My Roster',
    caption:
      'Set your usual role for each character, silence alerts on bank alts, and link the accounts you choose so offline alts can still match groups while you are away from the game.',
    alt: 'My Roster listing characters across accounts with professions, usual roles, and alert toggles.',
  },
  {
    src: '/images/addon/dungeons.png',
    title: 'Dungeons',
    caption:
      'Pick your role and the dungeons in your level range, add a short note about vibe or quests, then launch a request to matching guildies who can fill the remaining spots.',
    alt: 'Dungeons tab with role picker, level-matched dungeon list, notes, and Launch Request.',
  },
  {
    src: '/images/addon/pvp.png',
    title: 'Battlegrounds & World PvP',
    caption:
      'Rally guildies for Warsong Gulch, Arathi Basin, or World PvP defense with clear level brackets and headcounts for every battleground or world fight you post together.',
    alt: 'PvP tab showing Battlegrounds and World PvP request options with level brackets.',
  },
  {
    src: '/images/addon/bringing-an-alt.png',
    title: 'Bringing an Alt',
    caption:
      'When a group fits one of your alts instead of the character you are currently playing, pick that alt and hold the spot for 10 minutes while you log over to join them.',
    alt: 'Three-step alt switching flow: pick an alt, hold the spot, and let the group know you are logging in.',
    wide: true,
  },
  {
    src: '/images/addon/on-the-way.png',
    title: 'Your Group So Far & Minimap',
    caption:
      'Track who is already in your party, who is switching over, and when an alt comes online ready to invite, plus live group status from the minimap tooltip as you keep playing.',
    alt: 'Your Group So Far panel with an alt on the way, next to live minimap tooltip states.',
    wide: true,
  },
]

export default function AddonPage() {
  return (
    <div className="addon-page">
      <GuildWatermark place="dungeons" />

      <header className="addon-hero">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          className="addon-hero-art"
          src="/images/addon/hero-banner.jpg"
          alt=""
        />
        <div className="addon-hero-scrim" aria-hidden="true" />
        <div className="page-container addon-hero-frame">
          <div className="addon-hero-copy">
            <p className="addon-eyebrow">
              WoW Forever · <span>v0.9.10</span> · In-game guild add-on
            </p>
            <h1>Blades Edge Looking for Group Add-on</h1>
            <p className="addon-lead">
              I built an in-game add-on for Blades Edge so we can find each other
              for dungeons, quests, and PvP without having to spam guild chat.
              It&apos;s ready to use, so jump in, start grouping up, and let me
              know if anything <Keep>comes up that needs fixing in the add-on.</Keep>
            </p>
            <div className="addon-hero-actions">
              <a className="addon-download" href={DOWNLOAD_HREF} download={DOWNLOAD_NAME}>
                Download BladesEdge 0.9.10 (.zip)
              </a>
              <a className="addon-jump" href="#walkthrough">
                See what to expect
              </a>
            </div>
            <p className="addon-meta">
              v0.9.10 · 6.3 MB ·{' '}
              <Keep>Alliance &lt;Blades Edge&gt; &amp; Horde &lt;Blades Ædge&gt;</Keep>
            </p>
          </div>
        </div>
      </header>

      <div className="page-container">
        <div className="addon-inner">
          <AddonFeaturedShot shot={FEATURED_SHOT} />

          <section className="addon-section" aria-labelledby="addon-install">
            <h2 id="addon-install">Quick install</h2>
            <ol className="addon-steps">
              <li className="addon-step">
                <span className="addon-step-num">1</span>
                <div>
                  <h3>Close WoW</h3>
                  <p>
                    Close the game completely before installing so WoW picks up
                    every piece of art and <Keep>every font file in the folder.</Keep>
                  </p>
                </div>
              </li>
              <li className="addon-step">
                <span className="addon-step-num">2</span>
                <div>
                  <h3>Unzip the file</h3>
                  <p>
                    Unzip it and put the <code>BladesEdge</code> folder into{' '}
                    <code>World of Warcraft\_forever_\Interface\AddOns</code>. Keep
                    that folder directly inside AddOns, not nested inside another
                    copy of itself <Keep>after you extract the zip.</Keep>
                  </p>
                </div>
              </li>
              <li className="addon-step">
                <span className="addon-step-num">3</span>
                <div>
                  <h3>
                    Start WoW and click the Blades Edge crest{' '}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      className="addon-inline-crest"
                      src="/images/addon/crest-icon.png"
                      alt=""
                      aria-hidden="true"
                      width={52}
                      height={52}
                    />{' '}
                    on{' '}
                    <Keep>
                      your minimap, or type <code>/be</code>
                    </Keep>
                  </h3>
                  <p>
                    You can also type <code>/blades</code> whenever you want the
                    add-on window open right <Keep>in front of you while you play.</Keep>
                  </p>
                </div>
              </li>
              <li className="addon-step">
                <span className="addon-step-num">4</span>
                <div>
                  <h3>Open My Roster</h3>
                  <p>
                    Pick your usual role for each character so the add-on knows
                    which guild requests <Keep>fit you best for tonight.</Keep>
                  </p>
                </div>
              </li>
            </ol>
          </section>

          <section className="addon-section" id="walkthrough" aria-labelledby="addon-walkthrough">
            <h2 id="addon-walkthrough">What to expect</h2>
            <p className="addon-copy addon-walkthrough-lead">
              These screenshots show the windows you will actually use in game,
              and you can click any shot to open it larger on this page whenever
              you want a <Keep>closer look at the details.</Keep>
            </p>
            <AddonWalkthrough shots={SHOTS} />
          </section>

          <section className="addon-section" aria-labelledby="addon-privacy">
            <h2 id="addon-privacy">What it shares</h2>
            <div className="addon-privacy">
              <p className="addon-copy">
                Everything stays inside World of Warcraft between people running
                the add-on, and here is the honest rundown of what gets{' '}
                <Keep>shared with whom while you use it.</Keep>
              </p>
              <ul>
                <li>
                  <strong>Other guildies</strong>{' '}
                  only see the character name, class, and level you post or join
                  with, or the alt you{' '}
                  <Keep>offer to bring along.</Keep>
                </li>
                <li>
                  <strong>Your own roster</strong>{' '}
                  shows all of your characters, levels, classes, and professions
                  on <strong>My Roster</strong>{' '}
                  for your eyes only — that stays on your computer and is{' '}
                  <Keep>never sent to anyone else.</Keep>
                </li>
                <li>
                  <strong>Usage stats</strong>{' '}
                  send weekly counts of requests and groups (with your character
                  names) to the guild master so we can see how the add-on is
                  doing. If you prefer your stats anonymous, check{' '}
                  <strong>Leave my name out of usage stats</strong>{' '}
                  in <strong>Options</strong>.
                </li>
                <li>
                  <strong>Have multiple accounts?</strong>{' '}
                  Link them in <strong>My Roster</strong>{' '}
                  so you can get a heads-up on your main when a guildie needs
                  help in a dungeon that an alt on another account can fill. Your
                  roles and alts only share between{' '}
                  <Keep>the accounts you link yourself.</Keep>
                </li>
                <li>
                  <strong>Everything stays inside World of Warcraft</strong>{' '}
                  — nothing else is collected, and you{' '}
                  <Keep>
                    stay in control from <strong>Options</strong>{' '}
                    anytime.
                  </Keep>
                </li>
              </ul>
            </div>
          </section>

          <section className="addon-section" aria-labelledby="addon-feedback">
            <article className="addon-card addon-feedback">
              <h2 id="addon-feedback">Spot something weird?</h2>
              <p>
                If anything looks off or feels confusing while you&apos;re using
                the add-on, send Aaron (<code>{GUILD.guildMaster}</code>) a
                screenshot in Discord or in-game. If a popup acts strangely, type{' '}
                <code>/be log</code>, press <code>Ctrl+C</code>, and paste that
                log <Keep>in a message to him too.</Keep>
              </p>
            </article>
          </section>
        </div>
      </div>
    </div>
  )
}
