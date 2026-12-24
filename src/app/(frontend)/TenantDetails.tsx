import { dateString, label, month } from '@/lib/dates'
import { money } from '@/lib/format'
import {
  amounts,
  charges,
  net,
  settlementLabel,
  type DepositReceipt,
  type House,
  type Tenancy,
} from '@/lib/tenancy'

type Props = {
  unit: Tenancy
  deposits: DepositReceipt[]
  logs: (Omit<DepositReceipt, 'date'> & { m: number; day: number })[]
  monthIndex: number
  show: (title: string, id?: number) => void
  updateHouse: (id: number, patch: Partial<House>) => void
}

export default function TenantDetails({
  unit,
  deposits,
  logs,
  monthIndex,
  show,
  updateHouse,
}: Props) {
  return (
    <>
      <h2>
        {unit.name || 'Vacant'} {unit.phone}
      </h2>
      <p>
        {unit.property.name}, {unit.property.city} · {unit.code}
      </p>
      <p>
        Rent: {money(unit.rent)} · {unit.exit ? 'Before settlement' : 'Rent unpaid'}:{' '}
        {money(unit.balance)}
      </p>
      {unit.name && (
        <>
          <em>
            Reference: {unit.reference} · Moved in {unit.since || dateString(month(unit.start))}
            {unit.notice && ` · Notice ${unit.notice}`}
          </em>
          <section className="settlement">
            <h3>Security deposit</h3>
            <div>
              {money(unit.deposit.received)} received of {money(unit.deposit.required)}
            </div>
            {deposits
              .filter((d) => d.id === unit.id)
              .map((d) => (
                <div className="heading" key={d.ref}>
                  <span>
                    {d.date}
                    <em>
                      {d.method} · {d.ref}
                    </em>
                  </span>
                  {money(d.amount)}
                </div>
              ))}
            {!unit.exit && unit.deposit.due > 0 && (
              <button type="button" onClick={() => show('Record deposit', unit.id)}>
                Record deposit · {money(unit.deposit.due)} due
              </button>
            )}
          </section>
          {unit.exit ? (
            <section className="settlement">
              <h3>Final settlement · {unit.exit.date}</h3>
              <p>{unit.exit.reason}</p>
              {amounts.map((k) => (
                <div className="heading" key={k}>
                  {charges[k]}
                  <span>{money(unit.exit![k])}</span>
                </div>
              ))}
              <h3>
                {settlementLabel(unit.exit)} · {money(Math.abs(net(unit.exit)))}
              </h3>
              {!unit.exit.settled && (
                <button
                  type="button"
                  onClick={() => updateHouse(unit.id, { exit: { ...unit.exit!, settled: true } })}
                >
                  {net(unit.exit) > 0 ? 'Mark refund paid' : 'Mark debt paid'}
                </button>
              )}
            </section>
          ) : (
            !monthIndex && (
              <div className="tools flex-wrap">
                <button
                  type="button"
                  onClick={() =>
                    unit.notice
                      ? updateHouse(unit.id, { notice: undefined })
                      : show('Record notice', unit.id)
                  }
                >
                  {unit.notice ? 'Cancel notice' : 'Record notice'}
                </button>
                <button type="button" onClick={() => show('Move out', unit.id)}>
                  Move out
                </button>
              </div>
            )
          )}
          <h3>Rent payment history</h3>
          {logs
            .filter((l) => l.id === unit.id)
            .map((l) => (
              <div className="heading" key={l.ref}>
                <span>
                  {l.day} {label(l.m)}
                  <em>
                    {l.method} · {l.ref}
                  </em>
                </span>
                {money(l.amount)}
              </div>
            ))}
        </>
      )}
      {!!unit.balance && !unit.exit && (
        <button type="button" className="primary" onClick={() => show('Record payment', unit.id)}>
          Record payment
        </button>
      )}
    </>
  )
}
