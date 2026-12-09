'use client'

import { useEffect, useState } from 'react'

interface FoundersMeterProps {
  swornCount: number
  memberCount: number
}

export function FoundersMeter({ swornCount, memberCount }: FoundersMeterProps) {
  const pct = memberCount > 0 ? Math.min((swornCount / memberCount) * 100, 100) : 0
  const [width, setWidth] = useState(0)

  useEffect(() => {
    const t = setTimeout(() => setWidth(pct), 100)
    return () => clearTimeout(t)
  }, [pct])

  return (
    <div className="w-full">
      <div className="mb-1">
        <span className="text-xs" style={{ fontFamily: "'Cinzel', serif", color: '#c9961a' }}>
          Members sworn in {swornCount} of {memberCount}
        </span>
      </div>
      <div className="meter-track">
        <div className="meter-bar" style={{ width: `${width}%`, background: '#c9961a' }} />
      </div>
    </div>
  )
}
