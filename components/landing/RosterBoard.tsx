'use client'

import { CinematicRoster, type RosterChar } from '@/components/landing/CinematicRoster'
import { ScrollingNames } from '@/components/landing/ScrollingNames'
import { CLASS_COLORS, type CharacterClass } from '@/types'
import { fullName } from '@/lib/names'

const CLASS_COLOR_MAP = CLASS_COLORS as Record<string, string>

function colorFor(className: string): string {
  return CLASS_COLOR_MAP[className.toUpperCase() as CharacterClass] ?? '#c9961a'
}

function columnEntries(chars: RosterChar[]) {
  return chars.map((char) => ({
    name: fullName(char.name, char.last_name),
    color: colorFor(char.class),
  }))
}

export function RosterBoard({
  sworn,
  rest,
}: {
  sworn: RosterChar[]
  rest: RosterChar[]
}) {
  return (
    <div className="roster-board">
      <aside className="roster-side">
        <p className="roster-side-label">Sworn</p>
        <ScrollingNames
          entries={columnEntries(sworn)}
          speed={Math.max(18, sworn.length * 1.6)}
          emptyMessage="Be the first to swear."
        />
      </aside>

      <div className="roster-board-pills">
        {sworn.length > 0 ? (
          <CinematicRoster chars={sworn} rowCount={1} variant="originals" secondsPerChip={12} trim="gold" />
        ) : (
          <p className="roster-empty">The charter is open. Be the first to swear.</p>
        )}
        {rest.length > 0 && (
          <CinematicRoster chars={rest} rowCount={2} variant="active" secondsPerChip={4} />
        )}
      </div>

      <aside className="roster-side roster-side-right">
        <p className="roster-side-label">Not yet sworn</p>
        <ScrollingNames
          entries={columnEntries(rest)}
          speed={Math.max(14, rest.length * 0.45)}
          emptyMessage="The company is sworn."
        />
      </aside>
    </div>
  )
}
