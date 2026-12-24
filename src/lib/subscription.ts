export const plans = {
  Monthly: { price: 2500, period: 'month' },
  Weekly: { price: 750, period: 'week' },
  Daily: { price: 100, period: 'day' },
} as const
export type Plan = keyof typeof plans

/** Adds one paid period, continuing from the current end date if it has not passed yet. */
export function extend(paidUntil: string | null | undefined, plan: Plan, today: string) {
  const from = paidUntil && paidUntil > today ? paidUntil : today
  const [year, month, day] = from.split('-').map(Number)
  const end =
    plan !== 'Monthly'
      ? new Date(Date.UTC(year, month - 1, day + (plan === 'Weekly' ? 7 : 1)))
      : // Day 0 is the last day of the month before, so 31 January runs to the end of February.
        new Date(
          Date.UTC(year, month, Math.min(day, new Date(Date.UTC(year, month + 1, 0)).getUTCDate())),
        )
  return end.toISOString().slice(0, 10)
}
export const isActive = (paidUntil: string | null | undefined, today: string) =>
  !!paidUntil && paidUntil >= today

export type SubscriptionPayment = {
  id: string
  plan: Plan
  amount: number
  ref: string
  decision: string
  date: string
}
export type Subscription = {
  operator: boolean
  active: boolean
  paidUntil: string | null
  payTo: string
  payments: SubscriptionPayment[]
}
export type Account = {
  id: string
  name: string
  email: string
  paidUntil: string | null
  active: boolean
  disabled: boolean
}
