'use client'

import { useState } from 'react'
import { CHRONICLES, type Chronicle } from '@/data/chronicles'
import { BalancedText } from '@/components/landing/BalancedText'

function ChroniclePiece({ chronicle }: { chronicle: Chronicle }) {
  const [start, setStart] = useState<number | null>(null)
  const src = start == null
    ? `https://www.youtube.com/embed/${chronicle.videoId}`
    : `https://www.youtube.com/embed/${chronicle.videoId}?start=${start}&autoplay=1`

  return (
    <article className="chronicle">
      <div className="chronicle-stage">
        <div className="chronicle-frame">
          <iframe
            key={src}
            src={src}
            title={chronicle.title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
          />
        </div>
        <div className="chronicle-copy">
          <p className="chronicle-kicker">JTG Gaming · Beardy Shorttank</p>
          <h3>{chronicle.title}</h3>
          <BalancedText className="chronicle-invite" text={chronicle.invite} />
          <ul className="chronicle-quotes">
            {chronicle.quotes.map((quote) => (
              <li key={quote.start}>
                <button type="button" onClick={() => setStart(quote.start)}>
                  Play {quote.label}
                </button>
                <BalancedText text={quote.text} />
              </li>
            ))}
          </ul>
          <p className="chronicle-watch">
            <a href={chronicle.watchUrl}>Watch on YouTube</a>
          </p>
        </div>
      </div>
      <div className="chronicle-pitch">
        {chronicle.pitch.map((paragraph, index) => (
          <BalancedText
            key={paragraph.slice(0, 32)}
            className={index === 0 ? 'chronicle-dropcap' : undefined}
            text={paragraph}
          />
        ))}
      </div>
    </article>
  )
}

export function GuildChronicles() {
  return (
    <section id="guild-chronicles" className="guild-chronicles">
      <p className="chronicle-kicker">As told by the members</p>
      <h2>Guild Chronicles</h2>
      <BalancedText className="chronicle-lead" text="Beardy Shorttank chronicled our adventures as a guild and put them to YouTube. The sleeping bag quest and the hunt for Nightveiled Rotheap are our first two episodes of the Positive Guild, Blades Edge." />
      {CHRONICLES.map((chronicle) => (
        <ChroniclePiece key={chronicle.id} chronicle={chronicle} />
      ))}
    </section>
  )
}
