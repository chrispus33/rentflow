import { useState } from 'react'
import { money } from '@/lib/format'
import { plans, type Plan, type Subscription as Details } from '@/lib/subscription'
import type { Save } from './Team'

export default function Subscription({ details, save }: { details: Details; save: Save }) {
  const [plan, setPlan] = useState<Plan>('Monthly')
  return (
    <article className="mt-5">
      <h2>Subscription</h2>
      <p>
        {details.active
          ? `Paid until ${details.paidUntil}.`
          : details.paidUntil
            ? `Ended on ${details.paidUntil}. You can still view and export records, but not change them.`
            : 'Not paid yet. Pay for a plan to start adding records.'}
      </p>
      <form
        className="grid gap-4"
        onSubmit={async (e) => {
          e.preventDefault()
          const form = e.currentTarget
          if (await save('subscribe', Object.fromEntries(new FormData(form)))) form.reset()
        }}
      >
        <label>
          Plan
          <select name="plan" value={plan} onChange={(e) => setPlan(e.target.value as Plan)}>
            {(Object.keys(plans) as Plan[]).map((name) => (
              <option key={name} value={name}>
                {name} · {money(plans[name].price)} per {plans[name].period}
              </option>
            ))}
          </select>
        </label>
        <p>
          Send {money(plans[plan].price)} to{' '}
          {details.payTo || 'the number given by whoever runs this site'}, then enter the M-Pesa
          code from your confirmation message.
        </p>
        <label>
          M-Pesa code
          <input
            name="ref"
            required
            pattern="[A-Za-z0-9]{8,15}"
            title="8 to 15 letters and numbers"
          />
        </label>
        <button className="primary">Send for confirmation</button>
      </form>
      {details.payments.map((p) => (
        <div className="heading mt-3 border-t border-slate-200 pt-3" key={p.id}>
          <span>
            {p.plan} · {money(p.amount)}
            <em>
              {p.ref} · {p.date}
            </em>
          </span>
          <span className="pill">{p.decision}</span>
        </div>
      ))}
    </article>
  )
}
