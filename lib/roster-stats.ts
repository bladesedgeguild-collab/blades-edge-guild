export const LEVEL_BANDS = [
  { key: '60', label: '60', min: 60, max: 60 },
  { key: '50-59', label: '50–59', min: 50, max: 59 },
  { key: '40-49', label: '40–49', min: 40, max: 49 },
  { key: '30-39', label: '30–39', min: 30, max: 39 },
  { key: '20-29', label: '20–29', min: 20, max: 29 },
  { key: '10-19', label: '10–19', min: 10, max: 19 },
  { key: '1-9', label: '1–9', min: 1, max: 9 },
] as const

export type LevelBandStat = { label: string; count: number }
export type ClassStat = { className: string; count: number }
export type RaceStat = { race: string; count: number }

export type RosterBreakdown = {
  total: number
  levels: LevelBandStat[]
  classes: ClassStat[]
  races: RaceStat[]
}

type CharRow = { level: number; class: string; race?: string | null }

function bandForLevel(level: number): string {
  if (level >= 60) return '60'
  for (const b of LEVEL_BANDS) {
    if (level >= b.min && level <= b.max) return b.key
  }
  return '1-9'
}

export function computeRosterBreakdown(chars: CharRow[]): RosterBreakdown {
  const levelCounts = new Map<string, number>()
  for (const b of LEVEL_BANDS) levelCounts.set(b.key, 0)

  const classCounts = new Map<string, number>()
  const raceCounts = new Map<string, number>()

  for (const char of chars) {
    const band = bandForLevel(char.level ?? 1)
    levelCounts.set(band, (levelCounts.get(band) ?? 0) + 1)
    const cls = (char.class ?? '').toUpperCase()
    if (cls) classCounts.set(cls, (classCounts.get(cls) ?? 0) + 1)
    const race = (char.race ?? 'Unknown').trim() || 'Unknown'
    raceCounts.set(race, (raceCounts.get(race) ?? 0) + 1)
  }

  const levels = LEVEL_BANDS.map((b) => ({
    label: b.label,
    count: levelCounts.get(b.key) ?? 0,
  }))

  const classes = [...classCounts.entries()]
    .map(([className, count]) => ({ className, count }))
    .sort((a, b) => b.count - a.count || a.className.localeCompare(b.className))

  const races = [...raceCounts.entries()]
    .map(([race, count]) => ({ race, count }))
    .sort((a, b) => b.count - a.count || a.race.localeCompare(b.race))

  return { total: chars.length, levels, classes, races }
}