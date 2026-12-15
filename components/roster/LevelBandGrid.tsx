import { ROSTER_LEVEL_COUNT_FONT_SIZE, ROSTER_LEVEL_LABEL_FONT_SIZE } from '@/components/roster/roster-stat-tokens'

export function LevelBandGrid({
  bands,
  className = '',
  countFontSize = ROSTER_LEVEL_COUNT_FONT_SIZE,
}: {
  bands: { label: string; count: number }[]
  className?: string
  countFontSize?: string
}) {
  return (
    <div
      className={className}
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(72px, 1fr))',
        gap: 8,
      }}
    >
      {bands.map((band) => (
        <div key={band.label} style={{ textAlign: 'center' }}>
          <p
            className="roster-level-band-count"
            style={{
              margin: 0,
              fontFamily: 'monospace',
              fontSize: countFontSize,
              color: '#f0e6c8',
            }}
          >
            {band.count}
          </p>
          <p
            className="roster-level-band-label"
            style={{
              margin: 0,
              fontFamily: 'var(--be-font-display)',
              fontSize: ROSTER_LEVEL_LABEL_FONT_SIZE,
              color: 'rgba(138,122,90,0.7)',
            }}
          >
            Lv {band.label}
          </p>
        </div>
      ))}
    </div>
  )
}