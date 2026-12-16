/**
 * Parse WoW SavedVariables export for the Blades Edge addon (BladesEdgeDB).
 */
import { parseSavedVariables } from '@/lib/grm-parse'

type LuaTable = Map<string | number, unknown>

function asTable(v: unknown): LuaTable | null {
  return v instanceof Map ? v : null
}

function str(v: unknown): string | undefined {
  return typeof v === 'string' && v.trim() ? v.trim() : undefined
}

function num(v: unknown): number | undefined {
  return typeof v === 'number' && Number.isFinite(v) ? v : undefined
}

function bool(v: unknown): boolean | undefined {
  return typeof v === 'boolean' ? v : undefined
}

function get(t: LuaTable, key: string): unknown {
  if (t.has(key)) return t.get(key)
  for (const [k, v] of t) {
    if (typeof k === 'string' && k.toLowerCase() === key.toLowerCase()) return v
  }
  return undefined
}

export type ParsedAddonCharacter = {
  name: string
  class: string | null
  race: string | null
  level: number | null
  spec: string | null
  isMain: boolean
  hidden: boolean
}

export type ParsedRosterEntry = {
  name: string
  class: string | null
  level: number | null
  rankName: string | null
  rankIndex: number | null
  lastOnline: string | null
}

export type ParsedAddonReport = {
  accountKey: string
  wowClientBuild: string | null
  shareOptIn: boolean
  rosterOptIn: boolean
  characters: ParsedAddonCharacter[]
  rosterSnapshot: { capturedAt: string | null; entries: ParsedRosterEntry[] } | null
  relayLastSeen: Record<string, string>
}

function walkCharacters(charsTable: LuaTable): ParsedAddonCharacter[] {
  const out: ParsedAddonCharacter[] = []
  for (const [k, raw] of charsTable) {
    const t = asTable(raw)
    if (!t) continue
    const name = str(get(t, 'name')) ?? (typeof k === 'string' ? k : undefined)
    if (!name) continue
    out.push({
      name,
      class: str(get(t, 'class')) ?? null,
      race: str(get(t, 'race')) ?? null,
      level: num(get(t, 'level')) ?? null,
      spec: str(get(t, 'spec')) ?? null,
      isMain: bool(get(t, 'isMain')) ?? false,
      hidden: bool(get(t, 'hidden')) ?? false,
    })
  }
  return out.sort((a, b) => a.name.localeCompare(b.name))
}

function walkRoster(entriesRaw: unknown): ParsedRosterEntry[] {
  const t = asTable(entriesRaw)
  if (!t) return []
  const out: ParsedRosterEntry[] = []
  const keys = [...t.keys()].filter((k): k is number => typeof k === 'number').sort((a, b) => a - b)
  const iter = keys.length ? keys.map((k) => t.get(k)) : [...t.values()]
  for (const raw of iter) {
    const row = asTable(raw)
    if (!row) continue
    const name = str(get(row, 'name'))
    if (!name) continue
    out.push({
      name,
      class: str(get(row, 'class')) ?? null,
      level: num(get(row, 'level')) ?? null,
      rankName: str(get(row, 'rankName')) ?? str(get(row, 'rank')) ?? null,
      rankIndex: num(get(row, 'rankIndex')) ?? null,
      lastOnline: str(get(row, 'lastOnline')) ?? null,
    })
  }
  return out
}

export function parseBladesEdgeSavedVariables(src: string): ParsedAddonReport {
  const vars = parseSavedVariables(src)
  const root =
    asTable(vars.get('BladesEdgeDB')) ??
    asTable(vars.get('BladesEdgeSaved')) ??
    asTable([...vars.values()].find((v) => v instanceof Map))

  if (!root) {
    throw new Error('No BladesEdgeDB table found in SavedVariables file.')
  }

  const settings = asTable(get(root, 'settings'))
  const shareOptIn = settings ? bool(get(settings, 'shareEnabled')) ?? false : false
  const rosterOptIn = settings ? bool(get(settings, 'rosterSnapshotEnabled')) ?? false : false

  const accountKey =
    str(get(root, 'account')) ??
    str(get(root, 'accountKey')) ??
    'unknown-account'

  const wowClientBuild = str(get(root, 'clientBuild')) ?? null

  const charsTable = asTable(get(root, 'characters'))
  const characters = charsTable ? walkCharacters(charsTable) : []

  let rosterSnapshot: ParsedAddonReport['rosterSnapshot'] = null
  const rosterRoot = asTable(get(root, 'rosterSnapshot'))
  if (rosterRoot) {
    rosterSnapshot = {
      capturedAt: str(get(rosterRoot, 'capturedAt')) ?? null,
      entries: walkRoster(get(rosterRoot, 'entries')),
    }
  }

  const relayLastSeen: Record<string, string> = {}
  const relay = asTable(get(root, 'relay'))
  const lastSeen = relay ? asTable(get(relay, 'lastSeen')) : null
  if (lastSeen) {
    for (const [k, v] of lastSeen) {
      if (typeof k === 'string' && typeof v === 'string') relayLastSeen[k] = v
    }
  }

  return {
    accountKey,
    wowClientBuild,
    shareOptIn,
    rosterOptIn,
    characters,
    rosterSnapshot,
    relayLastSeen,
  }
}

export function buildAltGroupsFromCharacters(
  accountKey: string,
  characters: ParsedAddonCharacter[],
): { accountKey: string; mainName: string | null; memberNames: string[] } {
  const visible = characters.filter((c) => !c.hidden)
  const main = visible.find((c) => c.isMain) ?? visible[0]
  return {
    accountKey,
    mainName: main?.name ?? null,
    memberNames: visible.map((c) => c.name),
  }
}