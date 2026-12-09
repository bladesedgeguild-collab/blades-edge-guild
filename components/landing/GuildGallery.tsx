'use client'

import { useState } from 'react'
import { GUILD_ORIGINALS, GUILD_SCENES, type GuildOriginal, type GuildStill } from '@/lib/guild-scenes'

type Card = {
  id: string
  still: GuildStill
  before: GuildOriginal
  caption: string
}

const CARDS: Card[] = [
  {
    id: 'greenwarden',
    still: GUILD_SCENES.guildies,
    before: GUILD_ORIGINALS.greenwarden,
    caption:
      'Blades Edge went out after Rot Heap and brought his innards to Rethiel, the Greenwarden. Rethiel took them in and awarded them all the malignant root.',
  },
  {
    id: 'barrens',
    still: GUILD_SCENES.caravan,
    before: GUILD_ORIGINALS.barrens,
    caption:
      'Guildies of the positive guild run the Barrens road together. Low-level guildies keeping each other safe on the way through the Barrens, seeking out the fabled sleeping bag.',
  },
  {
    id: 'gryphons',
    still: GUILD_SCENES.squadron,
    before: GUILD_ORIGINALS.gryphons,
    caption:
      'Blades Edge takes to the skies, a whole flock of gryphons lifting off from Sentinel Hill at Westfall, all at once, bound for Stormwind, which marked with great fanfare the first steps of the sleeping bag quest together as a guild.',
  },
  {
    id: 'draste',
    still: GUILD_SCENES.draste,
    before: GUILD_ORIGINALS.draste,
    caption:
      'Draste Borgicca pauses on the hill to enjoy a gorgeous sunrise, and she shared that picture with the guild over on the Discord. We all absolutely adore the environment improvements in WoW Forever!',
  },
]

function GalleryCard({ card, sizes }: { card: Card; sizes: string }) {
  const [showingBefore, setShowingBefore] = useState(false)

  return (
    <figure className="guild-card">
      <button
        type="button"
        className={`guild-compare${showingBefore ? ' is-showing-before' : ''}`}
        aria-pressed={showingBefore}
        aria-label={showingBefore ? 'Showing the in-game screenshot. Activate to see the painting.' : 'Showing the painting. Activate to see the in-game screenshot.'}
        onPointerEnter={(event) => {
          if (event.pointerType === 'mouse') setShowingBefore(true)
        }}
        onPointerLeave={(event) => {
          if (event.pointerType === 'mouse') setShowingBefore(false)
        }}
        onClick={(event) => {
          const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches
          // Mouse hover already reveals the screenshot. Tap and keyboard toggle it.
          if (finePointer && event.detail !== 0) return
          setShowingBefore((current) => !current)
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          className="guild-compare-after"
          src={card.still.src}
          srcSet={card.still.srcSet}
          sizes={sizes}
          width={card.still.width}
          height={card.still.height}
          alt={card.still.alt}
          loading="lazy"
          decoding="async"
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          className="guild-compare-before"
          src={card.before.src}
          srcSet={card.before.srcSet}
          sizes={sizes}
          width={card.before.width}
          height={card.before.height}
          alt=""
          loading="lazy"
          decoding="async"
        />
        <span className="guild-compare-tag">{showingBefore ? 'In game' : 'Painting'}</span>
      </button>
      <figcaption>
        <p className="guild-caption">{card.caption}</p>
        <p className="guild-caption-hint">
          {showingBefore ? 'In-game screenshot.' : 'Hover or tap to see the moment in game.'}
        </p>
      </figcaption>
    </figure>
  )
}

export function GuildGallery() {
  return (
    <div className="guild-gallery">
      <div className="text-center mb-8 mt-16">
        <p
          className="mb-3"
          style={{
            fontFamily: "'Cinzel', serif",
            fontSize: '0.72rem',
            letterSpacing: '0.22em',
            textTransform: 'uppercase',
            color: '#c9961a',
          }}
        >
          The company abroad
        </p>
        <h2
          className="text-3xl sm:text-4xl font-bold mb-3"
          style={{ fontFamily: "'Cinzel', serif", color: '#f0e6c8' }}
        >
          Between Adventures
        </h2>
        <p className="text-lg italic" style={{ fontFamily: "'Spectral', serif", color: '#8a7a5a' }}>
          The charter is carried by people. Here they are, out in the world.
        </p>
      </div>

      <GalleryCard card={CARDS[0]} sizes="(min-width: 1152px) 1152px, 100vw" />

      <div className="guild-gallery-pair">
        <GalleryCard card={CARDS[1]} sizes="(min-width: 700px) 560px, 100vw" />
        <GalleryCard card={CARDS[2]} sizes="(min-width: 700px) 560px, 100vw" />
      </div>

      <GalleryCard card={CARDS[3]} sizes="(min-width: 1152px) 1152px, 100vw" />
    </div>
  )
}
