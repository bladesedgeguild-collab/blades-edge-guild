import type { CSSProperties } from 'react'

const COLUMN_GAP = '1.35rem'
const NAME_COUNT_GAP = '0.5rem'

/** Fixed width for class names in aligned count columns (fits Warlock / Warrior). */
export const CLASS_NAME_COL_WIDTH = '4.75rem'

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
    <ClassNameCountColumns
      items={items}
      nameFontSize={nameFontSize}
      countFontSize={countFontSize}
      className={className}
    />
  )
}

/** Three columns with fixed name width and counts in a shared vertical column per group. */
export function ClassNameCountColumns({
  items,
  nameFontSize = '0.62rem',
  countFontSize = '1.1rem',
  className = '',
  uppercase = true,
}: {
  items: { key: string; label: string; count: number; color: string }[]
  nameFontSize?: string
  countFontSize?: string
  className?: string
  uppercase?: boolean
}) {
  const columns: typeof items[] = [[], [], []]
  items.forEach((item, i) => columns[i % 3].push(item))

  return (
    <div
      className={className}
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
        columnGap: '2rem',
        rowGap: 4,
      }}
    >
      {columns.map((col, colIndex) => (
        <div key={colIndex} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          {col.map((item) => (
            <ClassNameCountRow
              key={item.key}
              label={item.label}
              count={item.count}
              color={item.color}
              nameFontSize={nameFontSize}
              countFontSize={countFontSize}
              uppercase={uppercase}
            />
          ))}
        </div>
      ))}
    </div>
  )
}

function ClassNameCountRow({
  label,
  count,
  color,
  nameFontSize,
  countFontSize,
  uppercase,
}: {
  label: string
  count: number
  color: string
  nameFontSize: string
  countFontSize: string
  uppercase: boolean
}) {
  const rowStyle: CSSProperties = {
    display: 'flex',
    alignItems: 'baseline',
    gap: NAME_COUNT_GAP,
    fontFamily: 'var(--be-font-display)',
    fontSize: nameFontSize,
    letterSpacing: uppercase ? '0.04em' : '0.03em',
    textTransform: uppercase ? 'uppercase' : 'none',
    color,
  }

  return (
    <div style={rowStyle}>
      <span
        style={{
          width: CLASS_NAME_COL_WIDTH,
          flexShrink: 0,
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        }}
      >
        {label}
      </span>
      <span style={{ fontSize: countFontSize, lineHeight: 1, minWidth: '1.1rem' }}>{count}</span>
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