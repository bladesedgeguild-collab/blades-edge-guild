import { GUILD } from '@/lib/guild-config';

export type LevelFit = 'locked' | 'underleveled' | 'active' | 'outleveled' | 'no-xp';

/** Levels past the recommended max still count as in-range, then fall off. */
export const LEVEL_FIT_MARGIN = 5;

export type LevelBand = {
  minLevel: number;
  recommendedLevelMin: number;
  recommendedLevelMax: number;
};

/**
 * One level rule for the finder cards and the site banner.
 * Locked means the door will not open. Green (`active`) is the recommended
 * window. At the level cap, outleveled runs stay listed for loot and quests.
 */
export function levelFit(dungeon: LevelBand, level: number, cap = GUILD.maxLevel): LevelFit {
  const lvl = Number.isFinite(level) ? level : 1;
  if (lvl < dungeon.minLevel) return 'locked';
  if (lvl < dungeon.recommendedLevelMin) return 'underleveled';
  if (lvl <= dungeon.recommendedLevelMax + LEVEL_FIT_MARGIN) return 'active';
  if (lvl >= cap) return 'no-xp';
  return 'outleveled';
}

export function levelFitLabel(status: LevelFit, dungeon: LevelBand): string | null {
  if (status === 'locked') return `Requires Level ${dungeon.minLevel}`;
  if (status === 'underleveled') return `Below recommended · door opens at ${dungeon.minLevel}`;
  if (status === 'no-xp') return 'No XP (loot, quests or attunement only)';
  return null;
}

/** Banner matching uses the same green window as the finder. */
export function isGreenFit(status: LevelFit): boolean {
  return status === 'active';
}

/**
 * Classic gray-mob threshold for player level L (no group XP from mobs at or below this level).
 * L≤5 → 0; L 6–39 → L−⌊L/10⌋−5; L 40–59 → L−⌊L/5⌋−1; L 60+ → L−9.
 */
export function grayMobLevel(level: number): number {
  const L = Number.isFinite(level) ? Math.floor(level) : 1;
  if (L <= 5) return 0;
  if (L <= 39) return L - Math.floor(L / 10) - 5;
  if (L <= 59) return L - Math.floor(L / 5) - 1;
  return L - 9;
}

/** True when the dungeon’s bottom level is gray (or lower) at this player level. */
export function dungeonMobsMostlyGray(dungeon: LevelBand, level: number): boolean {
  return dungeon.recommendedLevelMin <= grayMobLevel(level);
}

/** Green border + ★ Your Level filter: in the recommended window and mobs still give XP. */
export function isYourLevelDungeon(dungeon: LevelBand, level: number, cap = GUILD.maxLevel): boolean {
  return levelFit(dungeon, level, cap) === 'active' && !dungeonMobsMostlyGray(dungeon, level);
}
