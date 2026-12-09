/** Open riveted shield and sword, traced from the guild crest. */
export function GuildWatermark() {
  return (
    // The crest is a vector trace. An img keeps the curves sharp at this size.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/images/guild-crest-mark.svg"
      alt=""
      aria-hidden="true"
      draggable={false}
      className="guild-watermark"
    />
  )
}
