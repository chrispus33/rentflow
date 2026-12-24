import { createHash, timingSafeEqual } from 'node:crypto'

const { APP_URL, OWNER_CODE, OWNER_EMAIL, SIGNUP_CODE, SMTP_HOST, VERCEL_PROJECT_PRODUCTION_URL } =
  process.env

/** Public address used in emails. Never taken from the request, which a visitor can forge. */
export const appUrl = (
  APP_URL ||
  (VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${VERCEL_PROJECT_PRODUCTION_URL}`
    : 'http://localhost:3000')
).replace(/\/+$/, '')

export const emailEnabled = !!SMTP_HOST

const digest = (value: string) => createHash('sha256').update(value).digest()

/** The person who runs this site: confirms subscriptions and manages landlord accounts. */
export const isOperator = (email: string) =>
  !!OWNER_EMAIL && email.toLowerCase() === OWNER_EMAIL.trim().toLowerCase()

/**
 * Codes under 16 characters are ignored, so sign-up stays closed until one is set.
 * The operator's email has its own code, so an invited landlord cannot claim it first.
 */
export function canSignUp(email: string, code: unknown) {
  const expected = isOperator(email) ? OWNER_CODE : SIGNUP_CODE
  return (
    typeof code === 'string' &&
    (expected?.length ?? 0) >= 16 &&
    timingSafeEqual(digest(code.trim()), digest(expected!))
  )
}
