'use client'

import { CinematicRoster, type RosterChar } from '@/components/landing/CinematicRoster'
import { ScrollingNames } from '@/components/landing/ScrollingNames'
import { CLASS_COLORS, type CharacterClass } from '@/types'
import { fullName } from '@/lib/names'
import { CURRENT_GUILDIE_COUNT, ROSTER_AS_OF } from '@/lib/homepage-roster'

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

function RosterBar({
  label,
  detail,
  value,
  max,
}: {
  label: string
  detail: string
  value: number
  max: number
}) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0
  return (
    <div className="roster-meter">
      <div className="roster-meter-label">
        <span>{label}</span>
        <span>{detail}</span>
      </div>
      <div className="roster-meter-track" role="img" aria-label={`${label}: ${value} of ${max}`}>
        <div className="roster-meter-fill" style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

export function RosterBoard({
  sworn,
  members,
  swornCount,
}: {
  sworn: RosterChar[]
  members: RosterChar[]
  swornCount: number
}) {
  const swornKeys = new Set(sworn.map((char) => fullName(char.name, char.last_name)))
  const unregistered = members.filter((char) => !swornKeys.has(fullName(char.name, char.last_name)))

  return (
    <div className="roster-stage">
      <aside className="roster-col roster-col-sworn">
        <p className="roster-col-count">{swornCount}</p>
        <p className="roster-col-heading">Blades Edge members have sworn in at the website</p>
        <ScrollingNames
          entries={named(sworn)}
          speed={Math.max(28, sworn.length * 2.4)}
          emptyMessage="The charter is open."
          fullNames
        />
      </aside>

      <div className="roster-pills">
        <div className="roster-meters">
          <RosterBar
            label="Founding Members of Blades Edge"
            detail={`${CURRENT_GUILDIE_COUNT} · updated as of ${ROSTER_AS_OF}`}
            value={CURRENT_GUILDIE_COUNT}
            max={CURRENT_GUILDIE_COUNT}
          />
          <RosterBar
            label="Number of Members Sworn"
            detail={`${swornCount} of ${CURRENT_GUILDIE_COUNT} registered`}
            value={swornCount}
            max={CURRENT_GUILDIE_COUNT}
          />
        </div>
        {sworn.length > 0 ? (
          <CinematicRoster chars={sworn} rowCount={1} variant="originals" secondsPerChip={8} trim="gold" />
        ) : (
          <p className="roster-empty">The charter is open. Be the first to swear.</p>
        )}
        <CinematicRoster chars={members} rowCount={2} variant="active" secondsPerChip={6} />
      </div>

      <aside className="roster-col roster-col-open">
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
