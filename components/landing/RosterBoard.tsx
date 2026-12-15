'use client'

import { CinematicRoster, type RosterChar } from '@/components/landing/CinematicRoster'
import { ScrollingNames } from '@/components/landing/ScrollingNames'
import { CLASS_COLORS, type CharacterClass } from '@/types'
import { fullName } from '@/lib/names'
const CLASS_COLOR_MAP = CLASS_COLORS as Record<string, string>

function colorFor(className: string): string {
  return CLASS_COLOR_MAP[className.toUpperCase() as CharacterClass] ?? '#c9961a'
}

function named(chars: RosterChar[], color?: string) {
  return chars.map((char) => ({
    name: fullName(char.name, char.last_name),
    color: color ?? colorFor(char.class),
  }))
}

export function RosterBoard({
  registeredMarquee,
  unregisteredMarquee,
  swornMarquee,
  allSworn,
  members,
  swornCount,
}: {
  /** Gold cinematic row — registered only (owner alts excluded). */
  registeredMarquee: RosterChar[]
  /** Rows 2–3 — never registered characters (owner-tied rows excluded). */
  unregisteredMarquee: RosterChar[]
  /** Left column scroll list — sworn on site, owner alts excluded. */
  swornMarquee: RosterChar[]
  /** Full sworn roster keys (for right-column unregistered list). */
  allSworn: RosterChar[]
  members: RosterChar[]
  swornCount: number
}) {
  const swornKeys = new Set(allSworn.map((char) => fullName(char.name, char.last_name)))
  const unregistered = members.filter((char) => !swornKeys.has(fullName(char.name, char.last_name)))

  return (
    <div className="roster-stage">
      <aside className="roster-col roster-col-sworn">
        <p className="roster-col-count">{swornCount}</p>
        <p className="roster-col-heading">
          Blades Edge members
          <br />
          have sworn in
        </p>
        <ScrollingNames
          entries={named(swornMarquee)}
          speed={Math.max(28, swornMarquee.length * 2.4)}
          emptyMessage="The charter is open."
          fullNames
        />
      </aside>

      <div className="roster-pills">
        {registeredMarquee.length > 0 ? (
          <CinematicRoster chars={registeredMarquee} rowCount={1} variant="originals" secondsPerChip={8} trim="gold" />
        ) : (
          <p className="roster-empty">The charter is open. Be the first to swear.</p>
        )}
        {unregisteredMarquee.length > 0 && (
          <CinematicRoster chars={unregisteredMarquee} rowCount={2} variant="active" secondsPerChip={4} trim="plain" />
        )}
      </div>

      <aside className="roster-col roster-col-open">
        <p className="roster-col-count">{unregistered.length}</p>
        <p className="roster-col-heading">Current members of Blades Edge</p>
        <p className="roster-col-sub">not registered at the website</p>
        <ScrollingNames
          entries={named(unregistered, '#8a7a5a')}
          speed={Math.max(36, unregistered.length * 0.55)}
          emptyMessage="Every current member is registered."
          fullNames
        />
      </aside>
    </div>
  )
}
