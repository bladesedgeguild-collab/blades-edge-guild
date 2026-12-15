import { displayRace } from '@/lib/guild-config'
import { LEVEL_BANDS, type ClassStat, type LevelBandStat } from '@/lib/roster-stats'

export type GuildRosterChar = {
  level: number
  class: string
  race?: string | null
  rank_name?: string | null
  last_online_days?: number | null
}

export type RankCount = { rankName: string; count: number }

export type GuildRosterSnapshot = {
  activeCount: number
  hasOnlineTelemetry: boolean
  onlineLastWeek: number
  onlineLastThreeWeeks: number
  level60Count: number
  closingInCount: number
  medianLevel: number
  averageLevel: number
  levelBands: LevelBandStat[]
  classSpread20: ClassStat[]
  classSpread40: ClassStat[]
  wantedNote40: string | null
  topRace: { label: string; count: number } | null
  topClass: { label: string; count: number } | null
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

function formatClassLabel(className: string): string {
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
  const mid = Math.floor(sortedLevels.length / 2)
  if (sortedLevels.length % 2 === 1) return sortedLevels[mid]
  return Math.round((sortedLevels[mid - 1] + sortedLevels[mid]) / 2)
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

  const chars20 = active.filter((c) => (c.level ?? 0) >= 20)
  const chars40 = active.filter((c) => (c.level ?? 0) >= 40)
  const classSpread20 = countByClass(chars20)
  const classSpread40 = countByClass(chars40)

  const raceMap = new Map<string, number>()
  const classMap = new Map<string, number>()
  for (const c of active) {
    const raceLabel = displayRace(c.race) ?? 'Unknown'
    raceMap.set(raceLabel, (raceMap.get(raceLabel) ?? 0) + 1)
    const cls = (c.class ?? '').toUpperCase()
    if (cls) classMap.set(cls, (classMap.get(cls) ?? 0) + 1)
  }

  let topRace: GuildRosterSnapshot['topRace'] = null
  let topClass: GuildRosterSnapshot['topClass'] = null
  for (const [label, count] of raceMap) {
    if (!topRace || count > topRace.count) topRace = { label, count }
  }
  for (const [className, count] of classMap) {
    if (!topClass || count > topClass.count) {
      topClass = { label: formatClassLabel(className), count }
    }
  }

  const rankMap = new Map<string, number>()
  for (const c of active) {
    const rank = (c.rank_name ?? 'Unranked').trim() || 'Unranked'
    rankMap.set(rank, (rankMap.get(rank) ?? 0) + 1)
  }
  const rankCounts = [...rankMap.entries()]
    .map(([rankName, count]) => ({ rankName, count }))
    .sort((a, b) => b.count - a.count || a.rankName.localeCompare(b.rankName))

  const sum = levels.reduce((acc, n) => acc + n, 0)
  const averageLevel = active.length > 0 ? Math.round((sum / active.length) * 10) / 10 : 0

  return {
    activeCount: active.length,
    hasOnlineTelemetry,
    onlineLastWeek,
    onlineLastThreeWeeks,
    level60Count,
    closingInCount,
    medianLevel: median(levels),
    averageLevel,
    levelBands,
    classSpread20,
    classSpread40,
    wantedNote40: wantedNoteFromSpread(classSpread40),
    topRace,
    topClass,
    rankCounts,
  }
}