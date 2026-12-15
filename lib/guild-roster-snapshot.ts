import { displayRace } from '@/lib/guild-config'
import { ROSTER_BASELINE_NOV_11, formatGrowthDelta } from '@/lib/roster-baseline'
import { rarestClassFlavorNote } from '@/lib/rarest-class-flavor'
import { LEVEL_BANDS, type ClassStat, type LevelBandStat } from '@/lib/roster-stats'

export type GuildRosterChar = {
  level: number
  class: string
  race?: string | null
  rank_name?: string | null
  last_online_days?: number | null
}

export type RankCount = { rankName: string; count: number }

export type ClassTableRow = {
  className: string
  count: number
  avgLevel: number
  countGrowth: string
}

export type LevelStepRow = {
  label: string
  display: string
  growth: string
}

export type RaceCountRow = { label: string; count: number }

export type GuildRosterSnapshot = {
  activeCount: number
  activeCountGrowth: string
  hasOnlineTelemetry: boolean
  onlineLastWeek: number
  onlineLastThreeWeeks: number
  level60Count: number
  closingInCount: number
  medianLevel: number
  highestLevel: number
  averageLevel: number
  levelBands: LevelBandStat[]
  levelSteps: LevelStepRow[]
  classTable: ClassTableRow[]
  classSpread40: ClassStat[]
  wantedNote40: string | null
  topRaces: RaceCountRow[]
  classSummaryLine: string
  raceSummaryLine: string
  levelBracketLine: string
  rarestClassNote: string | null
  rankCounts: RankCount[]
}

const GRM_STALE_ONLINE_DAYS = 9000

export function hasMeaningfulOnlineDays(days: number | null | undefined): boolean {
  return days != null && Number.isFinite(days) && days < GRM_STALE_ONLINE_DAYS
}

function bandForLevel(level: number): string {
  if (level >= 60) return '60'
  for (const b of LEVEL_BANDS) {
    if (level >= b.min && level <= b.max) return b.key
  }
  return '1-9'
}

export function formatClassLabel(className: string): string {
  const u = className.toUpperCase()
  return u.charAt(0) + u.slice(1).toLowerCase()
}

function classPlural(className: string): string {
  const label = formatClassLabel(className)
  if (label === 'Shaman') return 'Shamans'
  return `${label}s`
}

function median(sortedLevels: number[]): number {
  if (sortedLevels.length === 0) return 0
  const mid = (sortedLevels.length - 1) / 2
  const lower = Math.floor(mid)
  const upper = Math.ceil(mid)
  if (lower === upper) return sortedLevels[lower]
  return Math.round(((sortedLevels[lower] + sortedLevels[upper]) / 2) * 10) / 10
}

function countAtOrAbove(chars: GuildRosterChar[], minLevel: number): number {
  return chars.filter((c) => (c.level ?? 0) >= minLevel).length
}

function classTableRows(chars: GuildRosterChar[]): ClassTableRow[] {
  const levels = new Map<string, number[]>()
  const counts = new Map<string, number>()
  for (const c of chars) {
    const cls = (c.class ?? '').toUpperCase()
    if (!cls) continue
    counts.set(cls, (counts.get(cls) ?? 0) + 1)
    const list = levels.get(cls) ?? []
    list.push(c.level ?? 1)
    levels.set(cls, list)
  }
  const baseline = ROSTER_BASELINE_NOV_11.classes
  return [...counts.entries()]
    .map(([className, count]) => {
      const lv = levels.get(className) ?? []
      const sum = lv.reduce((a, n) => a + n, 0)
      const avgLevel = lv.length > 0 ? Math.round((sum / lv.length) * 10) / 10 : 0
      const baseCount = baseline[className as keyof typeof baseline] ?? 0
      return {
        className,
        count,
        avgLevel,
        countGrowth: formatGrowthDelta(baseCount, count),
      }
    })
    .sort((a, b) => b.count - a.count || a.className.localeCompare(b.className))
}

function countByClass(chars: GuildRosterChar[]): ClassStat[] {
  const map = new Map<string, number>()
  for (const c of chars) {
    const cls = (c.class ?? '').toUpperCase()
    if (!cls) continue
    map.set(cls, (map.get(cls) ?? 0) + 1)
  }
  return [...map.entries()]
    .map(([className, count]) => ({ className, count }))
    .sort((a, b) => b.count - a.count || a.className.localeCompare(b.className))
}

function wantedNoteFromSpread(spread: ClassStat[]): string | null {
  if (spread.length < 2) return null
  const asc = [...spread].sort((a, b) => a.count - b.count || a.className.localeCompare(b.className))
  const a = asc[0]
  const b = asc[1]
  return `${classPlural(a.className)} and ${classPlural(b.className)} wanted!`
}

export function computeGuildRosterSnapshot(chars: GuildRosterChar[]): GuildRosterSnapshot {
  const active = [...chars]
  const levels = active.map((c) => c.level ?? 1).sort((a, b) => a - b)
  const levelBands: LevelBandStat[] = LEVEL_BANDS.map((b) => ({
    label: b.label,
    count: 0,
  }))
  const bandIndex = new Map<string, number>(LEVEL_BANDS.map((b, i) => [b.key, i]))

  for (const char of active) {
    const key = bandForLevel(char.level ?? 1)
    const idx = bandIndex.get(key)
    if (idx != null) levelBands[idx].count += 1
  }

  const level60Count = active.filter((c) => (c.level ?? 0) >= 60).length

  const closingInCount = active.filter((c) => {
    const lv = c.level ?? 0
    return lv >= 55 && lv <= 59
  }).length

  const hasOnlineTelemetry = active.some((c) => hasMeaningfulOnlineDays(c.last_online_days))
  let onlineLastWeek = 0
  let onlineLastThreeWeeks = 0
  if (hasOnlineTelemetry) {
    for (const c of active) {
      const d = c.last_online_days
      if (!hasMeaningfulOnlineDays(d)) continue
      if (d! <= 7) onlineLastWeek += 1
      if (d! <= 21) onlineLastThreeWeeks += 1
    }
  }

  const chars40 = active.filter((c) => (c.level ?? 0) >= 40)
  const classSpread40 = countByClass(chars40)
  const classTable = classTableRows(active)

  const raceMap = new Map<string, number>()
  for (const c of active) {
    const raceLabel = displayRace(c.race) ?? 'Unknown'
    raceMap.set(raceLabel, (raceMap.get(raceLabel) ?? 0) + 1)
  }

  const topRaces: RaceCountRow[] = [...raceMap.entries()]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
    .slice(0, 5)

  const sum = levels.reduce((acc, n) => acc + n, 0)
  const averageLevel = active.length > 0 ? Math.round((sum / active.length) * 10) / 10 : 0

  const b = ROSTER_BASELINE_NOV_11
  const at20 = countAtOrAbove(active, 20)
  const at30 = countAtOrAbove(active, 30)
  const at40 = countAtOrAbove(active, 40)
  const at50 = countAtOrAbove(active, 50)
  const at60 = countAtOrAbove(active, 60)
  const medianVal = median(levels)
  const highest = levels.length > 0 ? levels[levels.length - 1] : 0

  const levelSteps: LevelStepRow[] = [
    {
      label: 'Characters',
      display: String(active.length),
      growth: formatGrowthDelta(b.characters, active.length),
    },
    {
      label: 'Average level',
      display: averageLevel.toFixed(1),
      growth: '—',
    },
    {
      label: 'Median level',
      display: medianVal.toFixed(1),
      growth: formatGrowthDelta(b.medianLevel, medianVal, { decimals: 1 }),
    },
    { label: 'Lv 20+', display: String(at20), growth: formatGrowthDelta(b.level20Plus, at20) },
    {
      label: 'Lv 30+',
      display: String(at30),
      growth: formatGrowthDelta(b.level30PlusApprox, at30, { baselineApprox: true }),
    },
    { label: 'Lv 40+', display: String(at40), growth: formatGrowthDelta(b.level40Plus, at40) },
    { label: 'Lv 50+', display: String(at50), growth: formatGrowthDelta(b.level50Plus, at50) },
    { label: 'Lv 60', display: String(at60), growth: formatGrowthDelta(b.level60, at60) },
    {
      label: 'Highest level',
      display: String(highest),
      growth: formatGrowthDelta(b.highestLevel, highest),
    },
  ]

  const rankMap = new Map<string, number>()
  for (const c of active) {
    const rank = (c.rank_name ?? 'Unranked').trim() || 'Unranked'
    rankMap.set(rank, (rankMap.get(rank) ?? 0) + 1)
  }
  const rankCounts = [...rankMap.entries()]
    .map(([rankName, count]) => ({ rankName, count }))
    .sort((a, b) => b.count - a.count || a.rankName.localeCompare(b.rankName))

  const levelBracketLine = [...levelBands]
    .reverse()
    .map((band) => `${band.label}: ${band.count}`)
    .join(', ')

  const classSummaryLine = classTable.map((row) => `${formatClassLabel(row.className)} ${row.count}`).join(', ')
  const raceSummaryLine = topRaces.map((row) => `${row.label} ${row.count}`).join(', ')
  const rarestClassNote = rarestClassFlavorNote(classTable)

  return {
    activeCount: active.length,
    activeCountGrowth: formatGrowthDelta(b.characters, active.length),
    hasOnlineTelemetry,
    onlineLastWeek,
    onlineLastThreeWeeks,
    level60Count,
    closingInCount,
    medianLevel: medianVal,
    highestLevel: highest,
    averageLevel,
    levelBands,
    levelSteps,
    classTable,
    classSpread40,
    wantedNote40: wantedNoteFromSpread(classSpread40),
    topRaces,
    classSummaryLine,
    raceSummaryLine,
    levelBracketLine,
    rarestClassNote,
    rankCounts,
  }
}