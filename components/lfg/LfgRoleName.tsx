import { classColor } from '@/lib/wow-class-colors'

export function LfgRoleName({
  role,
  name,
  characterClass,
  className = '',
  separator = ' ',
}: {
  role: string
  name: string
  characterClass?: string | null
  className?: string
  separator?: string
}) {
  const color = classColor(characterClass)
  return (
    <span className={className}>
      {role}
      {separator}
      <strong style={{ color, fontWeight: 600 }}>{name}</strong>
    </span>
  )
}

export function ColoredCharacterName({
  name,
  characterClass,
  className = '',
}: {
  name: string
  characterClass?: string | null
  className?: string
}) {
  return (
    <span className={className} style={{ color: classColor(characterClass), fontWeight: 600 }}>
      {name}
    </span>
  )
}