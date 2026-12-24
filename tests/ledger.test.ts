import { describe, expect, it } from 'vitest'
import { apply, command, empty, Invalid, replay, today } from '@/lib/ledger'
import { net } from '@/lib/tenancy'

const date = today()

/** Runs commands exactly as the server does: validate, apply, then replay the event. */
function workspace() {
  const s = empty()
  const run = (action: string, fields: Record<string, unknown>) => {
    const event = apply(s, command.parse({ action, ...fields }))
    if (event.next) event.nextIndex = s.units.length
    replay(s, event)
  }
  return { s, run }
}
function occupied() {
  const w = workspace()
  w.run('Add house', { property: 0, code: 'a01', rent: 10000, date })
  w.run('Add tenant', { id: 0, name: 'Test Tenant', phone: '', since: date, required: '' })
  return w
}
const pay = (ref: string, amount: number) => ({ id: 0, amount, method: 'M-Pesa', ref, date })
const out = { id: 0, date, reason: 'Relocating', condition: 'Vacant' }
const charges = { arrears: 0, repairs: 0, water: 0, electricity: 0 }

describe('houses and tenants', () => {
  it('normalises house codes and rejects duplicates', () => {
    const { s, run } = occupied()
    expect(s.units[0].no).toBe('A01')
    expect(() => run('Add house', { property: 0, code: 'A01', rent: 1, date })).toThrow(Invalid)
  })
  it('defaults the deposit to one month of rent and allows a waiver', () => {
    expect(occupied().s.units[0].depositRequired).toBe(10000)
    const w = workspace()
    w.run('Add house', { property: 0, code: 'B1', rent: 5000, date })
    w.run('Add tenant', { id: 0, name: 'T', phone: '', since: date, required: 0 })
    expect(w.s.units[0].depositRequired).toBe(0)
  })
  it('does not let a tenant into an occupied or maintenance house', () => {
    const { run } = occupied()
    const tenant = { id: 0, name: 'Second', phone: '', since: date, required: '' }
    expect(() => run('Add tenant', tenant)).toThrow(Invalid)
    const w = workspace()
    w.run('Add house', { property: 0, code: 'B1', rent: 5000, date })
    w.run('Maintenance', { id: 0, enabled: true })
    expect(() => w.run('Add tenant', tenant)).toThrow(Invalid)
  })
})

describe('payments', () => {
  it('accepts partial payments up to the balance, never beyond it', () => {
    const { s, run } = occupied()
    run('Record payment', pay('r1', 4000.5))
    expect(() => run('Record payment', pay('r2', 6000))).toThrow(/exceeds/)
    run('Record payment', pay('r3', 5999.5))
    expect(s.logs.reduce((t, l) => t + l.amount, 0)).toBe(10000)
  })
  it('rejects a receipt number reused across rent and deposits', () => {
    const { run } = occupied()
    run('Record payment', pay('r1', 100))
    expect(() => run('Record deposit', pay('R1', 100))).toThrow(/already used/)
  })
  it('rejects zero, negative and future-dated payments', () => {
    const { run } = occupied()
    expect(() => run('Record payment', pay('a', 0))).toThrow()
    expect(() => run('Record payment', pay('b', -5))).toThrow()
    expect(() => run('Record payment', { ...pay('c', 5), date: '2999-01-01' })).toThrow()
  })
})

describe('move out', () => {
  it('settles against the deposit actually received and reopens the house', () => {
    const { s, run } = occupied()
    run('Record deposit', pay('d1', 8000))
    run('Move out', { ...out, ...charges, repairs: 1500, water: 500 })
    expect(net(s.units[0].exit!)).toBe(6000)
    expect(s.units[0].exit!.settled).toBe(false)
    expect(s.units[1]).toMatchObject({ no: 'A01', name: '', rent: 10000 })
    run('Settle', { id: 0 })
    expect(s.units[0].exit!.settled).toBe(true)
  })
  it('closes the tenancy to further payments', () => {
    const { run } = occupied()
    run('Move out', { ...out, ...charges })
    expect(() => run('Record payment', pay('late', 100))).toThrow(/closed/)
  })
})
