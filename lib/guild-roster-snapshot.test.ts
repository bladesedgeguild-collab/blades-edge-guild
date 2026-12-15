import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { formatGrowthDelta } from '@/lib/roster-baseline'
import { computeGuildRosterSnapshot } from '@/lib/guild-roster-snapshot'

describe('guild roster snapshot', () => {
  it('builds headline, 60s, closing in, and wanted note', () => {
    const snap = computeGuildRosterSnapshot([
      { level: 60, class: 'WARRIOR', race: 'Human', rank_name: 'Veteran', last_online_days: 2 },
      { level: 58, class: 'MAGE', race: 'Gnome', rank_name: 'Member', last_online_days: 5 },
      { level: 56, class: 'ROGUE', race: 'Human', rank_name: 'Member', last_online_days: 10 },
      { level: 42, class: 'PALADIN', race: 'Dwarf', rank_name: 'Fresh Recruit', last_online_days: 3 },
      { level: 41, class: 'PRIEST', race: 'Human', rank_name: 'Fresh Recruit', last_online_days: 4 },
    ])

    assert.equal(snap.activeCount, 5)
    assert.equal(snap.hasOnlineTelemetry, true)
    assert.equal(snap.onlineLastWeek, 4)
    assert.equal(snap.level60Count, 1)
    assert.equal(snap.closingInCount, 2)
    assert.ok(snap.wantedNote40?.includes('wanted!'))
    assert.equal(snap.medianLevel, 56)
    assert.equal(snap.classTable.length, 5)
    assert.ok(snap.levelBracketLine.includes('60: 1'))
    assert.ok(snap.rarestClassNote?.includes('rarest'))
    assert.equal(snap.levelSteps.find((s) => s.label === 'Characters')?.display, '5')
    assert.equal(snap.levelSteps.some((s) => s.label === 'Lv 20+'), false)
  })

  it('ignores sentinel last_online_days from GRM', () => {
    const snap = computeGuildRosterSnapshot([
      { level: 10, class: 'HUNTER', race: 'Night Elf', last_online_days: 9999 },
    ])
    assert.equal(snap.hasOnlineTelemetry, false)
    assert.equal(snap.onlineLastWeek, 0)
  })

  it('formats Nov 11 growth deltas', () => {
    assert.equal(formatGrowthDelta(98, 231), '98 → 231, +133')
    assert.equal(formatGrowthDelta(6, 24, { baselineApprox: true }), '~6 → 24, +18')
    assert.equal(formatGrowthDelta(14.5, 28.5, { decimals: 1 }), '14.5 → 28.5, +14.0')
  })
})