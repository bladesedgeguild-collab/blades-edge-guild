'use client'

import { useEffect, useRef, useState } from 'react'
import { HERO_FADE_MS, HERO_INTERVAL_MS, HERO_SLIDES } from '@/lib/guild-scenes'

/**
 * Slow crossfade of guild scenes behind the homepage hero.
 * The first still is visible on the server render. Reduced motion
 * leaves that still in place and does not auto-advance.
 */
export function HeroSlideshow() {
  const [visible, setVisible] = useState(0)
  const [under, setUnder] = useState<number | null>(null)
  const indexRef = useRef(0)

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
    let timer = 0

    const stop = () => window.clearInterval(timer)

    const start = () => {
      stop()
      if (reduce.matches) return
      timer = window.setInterval(() => {
        if (document.hidden) return
        const prev = indexRef.current
        const next = (prev + 1) % HERO_SLIDES.length
        indexRef.current = next
        setUnder(prev)
        setVisible(next)
      }, HERO_INTERVAL_MS)
    }

    start()
    reduce.addEventListener('change', start)
    return () => {
      stop()
      reduce.removeEventListener('change', start)
    }
  }, [])

  useEffect(() => {
    if (under == null) return
    const timer = window.setTimeout(() => setUnder(null), HERO_FADE_MS)
    return () => window.clearTimeout(timer)
  }, [under, visible])

  useEffect(() => {
    const upcoming = HERO_SLIDES[(visible + 1) % HERO_SLIDES.length]
    const img = new Image()
    img.srcset = upcoming.srcSet
    img.src = upcoming.src
  }, [visible])

  return (
    <div className="hero-slides" aria-hidden="true">
      {HERO_SLIDES.map((slide, i) => {
        const on = i === visible || i === under
        return (
          <div
            key={slide.id}
            className={`hero-slide${on ? ' is-on' : ''}${i === visible ? ' is-top' : ''}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={slide.src}
              srcSet={slide.srcSet}
              sizes="100vw"
              alt=""
              width={slide.width}
              height={slide.height}
              style={{ objectPosition: slide.position }}
              fetchPriority={i === 0 ? 'high' : 'low'}
              loading={i === 0 ? 'eager' : 'lazy'}
              decoding={i === 0 ? 'sync' : 'async'}
            />
          </div>
        )
      })}
    </div>
  )
}
