/**
 * Guild roster snapshot from the Nov 11, 2026 GRM export (hardcoded baseline for growth display).
 */
export const ROSTER_BASELINE_NOV_11 = {
  label: 'Nov 11',
  characters: 98,
  medianLevel: 14.5,
  highestLevel: 35,
  level20Plus: 27,
  /** Approximate count from the Nov 11 export */
  level30PlusApprox: 6,
  level40Plus: 0,
  level50Plus: 0,
  level60: 0,
  classes: {
    HUNTER: 18,
    PALADIN: 16,
    PRIEST: 11,
    WARLOCK: 10,
    DRUID: 10,
    MAGE: 9,
    SHAMAN: 9,
    WARRIOR: 8,
    ROGUE: 7,
  } as const satisfies Record<string, number>,
  races: {
    Human: 31,
    Dwarf: 28,
    'Night Elf': 16,
    Gnome: 15,
    Skyborne: 8,
  } as const satisfies Record<string, number>,
} as const

export function formatGrowthDelta(
  baseline: number,
  current: number,
  options?: { baselineApprox?: boolean; decimals?: number },
): string {
  const decimals = options?.decimals ?? 0
  const format = (n: number) => (decimals > 0 ? n.toFixed(decimals) : String(Math.round(n)))
  const delta = current - baseline
  const sign = delta >= 0 ? '+' : ''
  const base = options?.baselineApprox ? `~${format(baseline)}` : format(baseline)
  const deltaStr = decimals > 0 ? delta.toFixed(decimals) : String(Math.round(delta))
  return `${base} → ${format(current)}, ${sign}${deltaStr}`
}