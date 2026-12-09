/** Pointed shield, its border, and a vertical blade with a crossguard. */
export function GuildWatermark() {
  return (
    <svg
      className="guild-watermark"
      viewBox="0 0 200 260"
      aria-hidden="true"
      focusable="false"
    >
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M100 8
           C152 18 176 40 182 62
           L186 118
           C186 172 158 212 100 248
           C42 212 14 172 14 118
           L18 62
           C24 40 48 18 100 8
           Z
           M100 30
           C140 38 158 54 164 72
           L168 116
           C168 160 146 192 100 220
           C54 192 32 160 32 116
           L36 72
           C42 54 60 38 100 30
           Z"
      />
      <path fill="currentColor" d="M92 46h16v14h-16z" />
      <path fill="currentColor" d="M96 60h8v18h-8z" />
      <path
        fill="currentColor"
        d="M46 82c18-10 36-14 54-14s36 4 54 14l-8 14c-14-8-30-10-46-10s-32 2-46 10z"
      />
      <path fill="currentColor" d="M93 92h14l-3 112-4 12-4-12z" />
      <circle cx="100" cy="22" r="3" fill="currentColor" />
      <circle cx="58" cy="52" r="3" fill="currentColor" />
      <circle cx="142" cy="52" r="3" fill="currentColor" />
      <circle cx="36" cy="100" r="3" fill="currentColor" />
      <circle cx="164" cy="100" r="3" fill="currentColor" />
      <circle cx="42" cy="150" r="3" fill="currentColor" />
      <circle cx="158" cy="150" r="3" fill="currentColor" />
      <circle cx="70" cy="190" r="3" fill="currentColor" />
      <circle cx="130" cy="190" r="3" fill="currentColor" />
      <circle cx="100" cy="214" r="3" fill="currentColor" />
    </svg>
  )
}
