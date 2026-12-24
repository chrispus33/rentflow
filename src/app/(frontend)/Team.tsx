import { useState } from 'react'
import type { Account, Subscription, SubscriptionPayment } from '@/lib/subscription'
import type { House, DepositReceipt, RentReceipt } from '@/lib/tenancy'
type Staff = { name: string; email: string; id: string; assignment: string; disabled: boolean }
export type Workspace = {
  subscription?: Subscription
  accounts?: Account[]
  pendingPayments?: (SubscriptionPayment & { account: string })[]
  actor: string
  assignment?: string
  activity: { id: string; date: string; kind: string; property: string; house: string }[]
  name: string
  role: string
  properties: { id: string; name: string; code: string; city: string }[]
  units: House[]
  deposits: DepositReceipt[]
  logs: RentReceipt[]
  revision: number
  due: number
  staff: Staff[]
  houses: { name: string; phone: string; status: string; id: number; no: string }[]
  requests: {
    id: string
    sender: string
    property: string
    house: string
    kind: string
    date: string
    details: string
    decision: string
  }[]
}
export type Save = (a: string, fields: Record<string, unknown>) => Promise<boolean>
type Props = { data: Workspace; save: Save }
function Requests({ data, save }: Props) {
  return (
    <article>
      <h2>Request history</h2>
      {!data.requests.length && <p>No requests yet.</p>}
      {data.requests.map((r) => (
        <section key={r.id} className="mt-4 border-t border-slate-200 pt-4">
          <div className="heading">
            <h3>
              {r.kind} · {data.properties.find((p) => p.id === r.property)?.name} · {r.house}
            </h3>
            <span className="pill">{r.decision}</span>
          </div>
          <em>
            {data.staff?.find((u) => u.id === r.sender)?.name} · {r.date}
          </em>
          <p className="break-words">{r.details}</p>
          {data.role === 'landlord' && r.decision === 'Pending' && (
            <>
              <em>Review only. Make tenancy or house changes separately in Move In & Move Out.</em>
              <div className="tools mt-3">
                {['Approved', 'Declined'].map((decision) => (
                  <button key={decision} onClick={() => save('decision', { id: r.id, decision })}>
                    {decision === 'Approved' ? 'Approve' : 'Decline'}
                  </button>
                ))}
              </div>
            </>
          )}
        </section>
      ))}
    </article>
  )
}
export function Caretaker({ data, save, logout }: Props & { logout: () => void }) {
  const [id, setId] = useState<number | null>(null)
  const house = data.houses.find((h) => h.id === id)
  return (
    <div className="mx-auto grid max-w-5xl gap-6 p-6">
      <header className="mb-0">
        <h1>RentFlow</h1>
        <button onClick={logout}>Sign out</button>
      </header>
      <article>
        <h2>
          {data.properties[0]?.name} · {data.properties[0]?.city}
        </h2>
        <p>{data.name} · Caretaker</p>
        <div className="overflow-auto">
          <table>
            <thead>
              <tr>
                {['House', 'Tenant', 'Phone', 'This month', ''].map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.houses.map((h) => (
                <tr key={h.id} onClick={() => setId(h.id)}>
                  <td>{h.no}</td>
                  <td>{h.name || '—'}</td>
                  <td>{h.phone || '—'}</td>
                  <td>
                    <span className={'pill ' + h.status}>{h.status}</span>
                  </td>
                  <td>
                    <button className="link">New request</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!data.houses.length && <p>No houses assigned.</p>}
      </article>
      <Requests data={data} save={save} />
      {house && (
        <div className="shade">
          <form
            className="grid gap-4"
            onSubmit={async (e) => {
              e.preventDefault()
              if (
                await save('request', { id, ...Object.fromEntries(new FormData(e.currentTarget)) })
              )
                setId(null)
            }}
          >
            <h2>Request · House {house.no}</h2>
            <label>
              Type
              <select name="kind">
                <option>Maintenance</option>
                {house.name ? (
                  <option>Move out</option>
                ) : house.status === 'Vacant' ? (
                  <option>Move in</option>
                ) : null}
              </select>
            </label>
            <label>
              Details
              <textarea
                name="details"
                className="mt-2 block w-full rounded-lg border border-slate-300 p-3"
                placeholder="Describe the issue or include tenant details"
                required
                minLength={2}
                maxLength={600}
              />
            </label>
            <button className="primary">Send to landlord</button>
            <button type="button" onClick={() => setId(null)}>
              Cancel
            </button>
          </form>
        </div>
      )}
    </div>
  )
}
export default function Team({ data, save }: Props) {
  const [edit, setEdit] = useState<Staff | null | undefined>()
  return (
    <div className="grid gap-5">
      <article>
        <div className="heading">
          <h2>Caretakers</h2>
          {!!data.properties.length && (
            <button className="primary" onClick={() => setEdit(null)}>
              Add caretaker
            </button>
          )}
        </div>
        <p>
          Each caretaker can view contacts and payment status for one property and send requests.
          They cannot view amounts or change records.
        </p>
        {!data.properties.length && <em>Add a property first.</em>}
        {data.staff.map((u) => (
          <div key={u.id} className="heading mt-3 border-t border-slate-200 pt-3">
            <span>
              {u.name} · {data.properties.find((p) => p.id === u.assignment)?.name}
              <em>
                {u.email} · {u.disabled ? 'Disabled' : 'Active'}
              </em>
            </span>
            <button onClick={() => setEdit(u)}>Manage</button>
          </div>
        ))}
      </article>
      <Requests data={data} save={save} />
      <article>
        <h2>Recent rental activity</h2>
        <em>Last 50 ledger entries · East Africa Time</em>
        {!data.activity.length && <p>No rental activity yet.</p>}
        {data.activity.map((row) => (
          <div className="heading mt-3 border-t border-slate-100 pt-3" key={row.id}>
            <span>
              {row.kind}
              <em>
                {data.properties.find((p) => p.id === row.property)?.name} · {row.house}
              </em>
            </span>
            <span>
              {new Date(row.date).toLocaleString('en-KE', { timeZone: 'Africa/Nairobi' })}
            </span>
          </div>
        ))}
      </article>
      {edit !== undefined && (
        <div className="shade">
          <form
            className="grid gap-4"
            onSubmit={async (e) => {
              e.preventDefault()
              const f = new FormData(e.currentTarget)
              if (
                await save(edit ? 'editStaff' : 'createStaff', {
                  ...Object.fromEntries(f),
                  id: edit?.id,
                  disabled: f.has('disabled'),
                })
              )
                setEdit(undefined)
            }}
          >
            <h2>{edit?.name || 'Add caretaker'}</h2>
            {!edit && (
              <>
                <label>
                  Name
                  <input name="name" required />
                </label>
                <label>
                  Email
                  <input name="email" type="email" required />
                </label>
              </>
            )}
            <label>
              {edit ? 'Reset password (optional)' : 'Password'}
              <input
                type="password"
                autoComplete="new-password"
                name="password"
                required={!edit}
                minLength={10}
                placeholder="At least 10 characters"
              />
            </label>
            <label>
              Property
              <select name="assignment" defaultValue={edit?.assignment}>
                {data.properties.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} · {p.city}
                  </option>
                ))}
              </select>
            </label>
            {edit && (
              <label className="flex gap-2">
                <input
                  className="m-0 w-auto"
                  type="checkbox"
                  name="disabled"
                  defaultChecked={edit.disabled}
                />
                Disable access
              </label>
            )}
            <button className="primary">Save caretaker</button>
            <button type="button" onClick={() => setEdit(undefined)}>
              Cancel
            </button>
          </form>
        </div>
      )}
    </div>
  )
}
