import { Search, ArrowRight, Download, Vault } from 'lucide-react'
import { csv, money } from '@/lib/format'
import { type Tenancy } from '@/lib/tenancy'

type Props = {
  tenants: Tenancy[]
  depositors: Tenancy[]
  depositRows: Tenancy[]
  query: string
  setQuery: (query: string) => void
  show: (title: string, id?: number) => void
}

export default function Deposits({
  tenants,
  depositors,
  depositRows,
  query,
  setQuery,
  show,
}: Props) {
  return (
    <>
      <section className="properties">
        {(['received', 'required', 'due'] as const).map((field, i) => (
          <article key={field}>
            <div className="flex gap-2 items-center">
              <Vault color="#008a78" />
              {['Deposits held', 'Required deposits', 'Still due'][i]}
            </div>
            <strong>{money(tenants.reduce((s, u) => s + u.deposit[field], 0))}</strong>
            <em>{i === 2 ? `${depositors.length} outstanding deposits` : 'Active tenancies'}</em>
          </article>
        ))}
      </section>
      <article className="ledger-panel">
        <div className="heading">
          <h2>Security deposits</h2>
          <div className="tools">
            <label className="control">
              <Search />
              <input
                placeholder="Search tenant or house..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
            <button
              onClick={() =>
                csv([
                  ['Tenant', 'Tenancy', 'Required KES', 'Received KES', 'Due KES'],
                  ...depositRows.map((u) => [
                    u.name,
                    u.reference,
                    u.deposit.required,
                    u.deposit.received,
                    u.deposit.due,
                  ]),
                ])
              }
            >
              <Download />
              Export
            </button>
          </div>
        </div>
        <div className="overflow-auto">
          <table>
            <thead>
              <tr>
                {['Tenant', 'House', 'Required', 'Received', 'Due', 'Status', ''].map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {depositRows.map((u) => {
                const d = u.deposit,
                  state = !d.required
                    ? 'Waived'
                    : !d.due
                      ? 'Paid'
                      : d.received
                        ? 'Partial'
                        : 'Unpaid'
                return (
                  <tr key={u.id} onClick={() => show('Tenant details', u.id)}>
                    <td>
                      {u.name}
                      <em>{u.property.name}</em>
                    </td>
                    <td>{u.code}</td>
                    <td>{money(d.required)}</td>
                    <td>{money(d.received)}</td>
                    <td>{money(d.due)}</td>
                    <td>
                      <span className={'pill ' + state}>{state}</span>
                    </td>
                    <td>
                      <button
                        className="link"
                        onClick={(e) => {
                          e.stopPropagation()
                          show(d.due ? 'Record deposit' : 'Tenant details', u.id)
                        }}
                      >
                        {d.due ? 'Record deposit' : 'Details'}
                        <ArrowRight />
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {!depositRows.length && <p className="text-center p-6">No matching tenants</p>}
        </div>
      </article>
      <p className="muted">
        Deposits are separate from rent. View closed accounts in Move In & Move Out → Former
        tenants.
      </p>
    </>
  )
}
