import { z } from 'zod'
import { net, type House, type DepositReceipt, type RentReceipt, depositAccount } from './tenancy'
export const text = z.string().trim().min(1).max(180),
  code = text.toUpperCase().regex(/^[A-Z0-9]{1,24}$/)
const cash = z.coerce.number().finite().min(0).max(1e10).multipleOf(0.01),
  index = z.number().int().nonnegative()
export const today = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Africa/Nairobi' })
export function offset(d: string) {
  const n = today()
  return (+d.slice(0, 4) - +n.slice(0, 4)) * 12 + Number(d.slice(5, 7)) - Number(n.slice(5, 7))
}
const date = z.iso.date().refine((d) => d <= today())
const receipt = {
  id: index,
  amount: cash.positive(),
  method: z.enum(['M-Pesa', 'Equity Bank', 'Cash']),
  ref: text.toUpperCase(),
  date,
}
export const command = z.discriminatedUnion('action', [
  z.object({ action: z.literal('Add house'), property: index, code, rent: cash.positive(), date }),
  z.object({
    action: z.literal('Add tenant'),
    id: index,
    name: text,
    phone: z.string().max(40),
    since: date,
    required: z.union([z.literal(''), cash]),
  }),
  z.object({
    action: z.literal('Record payment'),
    ...receipt,
    month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
  }),
  z.object({ action: z.literal('Record deposit'), ...receipt }),
  z.object({ action: z.literal('Record notice'), id: index, date: date.nullable() }),
  z.object({ action: z.literal('Maintenance'), id: index, enabled: z.boolean() }),
  z.object({ action: z.literal('Settle'), id: index }),
  z.object({
    action: z.literal('Move out'),
    id: index,
    date,
    reason: text,
    arrears: cash,
    repairs: cash,
    water: cash,
    electricity: cash,
    condition: z.enum(['Vacant', 'Maintenance']),
  }),
])
export type Event = {
  nextIndex?: number
  unit?: House
  next?: House
  receipt?: DepositReceipt
  deposit?: boolean
  id: number
}
export function empty() {
  return {
    units: [] as House[],
    logs: [] as RentReceipt[],
    deposits: [] as DepositReceipt[],
  }
}
export function replay(s: ReturnType<typeof empty>, event: Event) {
  const { unit, next, receipt, id } = event
  if (unit) s.units[id] = { ...unit, start: offset(unit.since!) }
  if (next) s.units[event.nextIndex ?? s.units.length] = { ...next, start: offset(next.since!) }
  if (receipt) {
    if (event.deposit) s.deposits.unshift(receipt)
    else s.logs.unshift({ ...receipt, m: offset(receipt.month ?? receipt.date) })
  }
}
export class Invalid extends Error {}
export function apply(s: ReturnType<typeof empty>, c: z.infer<typeof command>): Event {
  if (c.action === 'Add house') {
    if (s.units.some((u) => u.p === c.property && u.no === c.code))
      throw new Invalid('House already exists.')
    return {
      id: s.units.length,
      unit: {
        p: c.property,
        no: c.code,
        name: '',
        phone: '',
        rent: c.rent,
        since: c.date,
        start: offset(c.date),
      },
    }
  }
  const id = c.id,
    u = s.units[id]
  if (!u) throw new Invalid('Unknown tenancy.')
  if (c.action === 'Settle' && u.exit && !u.exit.settled)
    return { id, unit: { ...u, exit: { ...u.exit, settled: true } } }
  if (u.exit) throw new Invalid('This tenancy is closed.')
  if (!u.name) {
    if (c.action === 'Maintenance') return { id, unit: { ...u, maintenance: c.enabled } }
    if (c.action === 'Add tenant' && !u.maintenance && c.since >= u.since!)
      return {
        id,
        unit: {
          ...u,
          name: c.name,
          phone: c.phone,
          since: c.since,
          depositRequired: c.required === '' ? u.rent : c.required,
        },
      }
    throw new Invalid('Check the vacancy and move-in date.')
  }
  if ('date' in c && c.date && c.date < u.since!) throw new Invalid('Date cannot precede move-in.')
  const account = depositAccount(u, id, s.deposits)
  if (c.action === 'Record notice') return { id, unit: { ...u, notice: c.date || undefined } }
  if (c.action === 'Move out') {
    if (c.date < (u.notice || '') || offset(c.date) !== 0)
      throw new Invalid('Check the move-out date.')
    const { reason, date, arrears, repairs, water, electricity } = c,
      exit = {
        reason,
        date,
        arrears,
        repairs,
        water,
        electricity,
        deposit: account.received,
        settled: false,
      }
    exit.settled = net(exit) === 0
    return {
      id,
      unit: { ...u, exit },
      next: {
        p: u.p,
        no: u.no,
        name: '',
        phone: '',
        rent: u.rent,
        start: 0,
        since: date,
        maintenance: c.condition === 'Maintenance',
      },
    }
  }
  if (c.action === 'Record payment' || c.action === 'Record deposit') {
    const { amount, date, method, ref } = c,
      deposit = c.action === 'Record deposit'
    if ([...s.deposits, ...s.logs].some((l) => l.ref === ref))
      throw new Invalid('Receipt number already used.')
    const month = c.action === 'Record payment' ? c.month : undefined,
      m = offset(month ?? date)
    if (month && (m > 0 || m < offset(u.since!)))
      throw new Invalid('Choose a rent month between move-in and this month.')
    const due = deposit
      ? account.due
      : u.rent - s.logs.reduce((sum, l) => (l.id === id && l.m === m ? sum + l.amount : sum), 0)
    if (Math.round(amount * 100) > Math.round(due * 100))
      throw new Invalid('Amount exceeds the outstanding balance.')
    return { id, receipt: { id, amount, date, method, ref, month }, deposit }
  }
  throw new Invalid('Invalid tenancy change.')
}
