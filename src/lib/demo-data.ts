import { dateString, month, now } from './dates'
import { methods, type DepositReceipt, type House } from './tenancy'

export const properties = [
  { name: 'Sunrise Apartments', city: 'Nairobi', code: 'SUN' },
  { name: 'Greenview Estate', city: 'Nakuru', code: 'GRN' },
  { name: 'Palm Court', city: 'Mombasa', code: 'PAL' },
]

const names =
  'James Mwangi,Mary Wanjiku,Peter Otieno,Grace Akinyi,David Kamau,Sarah Njeri,Brian Kiptoo,Lucy Wambui,John Maina,Faith Mutua,Paul Kimani,Joy Wairimu,Michael Omondi,Caroline Chebet,Jane Muthoni,Kevin Ouma,Ann Nyambura,Joseph Karanja,Diana Mumo,Daniel Kariuki,Agnes Atieno,Mark Njoroge,Esther Wanjiru,Samuel Odhiambo'.split(
    ',',
  )
export const houses: House[] = Array.from({ length: 27 }, (_, i) => ({
  p: i % 3,
  no: 'ABC'[Math.floor(i / 9)] + `0${1 + (Math.floor(i / 3) % 3)}`,
  rent: [25000, 18000, 20000, 30000, 15000, 24000][i % 6],
  name: names[i] || '',
  phone: '',
  start: -16,
}))
export const sampleDeposits: DepositReceipt[] = houses.flatMap((u, id) =>
  u.name && id % 7 !== 2
    ? [
        {
          id,
          date: dateString(month(u.start)),
          amount: id % 5 === 1 ? u.rent / 2 : u.rent,
          method: methods[id % 3],
          ref: `DEP${1001 + id}`,
        },
      ]
    : [],
)
export const payments = Array.from({ length: 17 }, (_, j) =>
  houses.flatMap((h, i) => {
    const fraction =
      j === 0
        ? [1, 0.5, 0, 1, 1, 1, 0, 1, 1, 1, 1, 0.5, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1][i]
        : (i * 7 + j) % 24 < [0, 21, 19, 22, 17, 16, 18][j % 7]
          ? 1
          : 0
    return h.name && fraction
      ? [
          {
            id: i,
            m: -j,
            amount: h.rent * fraction,
            method: methods[i % 10 === 7 ? 2 : [1, 4, 6].includes(i % 10) ? 1 : 0],
            ref: `RF${20260 - j}${i + 100}`,
            date: dateString(
              new Date(
                now.getFullYear(),
                now.getMonth() - j,
                j ? 1 + (i % 6) : Math.min(1 + (i % 6), now.getDate()),
              ),
            ),
          },
        ]
      : []
  }),
).flat()
