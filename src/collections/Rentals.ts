import { appUrl } from '@/lib/env'
import type { Access, CollectionConfig, FieldAccess, PayloadRequest, Where } from 'payload'
// Only our Local API handlers can attach this capability. Public REST and GraphQL
// never return raw financial entries, including to signed-in caretakers.
export const rentalContext = { rentFlow: Symbol('rentFlow') }
const internal = (req: PayloadRequest) =>
  req.payloadAPI === 'local' && req.context?.rentFlow === rentalContext.rentFlow
const field: FieldAccess = ({ req }) => internal(req)
const server = { create: field, update: field }
const landlord = (req: PayloadRequest) =>
  internal(req) &&
  req.user?.collection === 'users' &&
  req.user.role === 'landlord' &&
  !req.user.disabled
const scoped =
  (properties = false): Access =>
  ({ req }) => {
    const u = req.user
    if (!internal(req) || u?.collection !== 'users' || u.disabled) return false
    if (u.role === 'landlord') return { owner: { equals: u.id } }
    const id = typeof u.assignment === 'object' ? u.assignment?.id : u.assignment
    if (!id || !u.manager) return false
    return {
      and: [
        { owner: { equals: typeof u.manager === 'object' ? u.manager.id : u.manager } },
        { [properties ? 'id' : 'property']: { equals: id } },
      ],
    } as Where
  }
const owner = () => ({
  name: 'owner',
  type: 'relationship' as const,
  relationTo: 'users' as const,
  required: true,
  index: true,
  access: server,
})
const property = () => ({
  name: 'property',
  type: 'relationship' as const,
  relationTo: 'properties' as const,
  required: true,
  index: true,
  access: server,
})
const staff: Access = ({ req }) =>
  landlord(req)
    ? ({ or: [{ id: { equals: req.user!.id } }, { manager: { equals: req.user!.id } }] } as Where)
    : false
export const Users: CollectionConfig = {
  slug: 'users',
  // No history: it would keep old password hashes and reset codes.
  versions: false,
  auth: {
    maxLoginAttempts: 6,
    lockTime: 600000,
    tokenExpiration: 7200,
    forgotPassword: {
      expiration: 60 * 60 * 1000,
      minRequestInterval: 5 * 60 * 1000,
      generateEmailSubject: () => 'Reset your RentFlow password',
      // The token sits after # so browsers never send it to servers or other sites.
      generateEmailHTML: (
        args,
      ) => `<p>Someone asked to reset the password for your RentFlow account.</p>
<p><a href="${appUrl}/#reset=${args?.token}">Choose a new password</a></p>
<p>The link works once, for one hour. If this wasn't you, ignore this email.</p>`,
    },
  },
  admin: { useAsTitle: 'email' },
  access: {
    admin: () => false,
    create: ({ req }) => internal(req) && (!req.user || landlord(req)),
    read: staff,
    update: staff,
    delete: () => false,
  },
  fields: [
    { name: 'name', type: 'text', required: true },
    {
      name: 'role',
      type: 'select',
      options: ['landlord', 'caretaker'],
      required: true,
      access: server,
    },
    { name: 'manager', type: 'relationship', relationTo: 'users', access: server },
    { name: 'assignment', type: 'relationship', relationTo: 'properties', access: server },
    { name: 'disabled', type: 'checkbox', defaultValue: false, access: server },
    { name: 'due', type: 'number', min: 1, max: 28, defaultValue: 5, access: server },
    // Last day covered by the subscription, as YYYY-MM-DD in Kenyan time.
    { name: 'paidUntil', type: 'text', access: server },
  ],
  hooks: {
    beforeLogin: [
      ({ user }) => {
        if (user.disabled) throw Error('Account disabled')
        return user
      },
    ],
    beforeChange: [
      async ({ data, req, operation, originalDoc }) => {
        if (!internal(req)) throw Error('Account management only')
        if (operation === 'create') {
          data.role = req.user ? 'caretaker' : 'landlord'
          data.manager = req.user?.id ?? null
        }
        const account = { ...originalDoc, ...data }
        const reassigned =
          operation === 'create' ||
          account.assignment !== originalDoc.assignment ||
          account.manager !== originalDoc.manager
        if (account.role === 'caretaker' && reassigned) {
          if (account.manager !== req.user?.id || !account.assignment)
            throw Error('Invalid manager')
          await req.payload.findByID({
            collection: 'properties',
            id: account.assignment,
            depth: 0,
            req,
            user: req.user,
            overrideAccess: false,
            context: rentalContext,
          })
        }
        return data
      },
    ],
  },
}
export const Properties: CollectionConfig = {
  slug: 'properties',
  admin: { useAsTitle: 'name' },
  access: {
    create: ({ req }) => landlord(req),
    read: scoped(true),
    update: () => false,
    delete: () => false,
  },
  fields: [
    owner(),
    { name: 'code', type: 'text', required: true },
    { name: 'name', type: 'text', required: true },
    { name: 'city', type: 'text', required: true },
    { name: 'identity', type: 'text', unique: true, required: true, access: server },
  ],
  hooks: {
    beforeChange: [
      ({ data, req }) => ({
        ...data,
        owner: req.user!.id,
        identity: req.user!.id + ':' + data.code,
      }),
    ],
  },
}
export const Ledger: CollectionConfig = {
  slug: 'rental-events',
  admin: { useAsTitle: 'kind' },
  access: {
    create: ({ req }) => landlord(req),
    read: scoped(),
    update: () => false,
    delete: () => false,
  },
  fields: [
    owner(),
    property(),
    { name: 'kind', type: 'text', required: true },
    { name: 'sequence', type: 'number', required: true, index: true },
    { name: 'identity', type: 'text', unique: true, required: true, access: server },
    { name: 'entry', type: 'json', required: true, access: server },
  ],
  hooks: {
    beforeChange: [
      async ({ data, req }) => {
        await req.payload.findByID({
          collection: 'properties',
          id: data.property,
          depth: 0,
          req,
          user: req.user,
          overrideAccess: false,
          context: rentalContext,
        })
        return { ...data, owner: req.user!.id, identity: req.user!.id + ':' + data.sequence }
      },
    ],
  },
}
export const Requests: CollectionConfig = {
  slug: 'caretaker-requests',
  admin: { useAsTitle: 'kind' },
  access: {
    create: ({ req }) =>
      internal(req) &&
      req.user?.collection === 'users' &&
      req.user.role === 'caretaker' &&
      !req.user.disabled,
    read: scoped(),
    update: ({ req }) => (landlord(req) ? { owner: { equals: req.user!.id } } : false),
    delete: () => false,
  },
  fields: [
    owner(),
    property(),
    { name: 'sender', type: 'relationship', relationTo: 'users', required: true, access: server },
    {
      name: 'kind',
      type: 'select',
      options: ['Maintenance', 'Move in', 'Move out'],
      required: true,
    },
    { name: 'house', type: 'text', required: true },
    { name: 'details', type: 'textarea', required: true, maxLength: 600 },
    {
      name: 'decision',
      type: 'select',
      options: ['Pending', 'Approved', 'Declined'],
      defaultValue: 'Pending',
      access: server,
    },
  ],
  hooks: {
    beforeChange: [
      ({ req, operation, data, originalDoc }) => {
        if (operation === 'update') {
          if (originalDoc.decision !== 'Pending') throw Error('Already reviewed')
          return data
        }
        const u = req.user
        if (u?.collection !== 'users' || !u.assignment || !u.manager) throw Error('No assignment')
        return {
          ...data,
          sender: u.id,
          owner: typeof u.manager === 'object' ? u.manager.id : u.manager,
          property: typeof u.assignment === 'object' ? u.assignment.id : u.assignment,
          decision: 'Pending',
        }
      },
    ],
  },
}
