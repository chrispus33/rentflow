import path from 'path'
import { fileURLToPath } from 'url'
import { buildConfig } from 'payload'
import { postgresAdapter } from '@payloadcms/db-postgres'
import { sqliteAdapter } from '@payloadcms/db-sqlite'
import { en } from '@payloadcms/translations/languages/en'
import { Admins } from './collections/Admins'
import { Users, Properties, Ledger, Requests } from './collections/Rentals'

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
  admin: {
    user: Admins.slug,
    importMap: { baseDir: dirname },
  },
  i18n: { fallbackLanguage: 'en', supportedLanguages: { en } },
  collections: [Admins, Users, Properties, Ledger, Requests],
  typescript: { outputFile: path.resolve(dirname, 'payload-types.ts') },
})
