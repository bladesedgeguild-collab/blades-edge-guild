/** GRM customNote bracket tags and WoW profession skill IDs → display names. */

const ABBR_TO_NAME: Record<string, string> = {
  alc: 'Alchemy',
  alch: 'Alchemy',
  herb: 'Herbalism',
  mine: 'Mining',
  min: 'Mining',
  skin: 'Skinning',
  lw: 'Leatherworking',
  tl: 'Tailoring',
  bs: 'Blacksmithing',
  eng: 'Engineering',
  ench: 'Enchanting',
  jc: 'Jewelcrafting',
  inscrip: 'Inscription',
  cook: 'Cooking',
  fish: 'Fishing',
}

const SKILL_ID_TO_NAME: Record<number, string> = {
  171: 'Mining',
  164: 'Tailoring',
  165: 'Leatherworking',
  202: 'Engineering',
  182: 'Herbalism',
  393: 'Skinning',
  333: 'Enchanting',
  197: 'Tailoring',
  186: 'Mining',
  185: 'Cooking',
  356: 'Fishing',
}

export function professionNameFromAbbr(token: string): string | null {
  const key = token.trim().replace(/^\[|\]$/g, '').toLowerCase()
  if (!key) return null
  return ABBR_TO_NAME[key] ?? (key.length >= 3 ? token.replace(/^\[|\]$/g, '') : null)
}

/** Full profession label for UI (expands DB abbreviations such as Alch → Alchemy). */
export function displayProfessionName(name: string): string {
  const trimmed = name.trim()
  if (!trimmed) return name
  const fromAbbr = professionNameFromAbbr(`[${trimmed}]`)
  if (fromAbbr && fromAbbr.toLowerCase() !== trimmed.toLowerCase()) return fromAbbr
  const direct = ABBR_TO_NAME[trimmed.toLowerCase()]
  if (direct) return direct
  return trimmed
}

/** Parse GRM customNote profession field, e.g. ` [Ench]/[Mine]1`. */
export function professionsFromCustomNote(raw: string | null | undefined): string[] {
  if (!raw?.trim()) return []
  const names: string[] = []
  const re = /\[([^\]]+)\]/g
  let m: RegExpExecArray | null
  while ((m = re.exec(raw)) !== null) {
    const name = professionNameFromAbbr(m[1])
    if (name && !names.includes(name)) names.push(name)
  }
  return names
}

export function professionNameFromSkillId(id: number | null | undefined): string | null {
  if (id == null || id <= 0) return null
  return SKILL_ID_TO_NAME[id] ?? null
}

export type ProfessionRow = { name: string; skill_level?: number | null; is_primary?: boolean }

/** Primary professions only, names joined for display (no skill levels). */
export function formatProfessionNames(profs: ProfessionRow[]): string {
  const primary = profs.filter((p) => p.is_primary !== false).slice(0, 2)
  const list = (primary.length ? primary : profs).map((p) => displayProfessionName(p.name)).filter(Boolean)
  return list.join(' · ') || ''
}