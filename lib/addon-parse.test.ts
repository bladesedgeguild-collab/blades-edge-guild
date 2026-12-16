import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  buildAltGroupsFromCharacters,
  parseBladesEdgeSavedVariables,
} from '@/lib/addon-parse'

const SAMPLE = `
BladesEdgeDB = {
  ["version"] = 1,
  ["account"] = "TESTACCOUNT",
  ["clientBuild"] = "1.60.1",
  ["guildMember"] = true,
  ["guildName"] = "Blades Edge",
  ["settings"] = {
    ["shareEnabled"] = true,
    ["rosterSnapshotEnabled"] = true,
  },
  ["characters"] = {
    ["Kalim"] = {
      name = "Kalim",
      class = "WARRIOR",
      race = "Human",
      level = 22,
      isMain = true,
      hidden = false,
      professions = {
        { name = "Mining", skill = 150 },
        { name = "Blacksmithing", skill = 120 },
      },
    },
    ["Questdor"] = {
      name = "Questdor",
      class = "MAGE",
      race = "Gnome",
      level = 18,
      isMain = false,
      hidden = false,
    },
  },
  ["rosterSnapshot"] = {
    guildName = "Blades Edge",
    bladesEdgeGuild = true,
    capturedAt = "2026-12-01T12:00:00Z",
    entries = {
      { name = "Kalim", class = "Warrior", level = 22, rankName = "Member", rankIndex = 5, lastOnline = "0" },
    },
  },
  ["relay"] = {
    lastSeen = {
      Kalim = "2026-12-15",
    },
  },
}
`

describe('parseBladesEdgeSavedVariables', () => {
  it('reads account, settings, characters, professions, and roster snapshot', () => {
    const parsed = parseBladesEdgeSavedVariables(SAMPLE)
    assert.equal(parsed.accountKey, 'TESTACCOUNT')
    assert.equal(parsed.shareOptIn, true)
    assert.equal(parsed.characters.length, 2)
    assert.equal(parsed.characters[0].name, 'Kalim')
    assert.deepEqual(parsed.characters[0].professions, [
      { name: 'Mining', skill: 150 },
      { name: 'Blacksmithing', skill: 120 },
    ])
    assert.equal(parsed.rosterSnapshot?.entries.length, 1)
    assert.equal(parsed.relayLastSeen.Kalim, '2026-12-15')
  })

  it('builds alt groups from visible characters', () => {
    const parsed = parseBladesEdgeSavedVariables(SAMPLE)
    const group = buildAltGroupsFromCharacters(parsed.accountKey, parsed.characters)
    assert.equal(group.mainName, 'Kalim')
    assert.deepEqual(group.memberNames, ['Kalim', 'Questdor'])
  })

  it('drops characters and roster when not marked Blades Edge guild', () => {
    const outside = SAMPLE.replace('"guildMember"] = true', '"guildMember"] = false')
    const parsed = parseBladesEdgeSavedVariables(outside)
    assert.equal(parsed.characters.length, 0)
    assert.equal(parsed.rosterSnapshot, null)
  })
})