'use client'

import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { GUILD_ORIGINALS, GUILD_SCENES, type GuildOriginal, type GuildStill } from '@/lib/guild-scenes'

type Placement = 'right' | 'left' | 'below'

type Card = {
  id: string
  still: GuildStill
  before: GuildOriginal
  placement: Placement
  caption: 'rethiel' | 'barrens' | 'gryphons' | 'draste'
}

const CARDS: Card[] = [
  { id: 'greenwarden', still: GUILD_SCENES.guildies, before: GUILD_ORIGINALS.greenwarden, placement: 'right', caption: 'rethiel' },
  { id: 'barrens', still: GUILD_SCENES.caravan, before: GUILD_ORIGINALS.barrens, placement: 'left', caption: 'barrens' },
  { id: 'gryphons', still: GUILD_SCENES.squadron, before: GUILD_ORIGINALS.gryphons, placement: 'right', caption: 'gryphons' },
  { id: 'draste', still: GUILD_SCENES.draste, before: GUILD_ORIGINALS.draste, placement: 'below', caption: 'draste' },
]

function Caption({ kind }: { kind: Card['caption'] }) {
  if (kind === 'rethiel') {
    return (
      <p className="guild-caption">
        Blades Edge went out after Nightveiled Rotheap and brought his innards to Rethiel, the Greenwarden. Rethiel took them in and awarded them all the Malignant Root ring.
      </p>
    )
  }
  if (kind === 'barrens') {
    return (
      <p className="guild-caption">
        Guildies of <a href="#guild-chronicles">the positive guild</a> run the Barrens road together. Low-level guildies keeping each other safe on the way through the Barrens, seeking out the fabled sleeping bag.
      </p>
    )
  }
  if (kind === 'gryphons') {
    return (
      <p className="guild-caption">
        Blades Edge takes to the skies, a whole flock of gryphons lifting off from Sentinel Hill at Westfall, all at once, bound for Stormwind, which marked with great fanfare the first steps of the sleeping bag quest together as a guild.
      </p>
    )
  }
  return (
    <p className="guild-caption">
      Draste Borgicca pauses on the hill to enjoy a gorgeous sunrise, and they shared that picture with the guild over on our Discord. We all absolutely adore the environment improvements in WoW Forever!
    </p>
  )
}

function Viewer({
  card,
  mode,
  onMode,
  onClose,
}: {
  card: Card
  mode: 'painting' | 'game'
  onMode: (mode: 'painting' | 'game') => void
  onClose: () => void
}) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = previous
    }
  }, [onClose])

  const shot = mode === 'game' ? card.before : card.still
  if (typeof document === 'undefined') return null

  return createPortal(
    <div className="guild-viewer" role="dialog" aria-modal="true" aria-label="Guild picture">
      <button type="button" className="guild-viewer-backdrop" aria-label="Close picture" onClick={onClose} />
      <div className="guild-viewer-panel">
        <div className="guild-viewer-choices">
          <button type="button" className={mode === 'painting' ? 'is-on' : ''} onClick={() => onMode('painting')}>Painting</button>
          <button type="button" className={mode === 'game' ? 'is-on' : ''} onClick={() => onMode('game')}>In game</button>
          <button type="button" className="guild-viewer-close" onClick={onClose}>Close</button>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={shot.src} alt={shot.alt} />
      </div>
    </div>,
    document.body,
  )
}

function GalleryCard({ card, onOpen }: { card: Card; onOpen: (card: Card, mode: 'painting' | 'game') => void }) {
  const [showingBefore, setShowingBefore] = useState(false)

  return (
    <figure className={`guild-card guild-card-${card.placement}`}>
      <button
        type="button"
        className={`guild-compare${showingBefore ? ' is-showing-before' : ''}`}
        aria-label={`Open the full picture of ${card.still.alt}`}
        onPointerEnter={(event) => {
          if (event.pointerType === 'mouse') setShowingBefore(true)
        }}
        onPointerLeave={(event) => {
          if (event.pointerType === 'mouse') setShowingBefore(false)
        }}
        onClick={() => onOpen(card, showingBefore ? 'game' : 'painting')}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          className="guild-compare-after"
          src={card.still.src}
          srcSet={card.still.srcSet}
          sizes="(min-width: 900px) 70vw, 100vw"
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
          sizes="(min-width: 900px) 70vw, 100vw"
          width={card.before.width}
          height={card.before.height}
          alt=""
          loading="lazy"
          decoding="async"
        />
        <span className="guild-compare-tag">{showingBefore ? 'In game' : 'Painting'}</span>
      </button>
      <figcaption>
        <Caption kind={card.caption} />
        <p className="guild-caption-hint">Hover or tap to see the moment in game.</p>
      </figcaption>
    </figure>
  )
}

export function GuildGallery() {
  const [open, setOpen] = useState<{ card: Card; mode: 'painting' | 'game' } | null>(null)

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

      {CARDS.map((card) => (
        <GalleryCard key={card.id} card={card} onOpen={(next, mode) => setOpen({ card: next, mode })} />
      ))}

      {open && (
        <Viewer
          card={open.card}
          mode={open.mode}
          onMode={(mode) => setOpen({ card: open.card, mode })}
          onClose={() => setOpen(null)}
        />
      )}
    </div>
  )
}
