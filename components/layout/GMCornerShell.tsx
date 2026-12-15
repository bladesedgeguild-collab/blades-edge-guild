import GMCorner from '@/components/GMCorner'
import { GM_CORNER_QUOTE } from '@/lib/gm-corner-quote'

/** Shared GM corner quote on member and officer pages. */
export function GMCornerShell() {
  return <GMCorner quote={GM_CORNER_QUOTE} scrollActivate />
}