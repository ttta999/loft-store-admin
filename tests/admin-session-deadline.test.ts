import { test } from 'node:test'
import assert from 'node:assert/strict'
import { adminDeadlineDelay } from '../src/lib/adminSessionDeadline.ts'

test('browser lock timing follows server dates without using the local wall clock', () => {
  assert.equal(adminDeadlineDelay('2026-12-03T09:00:00Z', '2026-12-03T09:30:00Z', 125), 1_799_875)
  assert.equal(adminDeadlineDelay('2026-12-03T09:30:00Z', '2026-12-03T09:30:00Z', 10), 0)
  assert.equal(adminDeadlineDelay('invalid', '2026-12-03T09:30:00Z', 0), 0)
})
