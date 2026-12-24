import path from 'path'
import { fileURLToPath } from 'url'
import { buildConfig } from 'payload'
import { postgresAdapter } from '@payloadcms/db-postgres'
import { sqliteAdapter } from '@payloadcms/db-sqlite'
import { nodemailerAdapter } from '@payloadcms/email-nodemailer'
import { Users, Properties, Ledger, Requests } from './collections/Rentals'
import { Subscriptions } from './collections/Subscriptions'
import { emailEnabled } from './lib/env'

const dirname = path.dirname(fileURLToPath(import.meta.url))
const url = process.env.DATABASE_URL || 'file:./rentflow.db'
const migrations = (dialect: string) => path.resolve(dirname, 'migrations', dialect)

if (!process.env.PAYLOAD_SECRET)
  throw new Error('PAYLOAD_SECRET is not set. Copy .env.example to .env and set it.')

export default buildConfig({
  secret: process.env.PAYLOAD_SECRET,
  // IDs are UUID strings on both databases: the app compares them as strings.
  db: /^postgres(ql)?:/.test(url)
    ? postgresAdapter({
        idType: 'uuid',
        push: false,
        migrationDir: migrations('postgres'),
        pool: { connectionString: url },
      })
    : sqliteAdapter({
        idType: 'uuid',
        push: false,
        migrationDir: migrations('sqlite'),
        client: { url },
      }),
  // There is no admin panel or public API: the app reads and writes through its own route.
  admin: { user: Users.slug, importMap: { autoGenerate: false } },
  email: emailEnabled
    ? nodemailerAdapter({
        defaultFromName: 'RentFlow',
        defaultFromAddress: process.env.SMTP_FROM || process.env.SMTP_USER || 'rentflow@localhost',
        skipVerify: true,
        transportOptions: {
          host: process.env.SMTP_HOST,
          port: Number(process.env.SMTP_PORT || 587),
          secure: process.env.SMTP_PORT === '465',
          // Refuse to send without encryption, except to a local test server.
          requireTLS: !/^(localhost|127\.0\.0\.1)$/.test(process.env.SMTP_HOST!),
          auth: process.env.SMTP_USER
            ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
            : undefined,
        },
      })
    : undefined,
  collections: [Users, Properties, Ledger, Requests, Subscriptions],
  typescript: { outputFile: path.resolve(dirname, 'payload-types.ts') },
})
