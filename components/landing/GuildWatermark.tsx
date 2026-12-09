/** Where the crest flourish sits. Each place stays under half the screen. */
export type CrestPlace = 'home' | 'dungeons' | 'detail'

/** Guild crest, tinted gold, used as a quiet flourish on brown pages. */
export function GuildWatermark({ place = 'home' }: { place?: CrestPlace }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/images/guild-crest-mark.webp"
      alt=""
      aria-hidden="true"
      draggable={false}
      className={`guild-watermark guild-watermark-${place}`}
    />
  )
}
