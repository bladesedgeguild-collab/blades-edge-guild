/** Guild crest, smoothly enlarged and tinted, used as the brown-page watermark. */
export function GuildWatermark() {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/images/guild-crest-mark.webp"
      alt=""
      aria-hidden="true"
      draggable={false}
      className="guild-watermark"
    />
  )
}
