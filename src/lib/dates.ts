// Months are offsets from the current month in Kenya: 0 is this month, -1 is last month.
export const now = new Date(new Date().toLocaleString('en-US', { timeZone: 'Africa/Nairobi' }))
export const month = (i: number) => new Date(now.getFullYear(), now.getMonth() + i, 1)
export const label = (i: number, short = false) =>
  month(i).toLocaleString('en-KE', short ? { month: 'short' } : { month: 'long', year: 'numeric' })
export const dateString = (d: Date) =>
  [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-')
export const today = dateString(now)
export const first = dateString(month(0))
