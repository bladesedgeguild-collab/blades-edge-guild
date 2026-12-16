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
  it('reads account, settings, characters, and roster snapshot', () => {
    const parsed = parseBladesEdgeSavedVariables(SAMPLE)
    assert.equal(parsed.accountKey, 'TESTACCOUNT')
    assert.equal(parsed.shareOptIn, true)
    assert.equal(parsed.characters.length, 2)
    assert.equal(parsed.characters[0].name, 'Kalim')
    assert.equal(parsed.rosterSnapshot?.entries.length, 1)
    assert.equal(parsed.relayLastSeen.Kalim, '2026-12-15')
  })

  it('builds alt groups from visible characters', () => {
    const parsed = parseBladesEdgeSavedVariables(SAMPLE)
    const group = buildAltGroupsFromCharacters(parsed.accountKey, parsed.characters)
    assert.equal(group.mainName, 'Kalim')
    assert.deepEqual(group.memberNames, ['Kalim', 'Questdor'])
  })
})