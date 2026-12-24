import { ArrowRight, Clock3, CircleDollarSign, Building2, Wallet } from 'lucide-react'
import { money } from '@/lib/format'
import { methods, type Tenancy } from '@/lib/tenancy'

type Props = {
  list: Tenancy[]
  former: Tenancy[]
  tenants: Tenancy[]
  vacant: Tenancy[]
  notices: Tenancy[]
  maintenance: Tenancy[]
  refunds: Tenancy[]
  debts: Tenancy[]
  paid: number
  expected: number
  collectedPercent: number
  late: boolean
  monthIndex: number
  transactions: unknown[]
  channels: number[]
  bars: { name: string; expected: number; paid: number }[]
  step: number
  onOpenTenancies: () => void
}

const colors = ['#009784', '#4559c5', '#ffb64d']

export default function Overview({
  list,
  former,
  tenants,
  vacant,
  notices,
  maintenance,
  refunds,
  debts,
  paid,
  expected,
  collectedPercent,
  late,
  monthIndex,
  transactions,
  channels,
  bars,
  step,
  onOpenTenancies,
}: Props) {
  return (
    <>
      <section className="stats">
        {['Rent collected', 'Expected rent', 'Outstanding', 'Occupancy'].map((s, i) => {
          const Icon = [Wallet, CircleDollarSign, Clock3, Building2][i]
          return (
            <article key={s}>
              <div className="flex items-center gap-2">
                <i>
                  <Icon />
                </i>
                {s}
              </div>
              <strong>
                {i === 3 ? (
                  <>
                    {tenants.length} <span>/ {list.length}</span>
                  </>
                ) : (
                  money([paid, expected, list.reduce((s, u) => s + u.balance, 0)][i])
                )}
              </strong>
              {i === 0 ? (
                <div className="flex items-center gap-2">
                  <div className="track">
                    <div style={{ width: collectedPercent + '%' }} />
                  </div>
                  {collectedPercent}%
                </div>
              ) : (
                <em>
                  {
                    [
                      null,
                      !monthIndex && former.length
                        ? 'Includes closed tenancies'
                        : `${tenants.length} occupied houses`,
                      !monthIndex && former.length
                        ? 'Active tenancies only'
                        : `${list.filter((u) => u.balance).length} tenants ${late ? 'overdue' : 'with balance'}`,
                      `${vacant.length} vacant houses`,
                    ][i]
                  }
                </em>
              )}
            </article>
          )
        })}
      </section>
      {!monthIndex && !!(notices.length + maintenance.length + former.length) && (
        <button className="turnover" onClick={() => onOpenTenancies()}>
          {notices.length} on notice · {maintenance.length} in maintenance · {refunds.length}{' '}
          pending refunds · {debts.length} debts · Vacant rent{' '}
          {money(vacant.reduce((s, u) => s + u.rent, 0))}/mo <ArrowRight />
        </button>
      )}
      <section className="charts">
        <article>
          <div className="heading">
            <h2>Rent collection</h2>
            <span className="muted">Last 6 months</span>
          </div>
          <div className="legend">
            <span>
              <b />
              Collected
            </span>
            <span>
              <b />
              Expected
            </span>
          </div>
          <div className="plot">
            {[4, 3, 2, 1, 0].map((n) => (
              <div className="gridline" key={n}>
                <span>{n ? (step * n) / 1000 + 'k' : '0'}</span>
              </div>
            ))}
            <div className="bars">
              {bars.map((b) => (
                <div key={b.name} tabIndex={0}>
                  <i style={{ height: (100 * b.paid) / (4 * step) + '%' }} />
                  <i style={{ height: (100 * b.expected) / (4 * step) + '%' }} />
                  <span>{b.name}</span>
                  <section>
                    {b.name}
                    <br />
                    Collected: {money(b.paid)}
                    <br />
                    Expected: {money(b.expected)}
                  </section>
                </div>
              ))}
            </div>
          </div>
        </article>
        <article>
          <h2>Payment methods</h2>
          <div
            className="method-ring"
            style={{
              background: paid
                ? `conic-gradient(${colors[0]} 0 ${(360 * channels[0]) / paid}deg,${colors[1]} 0 ${(360 * (channels[0] + channels[1])) / paid}deg,${colors[2]} 0)`
                : '#edf1f3',
            }}
          >
            <div>
              <strong>{transactions.length}</strong>
              <em>Payments</em>
            </div>
          </div>
          {methods.map((s, i) => (
            <div className="channel" key={s}>
              <b style={{ background: colors[i] }} />
              {s}
              <span>{money(channels[i])}</span>
              <em>{paid ? Math.round((channels[i] / paid) * 100) : 0}%</em>
            </div>
          ))}
        </article>
      </section>
    </>
  )
}
