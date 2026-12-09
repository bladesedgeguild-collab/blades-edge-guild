import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { PUBLIC_ROSTER } from '@/data/public-roster'
import { activeSwornKeys, CURRENT_GUILDIE_COUNT, mergeHomepageRoster, splitSwornRoster, type SiteRosterChar } from '@/lib/homepage-roster'
import { fullName } from '@/lib/names'

function site(name: string, last: string, level: number, rank: string, cls = 'MAGE', race = 'Human'): SiteRosterChar {
  return { name, last_name: last, class: cls, race, level, rank_name: rank, professions: [] }
}

describe('homepage roster snapshot', () => {
  it('counts 233 current guildies and leaves departed names out', () => {
    assert.equal(PUBLIC_ROSTER.length, 233)
    assert.equal(CURRENT_GUILDIE_COUNT, 233)
    const avatar = PUBLIC_ROSTER.find((member) => member.name === 'Avatar Odys')
    assert.equal(avatar?.level, 28)
    assert.equal(avatar?.rank, 'Guild Master')

    const merged = mergeHomepageRoster([
      site('Avatar', 'Odys', 23, 'Guild Master'),
      site('Nyxara', 'Starborn', 12, 'Member', 'HUNTER', 'NightElf'),
      site('Rixi', 'Rivetpop', 9, 'Fresh Recruit', 'ROGUE', 'Gnome'),
      site('Lucia', 'DeathBringer', 22, 'Member', 'WARLOCK', 'Gnome'),
    ])

    const names = merged.map((char) => fullName(char.name, char.last_name))
    assert.equal(names.filter((name) => name === 'Avatar Odys').length, 1)
    assert.equal(names.includes('Nyxara Starborn'), false)
    assert.equal(names.includes('Rixi Rivetpop'), false)
    assert.equal(names.filter((name) => name.toLowerCase() === 'lucia deathbringer').length, 1)

    const shownAvatar = merged.find((char) => fullName(char.name, char.last_name) === 'Avatar Odys')
    assert.equal(shownAvatar?.level, 28)
    const lucia = merged.find((char) => fullName(char.name, char.last_name).toLowerCase() === 'lucia deathbringer')
    assert.equal(lucia?.level, 34)
    assert.equal(lucia?.rank_name, 'Trusted Ally')
    const sellaynah = merged.find((char) => fullName(char.name, char.last_name) === 'Sellaynah Sardotheen')
    assert.equal(sellaynah?.class, 'HUNTER')
    assert.equal(sellaynah?.race, 'Skyborne')
    assert.equal(sellaynah?.level, 12)
    assert.equal(sellaynah?.rank_name, 'Trusted Ally')
    assert.equal(merged.length, 233)

    const sworn = activeSwornKeys([
      { name: 'Avatar', last_name: 'Odys' },
      { name: 'Nyxara', last_name: 'Starborn' },
      { name: 'Sellaynah', last_name: 'Sardotheen' },
    ])
    assert.equal(sworn.has('avatar odys') || [...sworn].some((key) => key.includes('avatar')), true)
    assert.equal([...sworn].some((key) => key.includes('nyxara')), false)
    const parts = splitSwornRoster(merged, sworn)
    assert.equal(parts.sworn.some((char) => fullName(char.name, char.last_name) === 'Avatar Odys'), true)
    assert.equal(parts.rest.some((char) => fullName(char.name, char.last_name) === 'Avatar Odys'), false)
    assert.equal(parts.sworn.length + parts.rest.length, 233)
  })
})
