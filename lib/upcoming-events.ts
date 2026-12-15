export type UpcomingEvent = {
  id: string
  title: string
  /** ISO date at start of event (local intent; compare with endAt) */
  startAt: string
  endAt: string
  /** Primary line shown in lists (e.g. "Dec 15, 2026 – Jan 2, 2027") */
  scheduleLabel: string
  /** Short weekday / time line for sidebar */
  whenLabel: string
  isGuildEvent?: boolean
  href?: string
  blurb?: string
}

const EVENTS: UpcomingEvent[] = [
  {
    id: 'winter-veil',
    title: 'Feast of Winter Veil',
    startAt: '2026-12-15T00:00:00',
    endAt: '2027-01-02T23:59:59',
    scheduleLabel: 'Dec 15, 2026 – Jan 2, 2027',
    whenLabel: 'DEC 15 – JAN 2',
  },
  {
    id: 'arathi-basin',
    title: 'Call to Arms: Arathi Basin',
    startAt: '2026-12-15T00:00:00',
    endAt: '2026-12-22T23:59:59',
    scheduleLabel: 'Dec 15 – 22, 2026',
    whenLabel: 'DEC 15 – 22',
  },
  {
    id: 'fishing-extravaganza',
    title: 'Stranglethorn Fishing Extravaganza',
    startAt: '2026-12-21T00:00:00',
    endAt: '2026-12-21T23:59:59',
    scheduleLabel: 'Sunday, Dec 21, 2026',
    whenLabel: 'SUN · DEC 21',
  },
  {
    id: 'secret-santa',
    title: 'Guildie Secret Santa Gift Exchange',
    startAt: '2026-12-22T18:00:00',
    endAt: '2026-12-22T23:59:59',
    scheduleLabel: 'Tuesday, Dec 22, 2026',
    whenLabel: 'TUE · DEC 22',
    isGuildEvent: true,
    href: '/events/secret-santa',
    blurb: 'Trade gifts with your guildies this Winter Veil.',
  },
]

function parseEnd(endAt: string): number {
  return new Date(endAt).getTime()
}

function parseStart(startAt: string): number {
  return new Date(startAt).getTime()
}

/** Active events, soonest first; drops past endAt. */
export function getUpcomingEvents(now: Date = new Date()): UpcomingEvent[] {
  const t = now.getTime()
  return EVENTS.filter((e) => parseEnd(e.endAt) >= t).sort(
    (a, b) => parseStart(a.startAt) - parseStart(b.startAt),
  )
}

export function getNextGuildEvent(now: Date = new Date()): UpcomingEvent | null {
  return getUpcomingEvents(now).find((e) => e.isGuildEvent) ?? null
}

/** Guild-run events with detail pages (e.g. Secret Santa), soonest first. */
export function getGuildEvents(now: Date = new Date()): UpcomingEvent[] {
  return getUpcomingEvents(now).filter((e) => e.isGuildEvent)
}

/** Featured hero panel — Guildie Secret Santa until rotation adds more cards. */
export function getFeaturedHallEvent(now: Date = new Date()): UpcomingEvent | null {
  const santa = EVENTS.find((e) => e.id === 'secret-santa')
  if (!santa) return null
  return parseEnd(santa.endAt) >= now.getTime() ? santa : null
}

export const HALL_CAMPAIGN_PLACEHOLDER = {
  id: 'leveling-campaign',
  title: 'Leveling to 60 and running dungeons with guildies',
  blurb: 'The guild is focused on leveling and running dungeons together.',
} as const