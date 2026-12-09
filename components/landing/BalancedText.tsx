'use client'

import { useLayoutEffect, useRef, useState } from 'react'

/**
 * A line of four words or fewer is an orphan. Start that line earlier so it
 * holds at least five words, when the column is wide enough to hold them.
 */
export function BalancedText({
  text,
  link,
  className,
}: {
  text: string
  link?: { phrase: string; href: string }
  className?: string
}) {
  const ref = useRef<HTMLParagraphElement>(null)
  const [breaks, setBreaks] = useState<number[]>([])
  const words = text.trim().split(/\s+/)
  const phrase = link?.phrase.trim().split(/\s+/) ?? []
  const linkStart = phrase.length
    ? words.findIndex((_, index) => phrase.every((part, offset) => words[index + offset]?.toLowerCase() === part.toLowerCase()))
    : -1

  useLayoutEffect(() => {
    const el = ref.current
    if (!el || breaks.length > 8) return
    const spans = [...el.querySelectorAll<HTMLElement>('[data-i]')]
    const lines: number[][] = []
    for (const span of spans) {
      const top = span.getBoundingClientRect().top
      const index = Number(span.dataset.i)
      const last = lines[lines.length - 1]
      const lastTop = last ? spans.find((item) => Number(item.dataset.i) === last[0])!.getBoundingClientRect().top : 0
      if (!last || Math.abs(lastTop - top) > 3) lines.push([index])
      else last.push(index)
    }
    const shortAt = lines.findIndex((line) => line.length > 0 && line.length <= 4)
    if (shortAt < 0) return
    const line = lines[shortAt]
    const start = line[0] - (5 - line.length)
    if (start <= 0 || breaks.includes(start)) return
    setBreaks((current) => (current.includes(start) ? current : [...current, start]))
  }, [text, breaks])

  useLayoutEffect(() => {
    const reset = () => setBreaks([])
    window.addEventListener('resize', reset)
    return () => window.removeEventListener('resize', reset)
  }, [])

  return (
    <p ref={ref} className={className}>
      {words.map((word, index) => {
        const linked = linkStart >= 0 && index >= linkStart && index < linkStart + phrase.length
        const showLink = linked && index === linkStart
        if (linked && !showLink) return null
        const wordSpan = (start: number, count: number) => words.slice(start, start + count).map((part, offset) => (
          <span data-i={start + offset} key={start + offset}>{part}{' '}</span>
        ))
        return (
          <span key={index}>
            {breaks.includes(index) ? <br /> : null}
            {showLink
              ? <a href={link!.href}>{wordSpan(index, phrase.length)}</a>
              : <span data-i={index}>{word}{' '}</span>}
          </span>
        )
      })}
    </p>
  )
}
