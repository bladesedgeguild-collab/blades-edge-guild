'use client'

import { useCallback, useState } from 'react'
import {
  SECRET_SANTA_GIFT_CATEGORIES,
  type SecretSantaGiftCategory,
} from '@/lib/secret-santa-gifts'

type Props = {
  value: SecretSantaGiftCategory[]
  onChange: (next: SecretSantaGiftCategory[]) => void
  disabled?: boolean
}

const defaultOrder = [...SECRET_SANTA_GIFT_CATEGORIES]

export function GiftRankingInput({ value, onChange, disabled }: Props) {
  const [dragIndex, setDragIndex] = useState<number | null>(null)
  const order = value.length === SECRET_SANTA_GIFT_CATEGORIES.length ? value : defaultOrder

  const move = useCallback(
    (from: number, to: number) => {
      if (to < 0 || to >= order.length) return
      const next = [...order]
      const [item] = next.splice(from, 1)
      next.splice(to, 0, item)
      onChange(next)
    },
    [onChange, order],
  )

  return (
    <div className="santa-gift-rank">
      <p className="santa-gift-rank-hint">
        Rank gift types from most to least wanted (drag or use arrows).
      </p>
      <ol className="santa-gift-rank-list" aria-label="Gift preferences ranked most to least wanted">
        {order.map((label, index) => (
          <li
            key={label}
            className={`santa-gift-rank-row${dragIndex === index ? ' santa-gift-rank-row--drag' : ''}`}
            draggable={!disabled}
            onDragStart={() => setDragIndex(index)}
            onDragEnd={() => setDragIndex(null)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => {
              if (dragIndex != null && dragIndex !== index) move(dragIndex, index)
              setDragIndex(null)
            }}
          >
            <span className="santa-gift-rank-num" aria-hidden>
              {index + 1}
            </span>
            <span className="santa-gift-rank-label">{label}</span>
            <span className="santa-gift-rank-actions">
              <button
                type="button"
                className="santa-gift-rank-btn"
                disabled={disabled || index === 0}
                aria-label={`Move ${label} up`}
                onClick={() => move(index, index - 1)}
              >
                ↑
              </button>
              <button
                type="button"
                className="santa-gift-rank-btn"
                disabled={disabled || index === order.length - 1}
                aria-label={`Move ${label} down`}
                onClick={() => move(index, index + 1)}
              >
                ↓
              </button>
            </span>
          </li>
        ))}
      </ol>
      {!disabled && (
        <button
          type="button"
          className="santa-gift-rank-reset"
          onClick={() => onChange([...SECRET_SANTA_GIFT_CATEGORIES])}
        >
          Reset to default order
        </button>
      )}
    </div>
  )
}