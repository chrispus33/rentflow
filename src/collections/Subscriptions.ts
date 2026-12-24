import type { CollectionConfig } from 'payload'

const never = () => false

// Only the workspace route touches these, after checking who is asking.
export const Subscriptions: CollectionConfig = {
  slug: 'subscription-payments',
  access: { create: never, read: never, update: never, delete: never },
  fields: [
    { name: 'landlord', type: 'relationship', relationTo: 'users', required: true, index: true },
    { name: 'plan', type: 'select', options: ['Monthly', 'Weekly', 'Daily'], required: true },
    { name: 'amount', type: 'number', required: true },
    { name: 'ref', type: 'text', required: true, unique: true },
    {
      name: 'decision',
      type: 'select',
      options: ['Pending', 'Approved', 'Declined'],
      defaultValue: 'Pending',
      index: true,
    },
  ],
}
