import 'server-only'
import { cookies } from 'next/headers'
import { getPayload, createPayloadRequest, logoutOperation, refreshOperation } from 'payload'
import config from '@payload-config'
export async function createAppAuth(collection: 'users') {
  const payload = await getPayload({ config }),
    jar = await cookies(),
    key = 'app-session'
  const headers = new Headers(),
    token = jar.get(key)?.value
  if (token) headers.set('Authorization', `JWT ${token}`)
  async function current() {
    if (!headers.has('Authorization')) return null
    const { user } = await payload.auth({ headers })
    return user?.collection === collection && !user.disabled ? user : null
  }
  function store(value: string) {
    jar.set(key, value, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: value ? 7200 : 0,
    })
    headers.set('Authorization', `JWT ${value}`)
  }
  async function operation() {
    const user = await current()
    if (!user) return null
    return {
      collection: payload.collections[collection],
      req: await createPayloadRequest({ payload, user, req: { headers } }),
    }
  }
  return {
    payload,
    current,
    async login(email: string, password: string) {
      const result = await payload.login({
        collection,
        data: { email, password },
        depth: 0,
        overrideAccess: false,
      })
      if (!result.token) throw Error()
      store(result.token)
    },
    async resetPassword(token: string, password: string, context: Record<string, unknown>) {
      const result = await payload.resetPassword({
        collection,
        data: { token, password },
        overrideAccess: true,
        context,
      })
      if (!result.token) throw Error()
      store(result.token)
    },
    async logout() {
      try {
        const args = await operation()
        if (args) await logoutOperation(args)
      } finally {
        store('')
      }
    },
    async refresh() {
      const args = await operation()
      if (args) store((await refreshOperation(args)).refreshedToken)
    },
  }
}
