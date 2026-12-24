// End-to-end check of a running server: node tests/smoke.mjs http://localhost:3000
// Creates throwaway accounts with random passwords, so use a test database.
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'

const base = process.argv[2] ?? 'http://localhost:3000'
const run = randomUUID().slice(0, 8)
const date = new Date().toLocaleDateString('sv-SE', { timeZone: 'Africa/Nairobi' })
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
})

const landlord = client(),
  owner = person('Landlord')
assert.equal((await landlord.call('load')).status, 401)
ok('signed-out visitors get no data')
assert.equal((await landlord.call('load', {}, {})).status, 403)
ok('requests without the app header are refused')

const reg = await landlord.call('register', owner)
assert.equal(reg.status, 200, JSON.stringify(reg.body))
assert.match(reg.set, /HttpOnly/i)
ok('landlord can register and gets an HttpOnly session')
assert.equal((await client().call('register', owner)).status, 400)
assert.equal((await client().call('login', { ...owner, password: 'wrong-password' })).status, 400)
ok('duplicate email and wrong password are refused')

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
const pay = { id: 0, method: 'M-Pesa', date }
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

for (const path of ['users', 'properties', 'rental-events', 'caretaker-requests']) {
  const res = await fetch(`${base}/api/${path}`, {
    headers: { Authorization: `JWT ${caretaker.token()}` },
  })
  assert.notEqual(res.status, 200, path)
}
ok('raw records are not readable through the public REST API')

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
console.log(`All ${checks} checks passed`)
