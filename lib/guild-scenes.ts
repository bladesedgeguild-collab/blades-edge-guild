/**
 * Optimized guild scenes in public/images/guild.
 * The multi-megabyte PNG originals are not deployed.
 */

export type GuildStill = {
  id: string
  src: string
  srcSet: string
  width: number
  height: number
  alt: string
  /** object-position used when the still is cover-cropped. */
  position: string
}

function scene(
  id: string,
  file: string,
  width: number,
  height: number,
  alt: string,
  position: string,
): GuildStill {
  const src = `/images/guild/${file}.webp`
  const small = `/images/guild/${file}-960.webp`
  return {
    id,
    src,
    srcSet: `${small} 960w, ${src} ${width}w`,
    width,
    height,
    alt,
    position,
  }
}

export const GUILD_SCENES = {
  campfire: scene(
    'campfire',
    'stormbound-campfire',
    1672,
    941,
    'Guild members and companions resting around a campfire outside a stone fortress in the rain',
    '48% 58%',
  ),
  dawn: scene(
    'dawn',
    'alliance-dawn-highlands',
    1942,
    809,
    'An armored figure of Blades Edge stands on a peak at dawn, with an Alliance banner on the ruined tower',
    'center 42%',
  ),
  guildies: scene(
    'guildies',
    'rainy-wetlands-guildies',
    1672,
    941,
    'Blades Edge guildies and their animal companions gathered in the rain',
    'center 40%',
  ),
  gryphon: scene(
    'gryphon',
    'gryphon-flight-wetlands',
    1672,
    941,
    'A gryphon rider from Blades Edge flying over misty wetlands toward snowy mountains',
    'center 48%',
  ),
  dwarf: scene(
    'dwarf',
    'dwarf-adventurer-dawn',
    1672,
    941,
    'A dwarf of Blades Edge seated on a hill at sunrise, lanterns glowing in the graveyard below',
    '58% 42%',
  ),
  forest: scene(
    'forest',
    'sunrise-flight-forest',
    1672,
    941,
    'A gryphon rider from Blades Edge flying over an ancient forest at sunrise',
    'center 46%',
  ),
  squadron: scene(
    'squadron',
    'gryphon-squadron-marsh',
    1672,
    941,
    'A line of Blades Edge gryphon riders crossing a marsh at sunset',
    'center 64%',
  ),
  caravan: scene(
    'caravan',
    'sunset-caravan-barrens',
    1672,
    941,
    'Blades Edge guildies and their companions traveling a road at sunset',
    'center 55%',
  ),
  draste: scene(
    'draste',
    'draste-borgicca-dawn',
    1946,
    808,
    'Draste Borgicca of Blades Edge at dawn over the ruined highlands',
    'center 46%',
  ),
}

/** Homepage hero. The Draste still is a poster with its own logo, so it stays out of this crossfade. */
export const HERO_SLIDES: GuildStill[] = [
  GUILD_SCENES.campfire,
  GUILD_SCENES.dawn,
  GUILD_SCENES.guildies,
  GUILD_SCENES.gryphon,
  GUILD_SCENES.caravan,
  GUILD_SCENES.dwarf,
  GUILD_SCENES.squadron,
  GUILD_SCENES.forest,
]

/** Time between crossfades. The fade itself is HERO_FADE_MS. */
export const HERO_INTERVAL_MS = 7000
export const HERO_FADE_MS = 2400

export type GuildOriginal = {
  src: string
  srcSet: string
  width: number
  height: number
  alt: string
}

function original(file: string, width: number, height: number, alt: string): GuildOriginal {
  const src = `/images/guild/${file}.webp`
  const small = `/images/guild/${file}-960.webp`
  return {
    src,
    srcSet: `${small} 960w, ${src} ${width}w`,
    width,
    height,
    alt,
  }
}

/** In-game screenshots the gallery paintings were made from. */
export const GUILD_ORIGINALS = {
  greenwarden: original(
    'before-rethiel-gathering',
    1920,
    995,
    'In-game screenshot of Blades Edge gathered around Rethiel the Greenwarden in the rain',
  ),
  barrens: original(
    'before-barrens-road',
    1920,
    1080,
    'In-game screenshot of Blades Edge running the Barrens road on the Sleeping Bag quest',
  ),
  gryphons: original(
    'before-westfall-gryphons',
    1920,
    1080,
    'In-game screenshot of Blades Edge lifting off from Westfall on gryphons, bound for Stormwind',
  ),
  draste: original(
    'before-draste-sunrise',
    1540,
    630,
    'In-game screenshot of Draste Borgicca watching the sunrise from a hill',
  ),
}

/** Branding plate. Not a scene, so it is not part of the hero crossfade. */
export const GUILD_BANNER = {
  src: '/images/guild/blades-edge-banner.webp',
  width: 1280,
  height: 720,
  alt: 'Blades Edge guild. Established 2023. WoW Forever RP. Casual social leveling.',
}
