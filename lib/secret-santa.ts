import { SERVER_TIME_ZONE, zonedWallTimeToUtc } from '@/lib/lfg-time'

/** Sign-ups close Sunday, Dec 20, 2026 at 11:59 PM server (Mountain) time. */
export const SECRET_SANTA_SIGNUP_DEADLINE_ISO = (() => {
  const d = zonedWallTimeToUtc('2026-12-20', '23:59', SERVER_TIME_ZONE)
  if (!d) throw new Error('Invalid Secret Santa signup deadline')
  return d.toISOString()
})()

export const SECRET_SANTA_SERVER_TIME_ZONE = SERVER_TIME_ZONE

export function isSecretSantaSignupOpen(now: Date = new Date()): boolean {
  return now.getTime() < new Date(SECRET_SANTA_SIGNUP_DEADLINE_ISO).getTime()
}

export type ActiveCharacterRow = {
  id: string
  name: string
  last_name: string | null
  class: string
  is_main: boolean
}

/** Character belongs to the user and counts as active on the roster. */
export function isUsersActiveCharacter(
  char: { claimed_by: string | null; user_id: string | null; left_guild_at: string | null; hide_from_roster: boolean | null },
  userId: string,
): boolean {
  if (char.left_guild_at != null) return false
  if (char.hide_from_roster === true) return false
  return char.claimed_by === userId || char.user_id === userId
}