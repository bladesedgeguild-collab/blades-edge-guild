import { isCurrentGuildMember } from '@/lib/homepage-roster'

/**
 * Someone who left stays able to log in, and stays off public lists, until
 * they are in the current guild again. A login then clears the departed flag.
 * This check never deletes a character and never marks anyone inactive.
 */
export function shouldReactivateOnLogin(
  name: string | null | undefined,
  lastName: string | null | undefined,
  leftGuildAt: string | null | undefined,
): boolean {
  return Boolean(leftGuildAt) && isCurrentGuildMember(name, lastName)
}
