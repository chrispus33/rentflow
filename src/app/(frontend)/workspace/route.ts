import { after } from 'next/server'
import { createAppAuth } from '@/lib/app-auth'
import { canSignUp, emailEnabled, isOperator } from '@/lib/env'
import { extend, isActive, plans } from '@/lib/subscription'
import { apply, empty, replay, command, Invalid, code, text, today, type Event } from '@/lib/ledger'
import { rentalContext } from '@/collections/Rentals'
import { getPayload } from 'payload'
import config from '@payload-config'
import type { SubscriptionPayment as Payment } from '@/payload-types'
import { z } from 'zod'
const password = z.string().min(10).max(128),
  credentials = z.object({ email: z.email().max(200).toLowerCase(), password }),
  account = credentials.extend({ name: text })
const key = (ref: string | { id: string } | null | undefined) =>
  typeof ref === 'object' ? ref?.id : ref
const respond = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { 'Cache-Control': 'private, no-store' } })
async function manage(action: string, b: Record<string, unknown>, self: string) {
  const db = await getPayload({ config }),
    system = { overrideAccess: true, context: { ...rentalContext }, depth: 0 } as const
  const id = text.parse(b.id)
  if (action === 'account') {
    const change = z.enum(['signOut', 'block', 'unblock']).parse(b.change)
    const target = await db.findByID({ ...system, collection: 'users', id })
    if (target.role !== 'landlord' || id === self) throw new Invalid('Choose another landlord.')
    await db.update({
      ...system,
      collection: 'users',
      id,
      data: { sessions: [], ...(change === 'signOut' ? {} : { disabled: change === 'block' }) },
    })
    return
  }
  const decision = z.enum(['Approved', 'Declined']).parse(b.decision)
  // Matching on Pending means a payment can only ever be counted once.
  const { docs } = await db.update({
    ...system,
    collection: 'subscription-payments',
    where: { and: [{ id: { equals: id } }, { decision: { equals: 'Pending' } }] },
    data: { decision },
  })
  if (!docs[0]) throw new Invalid('This payment was already reviewed.')
  if (decision === 'Declined') return
  const landlord = await db.findByID({
    ...system,
    collection: 'users',
    id: key(docs[0].landlord)!,
  })
  await db.update({
    ...system,
    collection: 'users',
    id: landlord.id,
    data: { paidUntil: extend(landlord.paidUntil, docs[0].plan, today()) },
  })
}
async function accounts<T>(self: string, row: (p: Payment) => T) {
  const db = await getPayload({ config }),
    all = { overrideAccess: true, depth: 0, pagination: false, limit: 0 } as const
  const landlords = (
    await db.find({
      ...all,
      collection: 'users',
      where: { and: [{ role: { equals: 'landlord' } }, { id: { not_equals: self } }] },
      sort: 'name',
    })
  ).docs
  const pending = (
    await db.find({
      ...all,
      collection: 'subscription-payments',
      where: { decision: { equals: 'Pending' } },
      sort: 'createdAt',
    })
  ).docs
  return {
    accounts: landlords.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      paidUntil: u.paidUntil ?? null,
      active: isActive(u.paidUntil, today()),
      disabled: !!u.disabled,
    })),
    pendingPayments: pending.map((p) => ({
      ...row(p),
      account: landlords.find((u) => u.id === key(p.landlord))?.name ?? 'Unknown',
    })),
  }
}
export async function POST(req: Request) {
  if (
    req.headers.get('x-rentflow') !== 'workspace' ||
    (req.headers.has('sec-fetch-site') && req.headers.get('sec-fetch-site') !== 'same-origin')
  )
    return respond({ error: 'Invalid request.' }, 403)
  const b = await req.json().catch(() => null)
  if (!b || typeof b.action !== 'string') return respond({ error: 'Invalid request.' }, 400)
  const a = b.action,
    auth = await createAppAuth('users'),
    db = auth.payload
  try {
    if (a === 'logout') {
      await auth.logout()
      return respond(null)
    }
    if (a === 'forgot') {
      const { email } = credentials.pick({ email: true }).parse(b)
      if (!emailEnabled)
        throw new Invalid('Password reset email is not set up. Contact whoever runs this site.')
      // Runs after the reply, so its timing does not reveal whether the account exists.
      after(() =>
        db
          .forgotPassword({ collection: 'users', data: { email }, context: { ...rentalContext } })
          .catch((err) => db.logger.error({ err, msg: 'Password reset email failed' })),
      )
      return respond({ sent: true })
    }
    if (a === 'reset')
      await auth.resetPassword(text.parse(b.token), password.parse(b.password), {
        ...rentalContext,
      })
    if (a === 'register') {
      if (!canSignUp(credentials.parse(b).email, b.code))
        throw new Invalid('That invitation code is not valid.')
      await db.create({
        collection: 'users',
        data: { ...account.parse(b), role: 'landlord' },
        context: { ...rentalContext },
        overrideAccess: false,
        depth: 0,
      })
    }
    if (a === 'login' || a === 'register') {
      const { email, password } = credentials.parse(b)
      await auth.login(email, password)
    }
    if (a === 'refresh') await auth.refresh()
    const user = await auth.current()
    if (!user) return respond(null, 401)
    const opts = { user, context: { ...rentalContext }, overrideAccess: false, depth: 0 } as const
    const system = { overrideAccess: true, context: { ...rentalContext }, depth: 0 } as const
    const payer =
      user.role === 'caretaker'
        ? await db.findByID({ ...system, collection: 'users', id: key(user.manager)! })
        : user
    if (payer.disabled) return respond(null, 401)
    const operator = user.role === 'landlord' && isOperator(user.email),
      active = isOperator(payer.email) || isActive(payer.paidUntil, today())
    const owner = user.role === 'landlord',
      read = { ...opts, pagination: false, limit: 0 }
    const properties = (
      await db.find({ ...read, collection: 'properties', sort: ['createdAt', 'id'] })
    ).docs.map(({ name, city, code, id }) => ({ name, city, code, id }))
    const events = (await db.find({ ...read, collection: 'rental-events', sort: 'sequence' })).docs
    const revision = events.at(-1)?.sequence ?? 0,
      s = empty()
    // A caretaker's property-scoped stream uses the landlord's original indexes.
    for (const e of events) {
      const entry = e.entry as unknown as Event
      replay(s, entry)
    }
    if (!['login', 'register', 'reset', 'load', 'refresh'].includes(a)) {
      if (b.actor !== user.id || b.scope !== key(user.assignment))
        throw new Invalid('Account or property changed. Refresh before saving.')
      if (a === 'account' || a === 'confirmPayment') {
        if (!operator) throw new Invalid('Only the site owner can do that.')
        await manage(a, b, user.id)
        return respond({ saved: true })
      }
      if (a === 'subscribe') {
        if (!owner || operator) throw new Invalid('This account does not need a subscription.')
        const { plan, ref } = z
          .object({
            plan: z.enum(['Monthly', 'Weekly', 'Daily']),
            ref: z
              .string()
              .trim()
              .toUpperCase()
              .regex(/^[A-Z0-9]{8,15}$/),
          })
          .parse(b)
        await db.create({
          ...system,
          collection: 'subscription-payments',
          data: { landlord: user.id, plan, ref, amount: plans[plan].price, decision: 'Pending' },
        })
        return respond({ saved: true })
      }
      if (!active)
        throw new Invalid(
          owner
            ? 'Your subscription is not active. Pay under Settings to make changes.'
            : 'This property is not active. Contact your landlord.',
        )
      if (!owner) {
        const u = s.units[z.number().int().nonnegative().parse(b.id)],
          kind = z.enum(['Maintenance', 'Move in', 'Move out']).parse(b.kind)
        if (
          a !== 'request' ||
          !u ||
          u.exit ||
          !properties[0] ||
          (kind === 'Move in' && (u.name || u.maintenance)) ||
          (kind === 'Move out' && !u.name)
        )
          throw new Invalid('Select an eligible house.')
        await db.create({
          ...opts,
          collection: 'caretaker-requests',
          data: {
            owner: key(user.manager)!,
            property: properties[0].id,
            sender: user.id,
            kind,
            house: u.no,
            details: z.string().trim().min(2).max(600).parse(b.details),
          },
        })
      } else if (a === 'Add property') {
        const data = z.object({ name: text, city: text, code }).parse(b)
        await db.create({
          ...opts,
          collection: 'properties',
          data: { ...data, identity: user.id + ':' + data.code, owner: user.id },
        })
      } else if (a === 'createStaff' || a === 'editStaff') {
        const assignment = properties.find((p) => p.id === b.assignment)?.id
        if (!assignment) throw new Invalid('Select a property.')
        if (a === 'createStaff')
          await db.create({
            ...opts,
            collection: 'users',
            data: { ...account.parse(b), assignment, manager: user.id, role: 'caretaker' },
          })
        else {
          const id = text.parse(b.id)
          if (id === user.id) throw new Invalid('Invalid caretaker.')
          await db.update({
            ...opts,
            collection: 'users',
            id,
            data: {
              assignment,
              disabled: z.boolean().parse(b.disabled),
              ...(b.password
                ? { password: password.parse(b.password), sessions: [] }
                : b.disabled
                  ? { sessions: [] }
                  : {}),
            },
          })
        }
      } else if (a === 'due')
        await db.update({
          ...opts,
          collection: 'users',
          id: user.id,
          data: { due: z.number().int().min(1).max(28).parse(b.due) },
        })
      else if (a === 'decision')
        await db.update({
          ...opts,
          collection: 'caretaker-requests',
          id: text.parse(b.id),
          data: { decision: z.enum(['Approved', 'Declined']).parse(b.decision) },
        })
      else {
        if (b.revision !== revision) throw new Invalid('Records changed. Refresh before saving.')
        const c = command.parse(b),
          entry = apply(s, c)
        if (entry.next) entry.nextIndex = s.units.length
        const property = properties[(entry.unit ?? s.units[entry.id]).p]?.id
        if (!property) throw new Invalid('Choose a property.')
        await db.create({
          ...opts,
          collection: 'rental-events',
          data: {
            property,
            owner: user.id,
            kind: c.action,
            sequence: revision + 1,
            identity: user.id + ':' + (revision + 1),
            entry: JSON.parse(JSON.stringify(entry)),
          },
        })
      }
      return respond({ saved: true })
    }
    const requests = (
      await db.find({ ...read, collection: 'caretaker-requests', sort: '-createdAt' })
    ).docs
      .filter((r) => owner || key(r.sender) === user.id)
      .map((r) => ({
        id: r.id,
        house: r.house,
        property: key(r.property),
        sender: key(r.sender),
        kind: r.kind,
        details: r.details,
        decision: r.decision,
        date: r.createdAt.slice(0, 10),
      }))
    const common = {
      actor: user.id,
      assignment: key(user.assignment),
      name: user.name,
      role: user.role,
      properties,
      requests,
    }
    if (!owner)
      return respond({
        ...common,
        houses: s.units.flatMap((u, id) => {
          if (!u || u.exit) return []
          const paid = s.logs.reduce((sum, l) => (l.id === id && !l.m ? sum + l.amount : sum), 0)
          return [
            {
              id,
              no: u.no,
              name: u.name,
              phone: u.phone,
              status: u.maintenance
                ? 'Maintenance'
                : !u.name
                  ? 'Vacant'
                  : Math.round(paid * 100) >= Math.round(u.rent * 100)
                    ? 'Paid'
                    : paid
                      ? 'Partial'
                      : 'Unpaid',
            },
          ]
        }),
      })
    const staff = (
      await db.find({ ...read, collection: 'users', where: { manager: { equals: user.id } } })
    ).docs.map((u) => ({
      name: u.name,
      id: u.id,
      email: u.email,
      assignment: key(u.assignment),
      disabled: !!u.disabled,
    }))
    const activity = events
      .slice(-50)
      .reverse()
      .map((e) => ({
        id: e.id,
        kind: e.kind,
        date: e.createdAt,
        property: key(e.property),
        house: s.units[(e.entry as unknown as Event).id]?.no,
      }))
    const paymentRow = (p: Payment) => ({
      id: p.id,
      plan: p.plan,
      amount: p.amount,
      ref: p.ref,
      decision: p.decision ?? 'Pending',
      date: p.createdAt.slice(0, 10),
    })
    const payments = (
      await db.find({
        ...system,
        collection: 'subscription-payments',
        where: { landlord: { equals: user.id } },
        sort: '-createdAt',
        limit: 12,
      })
    ).docs.map(paymentRow)
    const subscription = {
      operator,
      active,
      paidUntil: user.paidUntil ?? null,
      payTo: process.env.PAY_TO ?? '',
      payments,
    }
    return respond({
      ...common,
      ...(operator ? await accounts(user.id, paymentRow) : {}),
      subscription,
      ...s,
      staff,
      activity,
      revision,
      due: user.due ?? 5,
    })
  } catch (e) {
    return respond(
      {
        error:
          e instanceof Invalid
            ? e.message
            : a === 'login'
              ? 'Check your email and password or contact your landlord.'
              : a === 'reset'
                ? 'This reset link is invalid or has expired. Request a new one.'
                : e instanceof z.ZodError
                  ? 'Check the submitted fields, dates and amounts.'
                  : a === 'register'
                    ? 'Unable to create account. Try signing in or using another email.'
                    : 'Unable to save or load records. Check for duplicates and refresh.',
      },
      400,
    )
  }
}
