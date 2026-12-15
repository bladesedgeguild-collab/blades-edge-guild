/** Shared guild roster membership rules (GRM-aligned active characters). */

export type GuildMemberChar = {
  name?: string
  last_name?: string | null
  left_guild_at?: string | null
  hide_from_roster?: boolean | null
  imported_from_grm?: boolean | null
}

export function isActiveRosterCharacter(c: GuildMemberChar): boolean {
  return !c.left_guild_at && c.hide_from_roster !== true
}

/** In-guild for counts: active on site and flagged as present in the GRM roster. */
export function isGuildMemberInGrm(c: GuildMemberChar): boolean {
  return isActiveRosterCharacter(c) && c.imported_from_grm === true
}

export function filterGuildMembers<T extends GuildMemberChar>(chars: T[]): T[] {
  return chars.filter(isGuildMemberInGrm)
}

export function countGuildMembers(chars: GuildMemberChar[]): number {
  return filterGuildMembers(chars).length
}