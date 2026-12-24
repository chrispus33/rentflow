import { expect, it } from 'vitest'
import { extend, isActive } from '@/lib/subscription'

it('starts from today when nothing is paid or the last period has ended', () => {
  expect(extend(null, 'Weekly', '2026-12-28')).toBe('2027-01-04')
  expect(extend('2026-01-01', 'Monthly', '2026-12-15')).toBe('2027-01-15')
})
it('adds to the time left when paying early', () => {
  expect(extend('2026-12-20', 'Weekly', '2026-12-15')).toBe('2026-12-27')
})
it('adds one day for the daily plan', () => {
  expect(extend(null, 'Daily', '2026-12-31')).toBe('2027-01-01')
  expect(extend('2027-02-28', 'Daily', '2027-02-28')).toBe('2027-03-01')
})
it('ends on the last day of shorter months', () => {
  expect(extend(null, 'Monthly', '2027-01-31')).toBe('2027-02-28')
  expect(extend(null, 'Monthly', '2028-01-31')).toBe('2028-02-29')
})
it('covers the end date itself', () => {
  expect(isActive('2026-12-24', '2026-12-24')).toBe(true)
  expect(isActive('2026-12-23', '2026-12-24')).toBe(false)
  expect(isActive(null, '2026-12-24')).toBe(false)
})
