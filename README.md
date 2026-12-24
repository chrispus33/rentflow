# RentFlow

Rental management for landlords: properties, houses, tenants, rent payments, deposits, move-outs and caretakers. Amounts are in Kenyan shillings and dates use East Africa Time.

Built with Next.js, Payload CMS and Tailwind CSS.

## Features

- **Landlords** register, add properties and houses, move tenants in and out, and record rent and deposits (M-Pesa, Equity Bank or cash).
- **Dashboard and reports** show collected, expected and outstanding rent, with CSV export.
- **Move-outs** settle arrears, water, electricity and repairs against the deposit held.
- **Caretakers** see contacts and payment status for one property, never amounts, and send requests to the landlord.
- **Late rent** can be recorded against an earlier month, with the date it was actually paid.
- **Subscriptions** cost landlords KSh 2,500 a month, KSh 750 a week or KSh 100 a day. Without one, records can be viewed and exported but not changed.
- **The site owner** confirms subscription payments and can sign out or block landlords from the Accounts page.
- **Demo dashboard** with sample data, no account needed.

Payments, including subscriptions, are recorded and confirmed by hand. RentFlow does not move money or connect to M-Pesa or a bank.

## Run it locally

You need [Node.js 24](https://nodejs.org) (24.22.3 or later).

1. `npm install`
2. Copy `.env.example` to `.env` and set `PAYLOAD_SECRET`, `SIGNUP_CODE`, `OWNER_EMAIL` and `OWNER_CODE`. The file explains each one.
3. `npm run dev`, then open http://localhost:3000
4. Choose **Create account** and register with `OWNER_EMAIL` and `OWNER_CODE`. Landlords you invite use `SIGNUP_CODE`.

Data is stored in `rentflow.db`, a SQLite file that Git ignores. On Windows, keep the project in a short folder path such as `C:\Projects\rentflow`; very long paths break the install.

## Checks

| Command             | What it does                                                                                     |
| ------------------- | ------------------------------------------------------------------------------------------------ |
| `npm run typecheck` | Checks types                                                                                     |
| `npm test`          | Tests the rent and settlement rules                                                              |
| `npm run test:e2e`  | Tests a running server on port 3000. Needs a new, empty database; never run it against real data |

GitHub Actions runs all of these on SQLite and PostgreSQL for every pull request and every push to `main`.

## Deploy

GitHub Pages cannot run this app because it needs a server and a database. On a host such as Vercel:

1. Create a PostgreSQL database.
2. Import this repository and set `DATABASE_URL`, a new `PAYLOAD_SECRET`, `SIGNUP_CODE`, `OWNER_EMAIL`, `OWNER_CODE` and `PAY_TO`.
3. For password reset emails, set the `SMTP_` values. A Gmail account works with an [app password](https://support.google.com/accounts/answer/185833).
4. Deploy. Vercel runs `vercel-build`, which updates the database and builds the app. On other hosts, set `APP_URL` to the site's address, then run `npm run build` and `npm start`.
5. Register with `OWNER_EMAIL` and `OWNER_CODE`.

Vercel gives each project a free `*.vercel.app` address with HTTPS. Its free plan is for non-commercial use only, so charging subscriptions needs a paid plan or another host.

Back up the database regularly, and never commit `.env`.

After changing a collection in `src/collections`, run `npm run payload migrate:create <name>` once per database type (set `DATABASE_URL` to each) and commit the new files.

## Known limits

- Subscription payments are checked by hand; there is no automatic M-Pesa collection.
- Reset emails depend on the email account you connect and its daily sending limit.
