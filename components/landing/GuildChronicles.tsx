'use client'

import { useState } from 'react'
import { CHRONICLES, type Chronicle } from '@/data/chronicles'

function cleanTranscript(paragraphs: string[]): string[] {
  return paragraphs
    .map((paragraph) => paragraph.replace(/\[music\]/gi, '').replace(/\s{2,}/g, ' ').trim())
    .filter(Boolean)
}

function ChroniclePiece({ chronicle }: { chronicle: Chronicle }) {
  const [start, setStart] = useState<number | null>(null)
  const src = start == null
    ? `https://www.youtube.com/embed/${chronicle.videoId}`
    : `https://www.youtube.com/embed/${chronicle.videoId}?start=${start}&autoplay=1`
  const transcript = cleanTranscript(chronicle.transcript)

  return (
    <article className="chronicle">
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
        <p className="chronicle-invite">{chronicle.invite}</p>
        <ul className="chronicle-quotes">
          {chronicle.quotes.map((quote) => (
            <li key={quote.start}>
              <button type="button" onClick={() => setStart(quote.start)}>
                Play {quote.label}
              </button>
              <p>{quote.text}</p>
            </li>
          ))}
        </ul>
        <p className="chronicle-watch">
          <a href={chronicle.watchUrl}>Watch on YouTube</a>
        </p>
        <div className="chronicle-transcript">
          <p className="chronicle-transcript-label">Transcript</p>
          {transcript.map((paragraph) => (
            <p key={paragraph.slice(0, 48)}>{paragraph}</p>
          ))}
        </div>
      </div>
    </article>
  )
}

export function GuildChronicles() {
  return (
    <section id="guild-chronicles" className="guild-chronicles">
      <p className="chronicle-kicker">Guild chronicles</p>
      <h2>Told by the company</h2>
      <p className="chronicle-lead">
        Beardy Shorttank set these nights to film. The sleeping bag road, and the hunt for Nightveiled Rotheap.
      </p>
      {CHRONICLES.map((chronicle) => (
        <ChroniclePiece key={chronicle.id} chronicle={chronicle} />
      ))}
    </section>
  )
}
