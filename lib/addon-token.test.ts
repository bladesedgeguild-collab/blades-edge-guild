import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  ADDON_UPLOAD_MIN_INTERVAL_MS,
  addonUploadRateLimited,
  generateAddonUploadToken,
  hashAddonToken,
} from '@/lib/addon-token'

describe('addon upload token', () => {
  it('hashes consistently and generates unique plain tokens', () => {
    const a = generateAddonUploadToken()
    const b = generateAddonUploadToken()
    assert.notEqual(a.plain, b.plain)
    assert.equal(hashAddonToken(a.plain), a.hash)
    assert.match(a.plain, /^[A-Za-z0-9_-]+$/)
  })

  it('rate limits within the 10-minute window', () => {
    const now = Date.now()
    const recent = new Date(now - 1000).toISOString()
    assert.equal(addonUploadRateLimited(recent, now), true)
    assert.equal(
      addonUploadRateLimited(new Date(now - ADDON_UPLOAD_MIN_INTERVAL_MS - 1000).toISOString(), now),
      false,
    )
  })
})