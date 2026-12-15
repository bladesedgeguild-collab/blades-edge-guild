/** Ordered gift-preference categories for Secret Santa sign-up. */
export const SECRET_SANTA_GIFT_CATEGORIES = [
  'Fun consumables (food, drinks, fireworks)',
  'Cute pets',
  'Crafting mats',
  'Gear or weapons',
  'Bags',
  'Potions and elixirs',
  'Toys and costumes',
  'Gold or surprise me',
] as const

export type SecretSantaGiftCategory = (typeof SECRET_SANTA_GIFT_CATEGORIES)[number]

const CATEGORY_SET = new Set<string>(SECRET_SANTA_GIFT_CATEGORIES)

export function isValidGiftRanking(ranking: unknown): ranking is SecretSantaGiftCategory[] {
  if (!Array.isArray(ranking) || ranking.length !== SECRET_SANTA_GIFT_CATEGORIES.length) return false
  const seen = new Set<string>()
  for (const item of ranking) {
    if (typeof item !== 'string' || !CATEGORY_SET.has(item) || seen.has(item)) return false
    seen.add(item)
  }
  return seen.size === SECRET_SANTA_GIFT_CATEGORIES.length
}

/** Short label for numbered chips on the roster. */
export function giftCategoryShortLabel(full: string): string {
  if (full.startsWith('Fun consumables')) return 'Fun consumables'
  if (full === 'Gold or surprise me') return 'Gold / surprise'
  return full
}