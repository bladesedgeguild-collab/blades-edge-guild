'use client'

import { useEffect, useId, useState } from 'react'

export type WalkthroughShot = {
  src: string
  title: string
  caption: string
  alt: string
  wide?: boolean
}

function keepLastWords(text: string, count = 5) {
  const words = text.trim().split(/\s+/)
  if (words.length <= count) return text
  return (
    <>
      {words.slice(0, -count).join(' ')}{' '}
      <span className="addon-keep">{words.slice(-count).join(' ')}</span>
    </>
  )
}

function ShotFigure({
  shot,
  onOpen,
}: {
  shot: WalkthroughShot
  onOpen: () => void
}) {
  return (
    <figure
      className={`addon-shot${shot.wide ? ' addon-shot-wide' : ''}`}
    >
      <button
        type="button"
        className="addon-shot-btn"
        onClick={onOpen}
        aria-label={`Enlarge ${shot.title} screenshot`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={shot.src} alt={shot.alt} />
      </button>
      <div className="addon-shot-body">
        <div className="addon-shot-heading">
          <h3>{shot.title}</h3>
          <span className="addon-shot-hint">Click to enlarge</span>
        </div>
        <figcaption>{keepLastWords(shot.caption)}</figcaption>
      </div>
    </figure>
  )
}

function ShotLightbox({
  shot,
  titleId,
  onClose,
}: {
  shot: WalkthroughShot
  titleId: string
  onClose: () => void
}) {
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKey)
    }
  }, [onClose])

  return (
    <div
      className="addon-lightbox"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={onClose}
    >
      <div
        className="addon-lightbox-panel"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          className="addon-lightbox-close"
          onClick={onClose}
        >
          Close
        </button>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={shot.src} alt={shot.alt} />
        <p id={titleId} className="addon-lightbox-caption">
          {shot.title}. {keepLastWords(shot.caption)}
        </p>
      </div>
    </div>
  )
}

export function AddonFeaturedShot({ shot }: { shot: WalkthroughShot }) {
  return (
    <section className="addon-featured" aria-labelledby="addon-featured-board">
      <h2 id="addon-featured-board" className="addon-visually-hidden">
        {shot.title}
      </h2>
      <figure className="addon-shot addon-shot-featured">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={shot.src} alt={shot.alt} />
        <div className="addon-shot-body">
          <div className="addon-shot-heading">
            <h3>{shot.title}</h3>
          </div>
          <figcaption>{keepLastWords(shot.caption)}</figcaption>
        </div>
      </figure>
    </section>
  )
}

export function AddonWalkthrough({ shots }: { shots: WalkthroughShot[] }) {
  const [openIndex, setOpenIndex] = useState<number | null>(null)
  const titleId = useId()
  const openShot = openIndex === null ? null : shots[openIndex]

  return (
    <>
      <div className="addon-walkthrough">
        {shots.map((shot, index) => (
          <ShotFigure
            key={shot.src}
            shot={shot}
            onOpen={() => setOpenIndex(index)}
          />
        ))}
      </div>

      {openShot && (
        <ShotLightbox
          shot={openShot}
          titleId={titleId}
          onClose={() => setOpenIndex(null)}
        />
      )}
    </>
  )
}
