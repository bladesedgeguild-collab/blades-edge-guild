import { createHash, randomBytes } from 'node:crypto'

const TOKEN_BYTES = 24

export function generateAddonUploadToken(): { plain: string; hash: string } {
  const plain = randomBytes(TOKEN_BYTES).toString('base64url')
  return { plain, hash: hashAddonToken(plain) }
}

export function hashAddonToken(plain: string): string {
  return createHash('sha256').update(plain, 'utf8').digest('hex')
}

export const ADDON_UPLOAD_MIN_INTERVAL_MS = 10 * 60 * 1000

export function addonUploadRateLimited(lastUsedAt: string | null | undefined, now = Date.now()): boolean {
  if (!lastUsedAt) return false
  const t = Date.parse(lastUsedAt)
  if (!Number.isFinite(t)) return false
  return now - t < ADDON_UPLOAD_MIN_INTERVAL_MS
}