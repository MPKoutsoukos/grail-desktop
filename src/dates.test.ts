import { test } from 'node:test'
import assert from 'node:assert/strict'
import { dateGroup, marginDate, shortDate } from './dates.ts'

const now = new Date(2026, 10, 30, 12, 0) // 30 November 2026, noon
const at = (...parts: [number, number, number, number?, number?]) => new Date(...parts).getTime()

test('dateGroup', () => {
  assert.equal(dateGroup(at(2026, 10, 30, 1), now), 'Today')
  assert.equal(dateGroup(at(2026, 10, 29, 23), now), 'Yesterday')
  assert.equal(dateGroup(at(2026, 10, 25), now), 'This week')
  assert.equal(dateGroup(at(2026, 10, 2), now), 'This month')
  assert.equal(dateGroup(at(2026, 5, 2), now), 'June')
  assert.equal(dateGroup(at(2025, 5, 2), now), 'June 2025')
})

test('shortDate', () => {
  assert.equal(shortDate(at(2026, 10, 30, 9, 5), now), '09:05')
  assert.equal(shortDate(at(2026, 2, 3), now), '3 Mar')
  assert.equal(shortDate(at(2025, 2, 3), now), '3 Mar 2025')
})

test('marginDate adds the year after about ten months', () => {
  assert.equal(marginDate(at(2026, 8, 3), now.getTime()), '3 Sep')
  assert.equal(marginDate(at(2025, 11, 3), now.getTime()), '3 Dec 2025')
})
