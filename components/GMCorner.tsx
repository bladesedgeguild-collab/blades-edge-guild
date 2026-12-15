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

function scrolledToPageBottom(threshold = 48): boolean {
  const doc = document.documentElement
  return window.scrollY + window.innerHeight >= doc.scrollHeight - threshold
}

export default function GMCorner({ quote, image, scrollActivate = false }: GMCornerProps) {
  const [randomImg] = useState(
    () => AVATAR_IMAGES[Math.floor(Math.random() * AVATAR_IMAGES.length)]
  )
  const avatarImg = image ?? randomImg
  const [visible, setVisible] = useState(!scrollActivate)

  useEffect(() => {
    if (!scrollActivate) return
    const handleScroll = () => setVisible(scrolledToPageBottom())
    const handleResize = () => setVisible(scrolledToPageBottom())
    handleScroll()
    window.addEventListener('scroll', handleScroll, { passive: true })
    window.addEventListener('resize', handleResize, { passive: true })
    return () => {
      window.removeEventListener('scroll', handleScroll)
      window.removeEventListener('resize', handleResize)
    }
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
          visibility: visible ? 'visible' : 'hidden',
          transition: scrollActivate ? 'opacity 1.4s ease' : undefined,
          containerType: 'size',
        }}
      >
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

        {/* Quote — bottom-right of scroll triangle; lines shorten toward the gold diagonal */}
        <div
          className="gm-corner-quote"
          style={{
            position: 'absolute',
            right: '4%',
            top: '38%',
            bottom: '8%',
            width: '32%',
            boxSizing: 'border-box',
            padding: '0 1.5%',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'flex-start',
            overflow: 'visible',
          }}
        >
          <div style={{ width: '100%', height: '100%' }}>
            <p
              className="gm-corner-quote-text"
              style={{
                margin: 0,
                textAlign: 'center',
                fontFamily: 'Spectral, serif',
                fontStyle: 'italic',
                fontSize: '2.73cqw',
                lineHeight: 1.55,
                color: '#f0e6c8',
                wordWrap: 'break-word',
                overflowWrap: 'break-word',
                hyphens: 'auto',
                textWrap: 'pretty',
              }}
            >
              &ldquo;{quote.trim()}&rdquo;
            </p>
          </div>
        </div>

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