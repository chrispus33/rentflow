import { money } from '@/lib/format'
import type { Save, Workspace } from './Team'

export default function Accounts({ data, save }: { data: Workspace; save: Save }) {
  const accounts = data.accounts ?? []
  const pending = data.pendingPayments ?? []
  return (
    <div className="grid gap-5">
      <article>
        <h2>Payments to confirm</h2>
        <p>Check that the money arrived on M-Pesa before you approve. Approving extends access.</p>
        {!pending.length && <em>Nothing waiting.</em>}
        {pending.map((p) => (
          <div className="heading mt-3 border-t border-slate-200 pt-3" key={p.id}>
            <span>
              {p.account} · {p.plan} · {money(p.amount)}
              <em>
                {p.ref} · {p.date}
              </em>
            </span>
            <div className="tools">
              <button
                className="primary"
                onClick={() => save('confirmPayment', { id: p.id, decision: 'Approved' })}
              >
                Approve
              </button>
              <button onClick={() => save('confirmPayment', { id: p.id, decision: 'Declined' })}>
                Decline
              </button>
            </div>
          </div>
        ))}
      </article>
      <article>
        <h2>Landlord accounts</h2>
        <p>
          Sign out ends every session but lets them sign in again. Block also stops them, and their
          caretakers, from signing in. Their records are kept.
        </p>
        {accounts.map((a) => (
          <div className="heading mt-3 border-t border-slate-200 pt-3" key={a.id}>
            <span>
              {a.name}
              <em>
                {a.email} ·{' '}
                {a.disabled
                  ? 'Blocked'
                  : a.active
                    ? `Paid until ${a.paidUntil}`
                    : a.paidUntil
                      ? `Ended ${a.paidUntil}`
                      : 'Not paid'}
              </em>
            </span>
            <div className="tools">
              <button onClick={() => save('account', { id: a.id, change: 'signOut' })}>
                Sign out
              </button>
              <button
                onClick={() =>
                  save('account', { id: a.id, change: a.disabled ? 'unblock' : 'block' })
                }
              >
                {a.disabled ? 'Unblock' : 'Block'}
              </button>
            </div>
          </div>
        ))}
        {!accounts.length && <em>No other landlords yet.</em>}
      </article>
    </div>
  )
}
