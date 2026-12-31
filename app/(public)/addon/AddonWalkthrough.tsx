'use client'

import { useEffect, useId, useState } from 'react'

export type WalkthroughShot = {
  src: string
  title: string
  caption: string
  alt: string
  wide?: boolean
}

export function AddonWalkthrough({ shots }: { shots: WalkthroughShot[] }) {
  const [openIndex, setOpenIndex] = useState<number | null>(null)
  const titleId = useId()
  const openShot = openIndex === null ? null : shots[openIndex]

  useEffect(() => {
    if (openIndex === null) return

    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpenIndex(null)
    }

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKey)
    }
  }, [openIndex])

  return (
    <>
      <div className="addon-walkthrough">
        {shots.map((shot, index) => (
          <figure
            key={shot.src}
            className={`addon-shot${shot.wide ? ' addon-shot-wide' : ''}`}
          >
            <button
              type="button"
              className="addon-shot-btn"
              onClick={() => setOpenIndex(index)}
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
              <figcaption>{shot.caption}</figcaption>
            </div>
          </figure>
        ))}
      </div>

      {openShot && (
        <div
          className="addon-lightbox"
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          onClick={() => setOpenIndex(null)}
        >
          <div
            className="addon-lightbox-panel"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              className="addon-lightbox-close"
              onClick={() => setOpenIndex(null)}
            >
              Close
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={openShot.src} alt={openShot.alt} />
            <p id={titleId} className="addon-lightbox-caption">
              {openShot.title}. {openShot.caption}
            </p>
          </div>
        </div>
      )}
    </>
  )
}
