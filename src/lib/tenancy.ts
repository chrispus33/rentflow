export const methods = ['M-Pesa', 'Equity Bank', 'Cash']

export type Settlement = {
  date: string
  reason: string
  deposit: number
  arrears: number
  water: number
  electricity: number
  repairs: number
  settled: boolean
}
export type House = {
  p: number
  no: string
  rent: number
  depositRequired?: number
  name: string
  phone: string
  start: number
  since?: string
  notice?: string
  maintenance?: boolean
  exit?: Settlement
}
export function net(s: Settlement) {
  return Math.round((s.deposit - s.arrears - s.water - s.electricity - s.repairs) * 100) / 100
}
export function vacate(
  houses: House[],
  id: number,
  exit: Settlement,
  maintenance: boolean,
): House[] {
  const house = houses[id]
  if (!house.name || house.exit) throw new Error('Only an active tenant can move out')
  // Keep previous indexes immutable: receipts reference the tenancy, not the door number.
  return [
    ...houses.map((h, i) => (i === id ? { ...h, exit } : h)),
    {
      p: house.p,
      no: house.no,
      rent: house.rent,
      name: '',
      phone: '',
      start: 0,
      since: exit.date,
      maintenance,
    },
  ]
}

export type DepositReceipt = {
  id: number
  date: string
  amount: number
  method: string
  ref: string
  /** Rent month as YYYY-MM. Older receipts have none and count towards the month of `date`. */
  month?: string
}
export type RentReceipt = DepositReceipt & { m: number }
export function depositAccount(house: House, id: number, receipts: DepositReceipt[]) {
  const required = house.depositRequired ?? house.rent
  const received = receipts.reduce(
    (sum, r) => (r.id === id ? sum + Math.round(r.amount * 100) : sum),
    0,
  )
  return { required, received: received / 100, due: (Math.round(required * 100) - received) / 100 }
}

export function settlementLabel(s: Settlement) {
  return net(s) === 0
    ? 'No balance'
    : s.settled
      ? net(s) > 0
        ? 'Refunded'
        : 'Debt paid'
      : net(s) > 0
        ? 'Refund due'
        : 'Debt due'
}

export const charges = {
  deposit: 'Deposit held',
  arrears: 'Outstanding rent',
  water: 'Water',
  electricity: 'Electricity',
  repairs: 'Repairs',
} as const
export const amounts = Object.keys(charges) as (keyof typeof charges)[]

/** A house with its current or former tenant and that month's rent position. */
export type Tenancy = House & {
  id: number
  code: string
  reference: string
  property: { name: string; city: string; code: string }
  deposit: ReturnType<typeof depositAccount>
  paid: number
  balance: number
  status: string
}
