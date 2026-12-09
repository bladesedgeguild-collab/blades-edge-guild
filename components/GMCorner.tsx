'use client'

import { useState, useEffect } from 'react'
import { GUILD } from '@/lib/guild-config'

const AVATAR_IMAGES = [
  '/images/AvatarOdys_speaking1_withScroll_noVertBar.png',
  '/images/AvatarOdys_speaking2_withScroll_noVertBar.png',
  '/images/AvatarOdys_speaking3_withScroll_noVertBar.png',
  '/images/AvatarOdys_speaking4_withScroll_noVertBar.png',
  '/images/AvatarOdys_speaking5_withScroll_noVertBar.png',
]

interface GMCornerProps {
  quote: string
  image?: string
  scrollActivate?: boolean
}

export default function GMCorner({ quote, image, scrollActivate = false }: GMCornerProps) {
  const [randomImg] = useState(
    () => AVATAR_IMAGES[Math.floor(Math.random() * AVATAR_IMAGES.length)]
  )
  const avatarImg = image ?? randomImg
  const [visible, setVisible] = useState(!scrollActivate)
  const quoteWords = quote.trim().split(/\s+/)
  const spoken = quoteWords.length > 6
    ? `${quoteWords.slice(0, -5).join(' ')} ${quoteWords.slice(-5).join('\u00A0')}`
    : quote.trim()

  useEffect(() => {
    if (!scrollActivate) return
    const handleScroll = () => setVisible(window.scrollY > window.innerHeight * 0.8)
    handleScroll()
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [scrollActivate])

  return (
    <>
      <div
        className="gm-corner-root"
        style={{
          position: 'fixed',
          bottom: 0,
          right: 0,
          width: 'min(480px, 35vw)',
          height: 'min(480px, 35vw)',
          zIndex: 50,
          pointerEvents: 'none',
          opacity: visible ? 1 : 0,
          transition: scrollActivate ? 'opacity 0.6s ease' : undefined,
          containerType: 'size',
        }}
      >
        {/* Combined character and scroll graphic (1254x1254 square) */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          key={avatarImg}
          src={avatarImg}
          alt=""
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'fill',
          }}
        />

        {/* Quote -- parchment area */}
        <div
          className="gm-corner-quote"
          style={{
            position: 'absolute',
            top: '22%',
            right: '6%',
            width: '30%',
            textAlign: 'center',
            fontFamily: 'Spectral, serif',
            fontStyle: 'italic',
            fontSize: '2.73cqw',
            lineHeight: 1.55,
            color: '#f0e6c8',
          }}
        >
          &ldquo;{spoken}&rdquo;
        </div>

        {/* Byline sits low in the triangle, left of the character. */}
        <div
          className="gm-corner-byline"
          style={{
            position: 'absolute',
            left: '26%',
            bottom: '13%',
            width: '24%',
            textAlign: 'left',
            lineHeight: 1.25,
          }}
        >
          <div style={{
            fontFamily: 'Cinzel, serif',
            fontSize: '0.78rem',
            fontWeight: 700,
            color: '#c9961a',
            letterSpacing: '0.02em',
            whiteSpace: 'nowrap',
          }}>
            {GUILD.guildMaster}
          </div>
          <div style={{
            fontFamily: 'Cinzel, serif',
            fontSize: '0.72rem',
            fontWeight: 400,
            color: '#f0e6c8',
            letterSpacing: '0.03em',
            whiteSpace: 'nowrap',
          }}>
            Blades Edge
          </div>
          <div style={{
            fontFamily: 'Cinzel, serif',
            fontSize: '0.64rem',
            fontWeight: 400,
            color: '#a07820',
            letterSpacing: '0.04em',
            whiteSpace: 'nowrap',
          }}>
            Guild Master
          </div>
        </div>
      </div>

      <style>{`
        @media (max-width: 767px) {
          .gm-corner-root { display: none !important; }
        }
      `}</style>
    </>
  )
}
