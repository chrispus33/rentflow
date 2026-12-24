# RentFlow

Rental management for landlords: properties, houses, tenants, rent payments, deposits, move-outs and caretakers. Amounts are in Kenyan shillings and dates use East Africa Time.

Built with Next.js, Payload CMS and Tailwind CSS.

## Features

- **Landlords** register, add properties and houses, move tenants in and out, and record rent and deposits (M-Pesa, Equity Bank or cash).
- **Dashboard and reports** show collected, expected and outstanding rent, with CSV export.
- **Move-outs** settle arrears, water, electricity and repairs against the deposit held.
- **Caretakers** see contacts and payment status for one property, never amounts, and send requests to the landlord.
- **Demo dashboard** with sample data, no account needed.

Payments are recorded by hand. RentFlow does not move money or connect to M-Pesa or a bank.

## Run it locally

You need [Node.js 24](https://nodejs.org) (24.22.3 or later).

1. `npm install`
2. Copy `.env.example` to `.env` and set `PAYLOAD_SECRET` (the file shows how to generate one).
3. `npm run dev`, then open http://localhost:3000

Data is stored in `rentflow.db`, a SQLite file that Git ignores. On Windows, keep the project in a short folder path such as `C:\Projects\rentflow`; very long paths break the install.

## Checks

| Command             | What it does                                                                                     |
| ------------------- | ------------------------------------------------------------------------------------------------ |
| `npm run typecheck` | Checks types                                                                                     |
| `npm test`          | Tests the rent and settlement rules                                                              |
| `npm run test:e2e`  | Tests a running server on port 3000. It creates test accounts, so never run it against real data |

GitHub Actions runs all of these on every push to `main`.

## Deploy

GitHub Pages cannot run this app because it needs a server and a database. On a host such as Vercel:

1. Create a PostgreSQL database.
2. Import this repository and set `DATABASE_URL` and a new `PAYLOAD_SECRET`.
3. Deploy. Vercel runs `vercel-build`, which updates the database and builds the app. On other hosts, run `npm run build` then `npm start`.
4. **Open `/admin` straight away and create the admin account.** Until you do, anyone who finds that page can claim it.

After changing a collection in `src/collections`, run `npm run payload migrate:create <name>` once per database type (set `DATABASE_URL` to each) and commit the new files.

## Known limits

- Landlords cannot reset a forgotten password themselves, because no email service is set up.
- A rent payment counts towards the month of its payment date, so late rent for an earlier month cannot be recorded with today's date.
