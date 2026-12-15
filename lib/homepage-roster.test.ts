import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  formatRosterAsOf,
  mergeHomepageRoster,
  rosterActiveKeys,
  splitSwornRoster,
  swornIdentityKeysFromCharacters,
  type SiteRosterChar,
} from '@/lib/homepage-roster'
import { fullName } from '@/lib/names'

function site(name: string, last: string, level: number, rank: string, cls = 'MAGE', race = 'Human'): SiteRosterChar {
  return { name, last_name: last, class: cls, race, level, rank_name: rank, rank_index: 9, professions: [] }
}

describe('homepage live roster', () => {
  it('builds the public list from active database rows', () => {
    const merged = mergeHomepageRoster([
      site('Avatar', 'Odys', 23, 'Guild Master', 'MAGE', 'Human'),
      site('Warden', 'X', 10, 'Fresh Recruit', 'WARRIOR', 'Human'),
      site('Warden', 'Rivertop', 12, 'Member', 'PALADIN', 'Human'),
    ])

    assert.equal(merged.length, 3)
    const names = merged.map((char) => fullName(char.name, char.last_name))
    assert.equal(names.includes('Warden X'), true)
    assert.equal(names.includes('Warden Rivertop'), true)

    const keys = rosterActiveKeys(merged)
    assert.equal(keys.size, 3)
    const sworn = swornIdentityKeysFromCharacters([
      { name: 'Avatar', last_name: 'Odys', claimed_by: 'u1', user_id: 'u1' },
      { name: 'Warden', last_name: 'X', claimed_by: 'u2', user_id: null },
      { name: 'Ghost', last_name: 'Gone', claimed_by: null, user_id: null, left_guild_at: '2026-01-01' },
      { name: 'Alt', last_name: 'Only', claimed_by: 'u1', user_id: null },
    ])
    assert.equal(sworn.size, 3)

    const parts = splitSwornRoster(merged, sworn)
    assert.equal(parts.sworn.length, 2)
    assert.equal(parts.rest.length, 1)
  })

  it('counts alts with claimed_by only toward sworn keys', () => {
    const keys = swornIdentityKeysFromCharacters([
      { name: 'Main', last_name: 'One', claimed_by: 'u1', user_id: 'u1' },
      { name: 'Alt', last_name: 'Two', claimed_by: 'u1', user_id: null },
    ])
    assert.equal(keys.size, 2)
  })

  it('formats roster as-of from character updated timestamps', () => {
    assert.equal(formatRosterAsOf([]), 'live roster')
    const label = formatRosterAsOf(['2026-12-01T00:00:00Z', '2026-12-08T12:00:00Z'])
    assert.equal(label, 'December 8, 2026')
  })
})