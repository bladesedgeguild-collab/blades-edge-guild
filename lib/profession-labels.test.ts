import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { displayProfessionName, formatProfessionNames, professionsFromCustomNote } from '@/lib/profession-labels'

describe('profession-labels', () => {
  it('parses GRM customNote brackets', () => {
    assert.deepEqual(professionsFromCustomNote(' [Ench]/[Mine]1'), ['Enchanting', 'Mining'])
  })

  it('expands stored abbreviations for display', () => {
    assert.equal(displayProfessionName('Alch'), 'Alchemy')
    assert.equal(displayProfessionName('ALC'), 'Alchemy')
    assert.equal(displayProfessionName('Herbalism'), 'Herbalism')
  })

  it('formats without skill levels', () => {
    assert.equal(
      formatProfessionNames([
        { name: 'Herbalism', skill_level: 1, is_primary: true },
        { name: 'Tailoring', skill_level: 1, is_primary: true },
      ]),
      'Herbalism · Tailoring',
    )
  })
})