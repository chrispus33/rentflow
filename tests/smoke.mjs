// End-to-end check of a running server: node tests/smoke.mjs http://localhost:3000
// Needs a new, empty database, and the server's SIGNUP_CODE, OWNER_EMAIL and OWNER_CODE here too.
// Set SMTP_HOST=127.0.0.1 and SMTP_PORT on both to check password reset emails as well.
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { createServer } from 'node:net'

const base = process.argv[2] ?? 'http://localhost:3000'
const run = randomUUID().slice(0, 8)
const date = new Date().toLocaleDateString('sv-SE', { timeZone: 'Africa/Nairobi' })
const { SIGNUP_CODE, OWNER_EMAIL, OWNER_CODE, SMTP_HOST, SMTP_PORT } = process.env
assert.ok(SIGNUP_CODE && OWNER_EMAIL && OWNER_CODE, 'Set SIGNUP_CODE, OWNER_EMAIL and OWNER_CODE')
const month = date.slice(0, 7)
let checks = 0
const ok = (name) => console.log(`ok ${++checks} - ${name}`)

function client() {
  let cookie = '',
    data
  async function call(action, fields = {}, headers = { 'X-RentFlow': 'workspace' }) {
    const res = await fetch(base + '/workspace', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', cookie, ...headers },
      body: JSON.stringify({ ...fields, action }),
    })
    const set = res.headers.get('set-cookie')
    if (set) cookie = set.split(';')[0]
    return { status: res.status, body: await res.json(), set }
  }
  async function load() {
    const r = await call('load')
    data = r.body
    return r
  }
  async function save(action, fields) {
    await load()
    return call(action, {
      ...fields,
      actor: data.actor,
      scope: data.assignment,
      revision: data.revision,
    })
  }
  const must = async (action, fields) => {
    const r = await save(action, fields)
    assert.equal(r.status, 200, `${action}: ${JSON.stringify(r.body)}`)
    return (await load()).body
  }
  return { call, load, save, must, token: () => cookie.split('=')[1] }
}
const person = (name) => ({
  name,
  email: `${name}-${run}@example.test`.toLowerCase(),
  password: randomUUID(),
  code: SIGNUP_CODE,
})

/** Just enough of a mail server to receive the reset emails. */
const inbox = []
const mail = createServer((socket) => {
  let body = null
  socket.write('220 test\r\n')
  socket.on('error', () => {})
  socket.on('data', (chunk) => {
    for (const line of chunk.toString().split('\r\n').slice(0, -1)) {
      if (body === null) {
        if (line === 'DATA') body = ''
        socket.write(
          line === 'DATA' ? '354 go\r\n' : line === 'QUIT' ? '221 bye\r\n' : '250 ok\r\n',
        )
      } else if (line === '.') {
        inbox.push(body.replace(/=\n/g, '').replace(/=3D/g, '='))
        body = null
        socket.write('250 ok\r\n')
      } else body += line + '\n'
    }
  })
})
if (SMTP_HOST) await new Promise((done) => mail.listen(Number(SMTP_PORT), SMTP_HOST, done))
const sleep = (ms) => new Promise((done) => setTimeout(done, ms))

const landlord = client(),
  owner = person('Landlord')
assert.equal((await landlord.call('load')).status, 401)
ok('signed-out visitors get no data')
assert.equal((await landlord.call('load', {}, {})).status, 403)
ok('requests without the app header are refused')

for (const code of ['', 'wrong', undefined])
  assert.equal((await landlord.call('register', { ...owner, code })).status, 400)
assert.equal(
  (await landlord.call('register', { ...person('Fake'), email: OWNER_EMAIL })).status,
  400,
)
ok('sign-up needs the invitation code, which cannot claim the owner account')

const operator = client()
assert.equal(
  (await operator.call('register', { ...person('Owner'), email: OWNER_EMAIL, code: OWNER_CODE }))
    .status,
  200,
  'Owner registration failed. Is the database new?',
)

const reg = await landlord.call('register', owner)
assert.equal(reg.status, 200, JSON.stringify(reg.body))
assert.match(reg.set, /HttpOnly/i)
ok('landlord can register and gets an HttpOnly session')
assert.equal((await client().call('register', owner)).status, 400)
assert.equal((await client().call('login', { ...owner, password: 'wrong-password' })).status, 400)
ok('duplicate email and wrong password are refused')

const sunrise = { name: 'Sunrise', city: 'Nairobi', code: 'SUN' }
assert.match((await landlord.save('Add property', sunrise)).body.error, /subscription/i)
assert.equal((await landlord.save('subscribe', { plan: 'Monthly', ref: 'x' })).status, 400)
let sub = (await landlord.must('subscribe', { plan: 'Monthly', ref: 'TESTPAY001' })).subscription
assert.equal(sub.payments[0].amount, 2500)
assert.equal(sub.active, false)
assert.equal((await landlord.save('subscribe', { plan: 'Weekly', ref: 'TESTPAY001' })).status, 400)
ok('a landlord must subscribe first, and a payment code works only once')
let o1 = (await operator.load()).body
const paymentId = o1.pendingPayments[0].id
assert.equal(
  (await landlord.save('confirmPayment', { id: paymentId, decision: 'Approved' })).status,
  400,
)
assert.ok(!('accounts' in (await landlord.load()).body))
ok('landlords cannot approve their own payment or list accounts')
await operator.must('confirmPayment', { id: paymentId, decision: 'Approved' })
assert.equal(
  (await operator.save('confirmPayment', { id: paymentId, decision: 'Approved' })).status,
  400,
)
sub = (await landlord.load()).body.subscription
assert.ok(sub.active && sub.paidUntil > date)
const paidUntil = sub.paidUntil
sub = (await landlord.must('subscribe', { plan: 'Daily', ref: 'TESTPAY002' })).subscription
assert.equal(sub.payments.find((p) => p.ref === 'TESTPAY002').amount, 100)
o1 = (await operator.load()).body
await operator.must('confirmPayment', { id: o1.pendingPayments[0].id, decision: 'Approved' })
sub = (await landlord.load()).body.subscription
assert.equal(Date.parse(sub.paidUntil) - Date.parse(paidUntil), 86400000)
ok('approving a payment turns access on once, and a daily payment adds one day')

await landlord.must('Add property', { name: 'Sunrise', city: 'Nairobi', code: 'SUN' })
let d = await landlord.must('Add property', { name: 'Palm', city: 'Mombasa', code: 'PAL' })
assert.deepEqual(
  d.properties.map((p) => p.code),
  ['SUN', 'PAL'],
)
assert.equal(
  (await landlord.save('Add property', { name: 'X', city: 'Y', code: 'SUN' })).status,
  400,
)
ok('properties are saved in order and codes are unique')

await landlord.must('Add house', { property: 0, code: 'A01', rent: 10000, date })
await landlord.must('Add house', { property: 1, code: 'P01', rent: 20000, date })
await landlord.must('Add tenant', { id: 0, name: 'Asha', phone: '0700', since: date, required: '' })
const pay = { id: 0, method: 'M-Pesa', date, month }
await landlord.must('Record payment', { ...pay, amount: 4000, ref: 'QWE1' })
d = await landlord.must('Record deposit', { ...pay, amount: 10000, ref: 'DEP1' })
assert.equal(d.logs[0].amount, 4000)
assert.equal(d.deposits[0].amount, 10000)
assert.equal(
  (await landlord.save('Record payment', { ...pay, amount: 7000, ref: 'Q2' })).status,
  400,
)
assert.equal(
  (await landlord.save('Record payment', { ...pay, amount: 1, ref: 'qwe1' })).status,
  400,
)
ok('payments and deposits persist; overpayment and reused receipts are refused')

const stale = await landlord.call('Maintenance', {
  id: 1,
  enabled: true,
  actor: d.actor,
  revision: d.revision - 1,
})
assert.equal(stale.status, 400)
ok('saving from an out-of-date page is refused')

const caretaker = client(),
  worker = person('Caretaker')
d = await landlord.must('createStaff', { ...worker, assignment: d.properties[0].id })
assert.equal((await caretaker.call('login', worker)).status, 200)
let c = (await caretaker.load()).body
assert.deepEqual(
  c.houses.map((h) => [h.no, h.status]),
  [['A01', 'Partial']],
)
assert.ok(!('logs' in c) && !('deposits' in c) && !JSON.stringify(c).includes('4000'))
ok('caretaker sees only the assigned property and no amounts')
assert.equal((await caretaker.save('Record payment', { ...pay, amount: 1, ref: 'C1' })).status, 400)
ok('caretaker cannot record payments')
c = await caretaker.must('request', { id: 0, kind: 'Maintenance', details: 'Leaking tap' })
d = (await landlord.load()).body
await landlord.must('decision', { id: d.requests[0].id, decision: 'Approved' })
assert.equal((await caretaker.load()).body.requests[0].decision, 'Approved')
ok('caretaker request reaches the landlord and the decision comes back')

for (const path of [
  'admin',
  'admin/create-first-user',
  'api/users',
  'api/graphql',
  'api/users/me',
]) {
  const res = await fetch(`${base}/${path}`, {
    headers: { Authorization: `JWT ${caretaker.token()}` },
  })
  assert.equal(res.status, 404, path)
}
ok('there is no admin page or public API')

const other = client()
await other.call('register', person('Other'))
const o = (await other.load()).body
assert.equal(o.properties.length + o.units.length + o.staff.length, 0)
ok("a second landlord sees none of the first one's records")

await landlord.must('editStaff', {
  id: d.staff[0].id,
  assignment: d.properties[0].id,
  disabled: true,
})
assert.equal((await caretaker.load()).status, 401)
assert.equal((await client().call('login', worker)).status, 400)
ok('disabling a caretaker ends their session and blocks login')

d = await landlord.must('Move out', {
  id: 0,
  date,
  reason: 'Relocating',
  arrears: 6000,
  repairs: 0,
  water: 500,
  electricity: 0,
  condition: 'Vacant',
})
assert.equal(d.units[0].exit.deposit, 10000)
assert.equal(d.units[2].no, 'A01')
d = await landlord.must('Settle', { id: 0 })
assert.equal(d.units[0].exit.settled, true)
ok('move-out settles against the deposit and reopens the house')

d = await landlord.must('due', { due: 10 })
assert.equal(d.due, 10)
await landlord.call('logout')
assert.equal((await landlord.load()).status, 401)
assert.equal((await landlord.call('login', owner)).status, 200)
assert.equal((await landlord.load()).body.units.length, 3)
ok('sign out works and records are still there after signing back in')

const account = (await operator.load()).body.accounts.find((a) => a.email === owner.email)
await operator.must('account', { id: account.id, change: 'signOut' })
assert.equal((await landlord.load()).status, 401)
assert.equal((await landlord.call('login', owner)).status, 200)
d = (await landlord.load()).body
const second = person('Second')
await landlord.must('createStaff', { ...second, assignment: d.properties[0].id })
await caretaker.call('login', second)
assert.equal((await caretaker.load()).status, 200)
await operator.must('account', { id: account.id, change: 'block' })
assert.equal((await landlord.load()).status, 401)
assert.equal((await caretaker.load()).status, 401)
assert.equal((await landlord.call('login', owner)).status, 400)
await operator.must('account', { id: account.id, change: 'unblock' })
assert.equal((await landlord.call('login', owner)).status, 200)
ok('the owner can sign out, block and unblock a landlord and their caretakers')

if (SMTP_HOST) {
  const visitor = client()
  const known = await visitor.call('forgot', { email: owner.email })
  const unknown = await visitor.call('forgot', { email: `nobody-${run}@example.test` })
  assert.deepEqual([known.status, known.body], [unknown.status, unknown.body])
  await visitor.call('forgot', { email: second.email })
  for (let i = 0; i < 50 && inbox.length < 2; i++) await sleep(100)
  await visitor.call('forgot', { email: owner.email })
  await sleep(500)
  assert.equal(inbox.length, 2, 'one email each, none for strangers or quick repeats')
  ok('reset emails go only to real accounts, and the reply never says which')
  const token = inbox.find((m) => m.includes(owner.email)).match(/#reset=([0-9a-f]+)/)[1]
  const password = randomUUID()
  assert.equal((await visitor.call('reset', { token: 'f'.repeat(40), password })).status, 400)
  assert.equal((await visitor.call('reset', { token, password: 'short' })).status, 400)
  assert.equal((await visitor.call('reset', { token, password })).status, 200)
  assert.equal((await landlord.load()).status, 401)
  assert.equal((await client().call('reset', { token, password })).status, 400)
  assert.equal((await client().call('login', owner)).status, 400)
  assert.equal((await client().call('login', { ...owner, password })).status, 200)
  const theirs = inbox.find((m) => m.includes(second.email)).match(/#reset=([0-9a-f]+)/)[1]
  assert.equal((await caretaker.call('reset', { token: theirs, password })).status, 200)
  assert.equal((await caretaker.load()).body.role, 'caretaker')
  ok('a reset link works once and signs out other sessions')
  mail.close()
}
console.log(`All ${checks} checks passed`)
