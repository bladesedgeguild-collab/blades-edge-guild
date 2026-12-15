'use client'

import { useEffect, useState } from 'react'
import { SERVER_TIME_ZONE, zonedWallTimeToUtc } from '@/lib/lfg-time'

const DEFAULT_EVENT_MS =
  zonedWallTimeToUtc('2026-12-22', '18:00', SERVER_TIME_ZONE)?.getTime() ?? Date.UTC(2026, 11, 23, 1, 0, 0)

function formatCountdown(ms: number): string {
  if (ms <= 0) return 'Starting now'
  const totalMinutes = Math.floor(ms / 60_000)
  const days = Math.floor(totalMinutes / (60 * 24))
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60)
  const minutes = totalMinutes % 60
  if (days > 0) return `${days} day${days !== 1 ? 's' : ''} ${hours} hour${hours !== 1 ? 's' : ''} to go`
  if (hours > 0) return `${hours} hour${hours !== 1 ? 's' : ''} ${minutes} minute${minutes !== 1 ? 's' : ''} to go`
  return `${minutes} minute${minutes !== 1 ? 's' : ''} to go`
}

export function EventCountdownFooter({ eventInstantMs = DEFAULT_EVENT_MS }: { eventInstantMs?: number }) {
  const [label, setLabel] = useState('')

  useEffect(() => {
    const tick = () => setLabel(formatCountdown(eventInstantMs - Date.now()))
    tick()
    const id = window.setInterval(tick, 60_000)
    return () => window.clearInterval(id)
  }, [eventInstantMs])

  if (!label) return null

  return <div className="event-calendar-countdown">{label}</div>
}