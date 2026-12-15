import type { CSSProperties } from 'react'

const COLUMN_GAP = '1.35rem'
const NAME_COUNT_GAP = '0.625rem'

export function ClassCountGrid({
  items,
  nameFontSize = '0.62rem',
  countFontSize = '1.1rem',
  className = '',
}: {
  items: { key: string; label: string; count: number; color: string }[]
  nameFontSize?: string
  countFontSize?: string
  className?: string
}) {
  return (
    <div
      className={className}
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
        columnGap: COLUMN_GAP,
        rowGap: 4,
      }}
    >
      {items.map((item) => (
        <div
          key={item.key}
          style={{
            display: 'flex',
            alignItems: 'baseline',
            justifyContent: 'flex-start',
            gap: NAME_COUNT_GAP,
            minWidth: 0,
            fontFamily: 'var(--be-font-display)',
            fontSize: nameFontSize,
            letterSpacing: '0.03em',
            color: item.color,
          }}
        >
          <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{item.label}</span>
          <span style={{ fontSize: countFontSize, lineHeight: 1, flexShrink: 0 }}>{item.count}</span>
        </div>
      ))}
    </div>
  )
}

const chipBase: CSSProperties = {
  fontFamily: 'var(--be-font-display)',
  letterSpacing: '0.04em',
  borderRadius: 2,
  textTransform: 'uppercase',
}

const CHIP_NAME_WIDTH = '4.35rem'

/** Three columns of tinted class chips with aligned counts (Hall quick stats). */
export function ClassCountChipColumns({
  items,
  className = '',
}: {
  items: { key: string; label: string; count: number; color: string }[]
  className?: string
}) {
  const columns: typeof items[] = [[], [], []]
  items.forEach((item, i) => columns[i % 3].push(item))

  return (
    <div
      className={className}
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
        columnGap: '1rem',
        rowGap: 6,
        marginTop: 'auto',
        paddingBottom: 4,
      }}
    >
      {columns.map((col, colIndex) => (
        <div key={colIndex} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {col.map((item) => (
            <div
              key={item.key}
              style={{
                display: 'flex',
                alignItems: 'baseline',
                gap: 8,
                fontFamily: 'var(--be-font-display)',
                fontSize: '0.58rem',
                letterSpacing: '0.04em',
                textTransform: 'uppercase',
                color: item.color,
                background: `${item.color}18`,
                border: `1px solid ${item.color}55`,
                borderRadius: 2,
                padding: '4px 8px',
              }}
            >
              <span style={{ width: CHIP_NAME_WIDTH, flexShrink: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {item.label}
              </span>
              <span style={{ marginLeft: 'auto', fontSize: '0.95rem', lineHeight: 1, textAlign: 'right', minWidth: '1.25rem' }}>
                {item.count}
              </span>
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}

export function ClassSpreadChips({
  items,
  nameSize,
  countSize,
  classColors,
}: {
  items: { className: string; count: number }[]
  nameSize: string
  countSize: string
  classColors: Record<string, string>
}) {
  if (items.length === 0) {
    return (
      <span style={{ fontFamily: "'Spectral', serif", fontStyle: 'italic', color: 'rgba(138,122,90,0.55)' }}>—</span>
    )
  }

  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
      {items.map((c) => {
        const color = classColors[c.className] ?? '#c9961a'
        return (
          <span
            key={c.className}
            style={{
              ...chipBase,
              display: 'inline-flex',
              alignItems: 'baseline',
              gap: 6,
              fontSize: nameSize,
              color,
              border: `1px solid ${color}66`,
              padding: '3px 8px',
            }}
          >
            {c.className}
            <span style={{ fontSize: countSize, lineHeight: 1 }}>{c.count}</span>
          </span>
        )
      })}
    </div>
  )
}