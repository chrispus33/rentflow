'use client'
import { useState, useEffect, type FormEvent } from 'react'
import { Eye, EyeOff, ArrowRight, Mail, LockKeyhole, MapPin, LayoutDashboard } from 'lucide-react'
import Dashboard from './Dashboard'
import { Caretaker, type Workspace, type Save } from './Team'
async function request(action: string, fields: Record<string, unknown> = {}) {
  const res = await fetch('/workspace', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-RentFlow': 'workspace' },
    body: JSON.stringify({ ...fields, action }),
  })
  const data = await res.json()
  if (res.status === 401) return null
  if (!res.ok) throw Error(data?.error || 'Request failed.')
  return data
}
export default function Home() {
  const [data, setData] = useState<Workspace | null>(null)
  const [demo, setDemo] = useState(false)
  const [mode, setMode] = useState<'signin' | 'signup' | 'forgot' | 'reset'>('signin')
  const [resetToken, setResetToken] = useState('')
  const [visible, setVisible] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(true)
  const [notice, setNotice] = useState('')
  const signup = mode === 'signup'
  function switchTo(next: typeof mode) {
    setMode(next)
    setError('')
    setNotice('')
    setVisible(false)
  }
  useEffect(() => {
    let active = true
    const token = new URLSearchParams(location.hash.slice(1)).get('reset')
    if (token) {
      setResetToken(token)
      setMode('reset')
      history.replaceState(null, '', location.pathname)
    }
    request('load')
      .then((d) => {
        if (active) setData(d)
      })
      .catch(() => setError('Could not connect. Please refresh.'))
      .finally(() => setBusy(false))
    return () => {
      active = false
    }
  }, [])
  useEffect(() => {
    if (!data) return
    let alive = true
    const timer = setInterval(
      () =>
        request('refresh')
          .then((next) => {
            if (alive) setData(next)
          })
          .catch(() => {
            if (alive) setData(null)
          }),
      60 * 60 * 1000,
    )
    return () => {
      alive = false
      clearInterval(timer)
    }
  }, [data?.actor])
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const fields = Object.fromEntries(new FormData(e.currentTarget))
      if (mode === 'forgot') {
        await request('forgot', fields)
        setNotice(
          'If that email has an account, a reset link is on its way. It works for one hour.',
        )
        return
      }
      const d = await request(
        { signin: 'login', signup: 'register', reset: 'reset' }[mode],
        mode === 'reset' ? { ...fields, token: resetToken } : fields,
      )
      if (!d) throw Error('Unable to sign in.')
      setData(d)
      switchTo('signin')
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }
  const save: Save = async (action, fields) => {
    if (busy) return false
    setBusy(true)
    setError('')
    try {
      const result = await request(action, {
        ...fields,
        actor: data?.actor,
        scope: data?.assignment,
        revision: data?.revision,
      })
      const next = result && (await request('load'))
      setData(next)
      if (!next) setError('Please sign in again.')
      return !!next
    } catch (e) {
      setError((e as Error).message)
      return false
    } finally {
      setBusy(false)
    }
  }
  async function logout() {
    setError('')
    if (data) {
      try {
        await request('logout')
      } catch {
        setError('Unable to sign out. Please retry.')
        return
      }
    }
    setData(null)
    setDemo(false)
  }
  if ((data || demo) && mode !== 'reset')
    return (
      <>
        {error && (
          <button
            role="alert"
            className="fixed top-4 left-1/2 z-50 h-auto max-w-[95vw] -translate-x-1/2 whitespace-normal bg-red-50 p-4 text-red-800 shadow-lg"
            onClick={() => setError('')}
          >
            {error} ×
          </button>
        )}
        {busy && <div className="fixed top-0 inset-x-0 z-50 h-1 animate-pulse bg-teal-500" />}
        {data?.role === 'caretaker' ? (
          <Caretaker data={data} save={save} logout={logout} />
        ) : (
          <Dashboard key={data?.actor ?? 'demo'} data={data} saveRemote={save} logout={logout} />
        )}
      </>
    )
  return (
    <div className="grid min-h-dvh bg-white p-4 md:grid-cols-2 lg:p-6">
      <section className="relative hidden overflow-hidden rounded-[24px] bg-[url('/apartments.png')] bg-cover bg-center md:block">
        <div className="absolute inset-0 bg-linear-to-t from-[#032f2e] via-[#06342f15] to-transparent" />
        <div className="absolute inset-x-[8%] bottom-[7%] text-white">
          <div className="mb-5 flex items-center gap-2 text-sm font-medium">
            <MapPin /> Nairobi, Kenya
          </div>
          <h2 className="text-[clamp(36px,3.8vw,66px)] leading-[1.08] font-semibold tracking-[-.045em]">
            Your rentals,
            <br />
            in one place.
          </h2>
          <p className="mt-5 mb-0 max-w-md text-base leading-relaxed text-white/85">
            Manage properties, track rent payments and stay connected with your team.
          </p>
        </div>
      </section>
      <div className="flex items-center justify-center px-3 py-8 md:px-10">
        <form
          onSubmit={submit}
          className="grid w-full max-w-[400px] max-h-none gap-5 overflow-visible border-none p-0 shadow-none"
        >
          <div className="brand mx-0 mb-6">
            <svg width="36" height="38" viewBox="0 0 36 38" fill="#009783">
              <path d="M1 15L18 1l17 14v21H22V21h-8v15H1z" />
              <path d="M5 17L18 7l13 10" stroke="white" strokeWidth="2.6" fill="none" />
            </svg>
            RentFlow
          </div>
          <div className="mb-2">
            <h1 className="text-[34px] font-semibold tracking-[-1.4px]">
              {
                {
                  signin: 'Welcome back',
                  signup: 'Create landlord account',
                  forgot: 'Reset your password',
                  reset: 'Choose a new password',
                }[mode]
              }
            </h1>
            <p className="mt-2 mb-0 text-[15px] text-slate-500">
              {
                {
                  signin: 'Sign in to your RentFlow account.',
                  signup: 'You need an invitation code to join.',
                  forgot: 'We will email you a link to choose a new one.',
                  reset: 'This signs you out everywhere else.',
                }[mode]
              }
            </p>
          </div>
          {signup && (
            <>
              <label>
                Full name
                <input name="name" required autoComplete="name" className="mt-2 h-12" />
              </label>
              <label>
                Invitation code
                <input name="code" required autoComplete="off" className="mt-2 h-12" />
              </label>
            </>
          )}
          {mode !== 'reset' && (
            <label className="text-sm">
              Email address
              <div className="relative">
                <Mail className="absolute top-4 left-4 text-slate-400" />
                <input
                  className="mt-2 h-12 rounded-xl pl-11 text-sm font-normal"
                  type="email"
                  autoComplete="email"
                  required
                  name="email"
                  placeholder="you@example.com"
                />
              </div>
            </label>
          )}
          {mode !== 'forgot' && (
            <div>
              <div className="flex items-center justify-between">
                <label className="text-sm" htmlFor="password">
                  Password
                </label>
                {mode === 'signin' && (
                  <button
                    className="h-auto border-0 p-0 text-teal-700"
                    type="button"
                    onClick={() => switchTo('forgot')}
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="relative">
                <LockKeyhole className="absolute top-4 left-4 text-slate-400" />
                <input
                  id="password"
                  name="password"
                  autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                  type={visible ? 'text' : 'password'}
                  required
                  minLength={10}
                  maxLength={128}
                  placeholder={mode === 'signin' ? 'Enter your password' : 'At least 10 characters'}
                  className="mt-2 h-12 rounded-xl px-11 text-sm font-normal"
                />
                <button
                  aria-label={visible ? 'Hide password' : 'Show password'}
                  className="absolute right-1 top-1 border-none text-slate-500"
                  type="button"
                  onClick={() => setVisible(!visible)}
                >
                  {visible ? <EyeOff /> : <Eye />}
                </button>
              </div>
            </div>
          )}
          {notice && (
            <div role="status" className="text-teal-700">
              {notice}
            </div>
          )}
          {error && (
            <div role="alert" className="text-red-700">
              {error}
            </div>
          )}
          <button className="primary mt-1 h-12 text-[15px]" disabled={busy}>
            {
              {
                signin: 'Sign in',
                signup: 'Create account',
                forgot: 'Send reset link',
                reset: 'Save new password',
              }[mode]
            }{' '}
            <ArrowRight />
          </button>
          <div className="flex items-center justify-center gap-1 text-slate-500">
            {mode === 'signin' ? 'Have an invitation code?' : 'Already registered?'}
            <button
              type="button"
              className="h-auto border-0 px-1 text-sm text-teal-700"
              onClick={() => switchTo(mode === 'signin' ? 'signup' : 'signin')}
            >
              {mode === 'signin' ? 'Create account' : 'Sign in'}
            </button>
          </div>
          <div className="flex items-center gap-4 text-xs text-slate-400">
            <hr className="flex-1 border-slate-200" />
            or
            <hr className="flex-1 border-slate-200" />
          </div>
          <button
            type="button"
            disabled={busy}
            className="h-12 text-sm"
            onClick={() => {
              setError('')
              setDemo(true)
            }}
          >
            <LayoutDashboard />
            Explore demo dashboard
          </button>
        </form>
      </div>
    </div>
  )
}
