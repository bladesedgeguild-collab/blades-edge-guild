import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { OWNER_USER_ID, isExcludedOwnerAlt, isTiedToOwnerAccount } from '@/lib/guild-owner'

describe('guild-owner marquee filter', () => {
  it('flags owner alts by claimed_by or user_id', () => {
    assert.equal(
      isExcludedOwnerAlt({
        claimed_by: OWNER_USER_ID,
        user_id: null,
        is_main: false,
        name: 'Gogh',
        last_name: 'Test',
      }),
      true,
    )
    assert.equal(
      isExcludedOwnerAlt({
        claimed_by: null,
        user_id: OWNER_USER_ID,
        is_main: false,
        name: 'Aeminami',
        last_name: 'Test',
      }),
      true,
    )
  })

  it('keeps Avatar Odys once', () => {
    assert.equal(
      isExcludedOwnerAlt({
        claimed_by: OWNER_USER_ID,
        user_id: OWNER_USER_ID,
        is_main: false,
        name: 'Avatar',
        last_name: 'Odys',
      }),
      false,
    )
  })

  it('does not flag other accounts', () => {
    assert.equal(isTiedToOwnerAccount({ claimed_by: 'other', user_id: null }), false)
    assert.equal(
      isExcludedOwnerAlt({
        claimed_by: 'other',
        user_id: null,
        is_main: false,
        name: 'Warden',
        last_name: 'X',
      }),
      false,
    )
  })
})