/** WoW class colors — single source for LFG / roster tinted names. */
export const WOW_CLASS_COLORS: Record<string, string> = {
  MAGE: '#3fc7eb',
  PALADIN: '#f48cba',
  WARRIOR: '#c69b3a',
  PRIEST: '#ffffff',
  DRUID: '#ff7c0a',
  HUNTER: '#aad372',
  ROGUE: '#fff468',
  WARLOCK: '#8788ee',
  SHAMAN: '#0070dd',
  DEATH_KNIGHT: '#c41e3a',
  MONK: '#00ff98',
  DEMON_HUNTER: '#a330c9',
}

export function classColor(className: string | null | undefined): string {
  if (!className) return '#f0e6c8'
  const key = className.toUpperCase().replace(/\s+/g, '_')
  return WOW_CLASS_COLORS[key] ?? '#c9961a'
}

export function normalizeDbClass(className: string): string {
  return className.toUpperCase().replace(/\s+/g, '_')
}