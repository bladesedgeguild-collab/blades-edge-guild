const FLAVOR_BY_CLASS: Record<string, string> = {
  ROGUE: "or maybe they're just very good at hiding.",
  WARRIOR: 'still holding the line even when outnumbered.',
  MAGE: 'probably busy rerolling the same transmute.',
  WARLOCK: 'negotiating with demons for extra bag space.',
  HUNTER: 'off somewhere taming something opinionated.',
  PRIEST: 'praying someone finally notices the buffs.',
  PALADIN: 'standing in the light—and in the way.',
  DRUID: 'rooted somewhere in a different spec.',
  SHAMAN: 'healing, shocking, or both at once.',
}

const FALLBACK_FLAVOR = 'small in number but loud in guild chat.'

function formatClassLabel(className: string): string {
  const u = className.toUpperCase()
  return u.charAt(0) + u.slice(1).toLowerCase()
}

function classPluralLower(className: string): string {
  const label = formatClassLabel(className).toLowerCase()
  if (label === 'shaman') return 'shamans'
  return `${label}s`
}

export function rarestClassFlavorNote(classCounts: { className: string; count: number }[]): string | null {
  if (classCounts.length === 0) return null
  const rarest = [...classCounts].sort(
    (a, b) => a.count - b.count || a.className.localeCompare(b.className),
  )[0]
  const plural = classPluralLower(rarest.className)
  const flavor = FLAVOR_BY_CLASS[rarest.className.toUpperCase()] ?? FALLBACK_FLAVOR
  return `Our ${plural} remain the rarest — ${flavor}`
}