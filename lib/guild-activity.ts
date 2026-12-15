/**
 * Departed members are reactivated when they reappear in a GRM roster upload
 * (see rosterUpdateFields). Login alone does not clear left_guild_at.
 */
export function shouldReactivateOnLogin(
  _name: string | null | undefined,
  _lastName: string | null | undefined,
  _leftGuildAt: string | null | undefined,
): boolean {
  return false
}