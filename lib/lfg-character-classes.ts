import { memberName, normalizeGroup, type Group } from '@/lib/lfg-group'
import { fullName } from '@/lib/names'
import { normalizeDbClass } from '@/lib/wow-class-colors'

type CharRow = { id: string; name: string; last_name: string | null; class: string; claimed_by: string | null }

export function buildLfgClassLookup(chars: CharRow[]) {
  const byId = new Map(chars.map((c) => [c.id, normalizeDbClass(c.class)]))
  const byFullName = new Map<string, string>()
  const byUserAndName = new Map<string, string>()

  for (const c of chars) {
    const display = fullName(c.name, c.last_name)
    const cls = normalizeDbClass(c.class)
    byFullName.set(display.toLowerCase(), cls)
    if (c.claimed_by) {
      byUserAndName.set(`${c.claimed_by}:${display.toLowerCase()}`, cls)
    }
  }

  return {
    posterClass(userId: string, characterName: string) {
      return byUserAndName.get(`${userId}:${characterName.toLowerCase()}`) ?? byFullName.get(characterName.toLowerCase()) ?? null
    },
    memberClass(characterId: string | undefined, name: string) {
      if (characterId && byId.has(characterId)) return byId.get(characterId)!
      return byFullName.get(name.toLowerCase()) ?? null
    },
  }
}

export function nameClassMapForPost(
  userId: string,
  characterName: string,
  currentGroup: unknown,
  lookup: ReturnType<typeof buildLfgClassLookup>,
): Record<string, string> {
  const map: Record<string, string> = {}
  const poster = lookup.posterClass(userId, characterName)
  if (poster) map[characterName] = poster

  const group: Group = normalizeGroup(currentGroup)
  for (const role of ['tank', 'healer', 'dps'] as const) {
    for (const member of group[role]) {
      const name = memberName(member)
      const id = typeof member === 'object' && member.characterId ? member.characterId : undefined
      const cls = lookup.memberClass(id, name)
      if (cls) map[name] = cls
    }
  }
  return map
}