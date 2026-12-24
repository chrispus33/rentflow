import {
  amounts,
  charges,
  depositAccount,
  methods,
  net,
  settlementLabel,
  vacate,
  type House,
  type Settlement,
} from '@/lib/tenancy'
import Accounts from './Accounts'
import Deposits from './Deposits'
import Overview from './Overview'
import Subscription from './Subscription'
import Tenancies from './Tenancies'
import TenantDetails from './TenantDetails'
import Team, { type Workspace, type Save } from './Team'
import { useState, type FormEvent } from 'react'
import {
  Building2,
  LayoutDashboard,
  Users,
  Wallet,
  ChartColumn,
  Settings,
  Plus,
  ChevronDown,
  CalendarDays,
  Search,
  ListFilter,
  ArrowRight,
  Menu,
  X,
  Download,
  Landmark,
  Smartphone,
  Cable,
  DoorOpen,
  Vault,
  ArrowUpRight,
  UserRoundCog,
  LogOut,
  ShieldCheck,
} from 'lucide-react'
import { dateString, first, label, month, now, today } from '@/lib/dates'
import { houses, payments, properties, sampleDeposits } from '@/lib/demo-data'
import { csv, initials, money, num } from '@/lib/format'

const nav = [
  'Dashboard',
  'Properties',
  'Tenants',
  'Payments',
  'Reports',
  'Integrations',
  'Settings',
  'Move In & Move Out',
  'Deposits',
  'Team',
  'Accounts',
]
const Page = {
  Dashboard: 0,
  Properties: 1,
  Tenants: 2,
  Payments: 3,
  Reports: 4,
  Integrations: 5,
  Settings: 6,
  Tenancies: 7,
  Deposits: 8,
  Team: 9,
  Accounts: 10,
} as const
const icons = [
  LayoutDashboard,
  Building2,
  Users,
  Wallet,
  ChartColumn,
  Cable,
  Settings,
  DoorOpen,
  Vault,
  UserRoundCog,
  ShieldCheck,
]
const blank: Settlement = {
  date: today,
  reason: '',
  deposit: 0,
  arrears: 0,
  water: 0,
  electricity: 0,
  repairs: 0,
  settled: false,
}
export default function Dashboard({
  data,
  saveRemote,
  logout,
}: {
  data: Workspace | null
  saveRemote: Save
  logout: () => void
}) {
  const demo = !data
  const name = data?.name || 'Daniel Kamau'
  const [demoProps, setProps] = useState(properties)
  const [demoUnits, setUnits] = useState(houses)
  const [demoDeposits, setDeposits] = useState(sampleDeposits)
  const [demoLogs, setLogs] = useState(payments)
  const propertyList = data ? data.properties : demoProps,
    units = data ? data.units : demoUnits,
    deposits = data ? data.deposits : demoDeposits,
    logs = data ? data.logs : demoLogs
  const [page, setPage] = useState<number>(Page.Dashboard)
  const [monthIndex, setMonthIndex] = useState(0)
  const [propertyIndex, setPropertyIndex] = useState(-1)
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('All statuses')
  const [modal, setModal] = useState('')
  const [selectedId, setSelectedId] = useState(0)
  const [menuOpen, setMenuOpen] = useState(false)
  const [demoDue, setDue] = useState(5)
  const [error, setError] = useState('')
  const due = data ? data.due : demoDue
  const [draft, setDraft] = useState(blank)
  const [tab, setTab] = useState('Active')
  function go(n: number) {
    if (n === Page.Tenancies || n === Page.Deposits) {
      setMonthIndex(0)
      setTab('Active')
    }
    setPage(n)
    setMenuOpen(false)
    setQuery('')
    setStatus('All statuses')
    setModal('')
  }
  const all = units.map((u, id) => ({
    ...u,
    id,
    deposit: depositAccount(u, id, deposits),
    reference: `${propertyList[u.p].code}-${u.no}-${String(id + 1).padStart(3, '0')}`,
    ...{ property: propertyList[u.p], code: propertyList[u.p].code + '-' + u.no },
  }))
  function monthOffset(d: string) {
    return (+d.slice(0, 4) - now.getFullYear()) * 12 + Number(d.slice(5, 7)) - now.getMonth() - 1
  }
  function ledger(t: number) {
    return all
      .filter(
        (u) =>
          u.start <= t &&
          (!u.exit || t <= monthOffset(u.exit.date)) &&
          (propertyIndex < 0 || u.p === propertyIndex),
      )
      .map((u) => {
        const paid = logs.reduce((s, l) => (l.id === u.id && l.m === t ? s + l.amount : s), 0),
          balance = u.name ? Math.round((u.rent - paid) * 100) / 100 : 0
        return {
          ...u,
          paid,
          balance,
          status: u.maintenance
            ? 'Maintenance'
            : !u.name
              ? 'Vacant'
              : !balance
                ? 'Paid'
                : paid
                  ? 'Partial'
                  : 'Unpaid',
        }
      })
  }
  const monthly = ledger(monthIndex),
    list = monthly.filter((u) => !u.exit || monthIndex < monthOffset(u.exit.date)),
    former = all
      .filter((u) => u.exit && (propertyIndex < 0 || u.p === propertyIndex))
      .map((u) => ledger(monthOffset(u.exit!.date)).find((x) => x.id === u.id)!),
    tenants = list.filter((u) => u.name),
    owing = tenants.filter((u) => u.balance && !u.exit),
    late = monthIndex < 0 || now.getDate() > due
  const total = (a: typeof list) => a.reduce((s, u) => s + (u.name ? u.rent : 0), 0),
    received = (a: typeof list) => a.reduce((s, u) => s + u.paid, 0)
  const expected = total(monthly),
    paid = received(monthly),
    collectedPercent = expected ? Math.round((100 * paid) / expected) : 0
  const transactions = logs.filter(
      (l) => l.m === monthIndex && (propertyIndex < 0 || units[l.id].p === propertyIndex),
    ),
    channels = methods.map((method) =>
      transactions.reduce((s, l) => s + (l.method === method ? l.amount : 0), 0),
    )
  const bars = Array.from({ length: 6 }, (_, i) => {
      const a = ledger(monthIndex + i - 5)
      return { name: label(monthIndex + i - 5, true), expected: total(a), paid: received(a) }
    }),
    step = Math.ceil(Math.max(1, ...bars.map((b) => b.expected)) / 40000) * 10000
  const matches = (u: (typeof all)[number], extra = '') =>
    [u.name, u.code, u.reference, u.property.name, u.property.city, u.phone, extra]
      .join(' ')
      .toLowerCase()
      .includes(query.trim().toLowerCase())
  const rows = (
      page === Page.Properties
        ? list
        : page === Page.Reports
          ? monthly.filter((u) => u.name)
          : tenants
    ).filter((u) => matches(u) && (status === 'All statuses' || status === u.status)),
    history = transactions.filter(
      (l) =>
        matches(all[l.id], l.ref + l.method) && (status === 'All statuses' || l.method === status),
    )
  const isOwing = (u: (typeof list)[number]) => !!u.name && u.balance > 0 && !u.exit
  const rentMonths = Array.from({ length: 12 }, (_, i) => -i).filter(
    (i) => i === monthIndex || ledger(i).some(isOwing),
  )
  function chooseRentMonth(i: number) {
    const debtors = ledger(i).filter(isOwing)
    setMonthIndex(i)
    setSelectedId((id) => (debtors.some((u) => u.id === id) ? id : (debtors[0]?.id ?? -1)))
  }
  const depositors = tenants.filter((u) => !u.exit && u.deposit.due > 0)
  const depositRows = tenants.filter((u) => matches(u))
  const depositForm = modal === 'Record deposit'
  const unit = monthly.find((u) => u.id === selectedId) ?? former.find((u) => u.id === selectedId)
  const remaining = unit ? (depositForm ? unit.deposit.due : unit.balance) : 0
  const arrears = (i: number) =>
    Math.round(
      ((1 - units[i].start) * units[i].rent -
        logs.reduce((s, l) => s + (l.id === i ? l.amount : 0), 0)) *
        100,
    ) / 100
  function updateHouse(i: number, patch: Partial<House>) {
    if (data) {
      void (patch.exit
        ? saveRemote('Settle', { id: i })
        : patch.maintenance !== undefined
          ? saveRemote('Maintenance', { id: i, enabled: patch.maintenance })
          : saveRemote('Record notice', { id: i, date: null }))
      return
    }
    setUnits(units.map((u, j) => (j === i ? { ...u, ...patch } : u)))
  }
  function show(title: string, i = (title === 'Record deposit' ? depositors : owing)[0]?.id ?? -1) {
    if (title === 'Move out')
      setDraft({ ...blank, deposit: all[i].deposit.received, arrears: arrears(i) })
    setSelectedId(i)
    if (title === 'Record payment' && i < 0) {
      // Nobody owes this month, so open the latest month with rent still due.
      const late = rentMonths.find((m) => ledger(m).some(isOwing))
      if (late !== undefined) chooseRentMonth(late)
    }
    setError('')
    setModal(title)
  }
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget),
      v = (k: string) => String(f.get(k) || '').trim(),
      name = v('name'),
      code = v('code').toUpperCase(),
      property = +v('property')
    if (data) {
      const fields = {
        ...Object.fromEntries(f),
        id: modal === 'Add tenant' ? +v('house') : selectedId,
        property,
        code,
        date: modal === 'Add house' ? dateString(month(monthIndex)) : v('date'),
        month: dateString(month(monthIndex)).slice(0, 7),
        ...(modal === 'Move out'
          ? {
              arrears: draft.arrears,
              water: draft.water,
              electricity: draft.electricity,
              repairs: draft.repairs,
            }
          : {}),
      }
      if (!(await saveRemote(modal, fields))) return
      setModal('')
      setStatus('All statuses')
      if (modal === 'Add property') {
        setPropertyIndex(propertyList.length)
        go(Page.Properties)
      }
      if (modal === 'Add house') {
        setPropertyIndex(property)
        go(Page.Properties)
      }
      if (modal === 'Add tenant') go(page === Page.Tenancies ? Page.Tenancies : Page.Tenants)
      if (modal === 'Move out') {
        go(Page.Tenancies)
        setTab('Former tenants')
      }
      if (depositForm) show('Tenant details', selectedId)
      return
    }
    if (modal === 'Record notice' && unit) {
      updateHouse(selectedId, { notice: v('date') })
      setModal('')
      return
    }
    if (modal === 'Move out' && unit) {
      if (!v('reason')) return setError('Enter a reason for leaving.')
      const exit = { ...draft, date: v('date'), reason: v('reason'), settled: net(draft) === 0 }
      setUnits(vacate(units, selectedId, exit, v('condition') === 'Maintenance'))
      go(Page.Tenancies)
      setTab('Former tenants')
      return
    }
    if (modal === 'Add property') {
      if (!name || !v('city') || propertyList.some((a) => a.code === code))
        return setError('Enter a name, location and unique property code.')
      setProps([...propertyList, { name, city: v('city'), code }])
      setPropertyIndex(propertyList.length)
      go(Page.Properties)
    }
    if (modal === 'Add house') {
      if (units.some((u) => u.p === property && u.no === code))
        return setError('House already exists at this property.')
      setUnits([
        ...units,
        { name: '', phone: '', p: property, no: code, rent: +v('rent'), start: monthIndex },
      ])
      setPropertyIndex(property)
      go(Page.Properties)
    }
    if (modal === 'Add tenant') {
      if (!name) return setError('Enter the tenant name.')
      const house = units[+v('house')]
      if (house.since && v('since') < house.since)
        return setError('This house is available from ' + house.since + '.')
      updateHouse(+v('house'), {
        depositRequired: v('required') === '' ? house.rent : +v('required'),
        name,
        phone: v('phone'),
        since: v('since'),
        start: 0,
      })
      go(page === Page.Tenancies ? Page.Tenancies : Page.Tenants)
    }
    if ((depositForm || modal === 'Record payment') && unit) {
      const ref = v('ref').toUpperCase()
      if (!ref || deposits.some((d) => d.ref === ref) || logs.some((l) => l.ref === ref))
        return setError('Enter a unique transaction or receipt number.')
      if (depositForm) {
        if (unit.exit || +v('amount') > remaining || +v('amount') <= 0)
          return setError('Check the open deposit balance.')
        setDeposits([
          { id: selectedId, ref, date: v('date'), amount: +v('amount'), method: v('method') },
          ...deposits,
        ])
        show('Tenant details', selectedId)
        return
      }
      setLogs([
        {
          id: selectedId,
          m: monthIndex,
          ref,
          method: v('method'),
          amount: +v('amount'),
          date: v('date'),
        },
        ...logs,
      ])
      setStatus('All statuses')
    }
    setModal('')
  }
  const vacant = list.filter((u) => !u.name && !u.maintenance),
    maintenance = list.filter((u) => u.maintenance),
    notices = tenants.filter((u) => u.notice),
    groups: Record<string, typeof list> = {
      Active: tenants,
      'Notice given': notices,
      Vacant: vacant,
      Maintenance: maintenance,
      'Former tenants': former,
    },
    moves = groups[tab].filter((u) => matches(u)),
    refunds = former.filter((u) => !u.exit!.settled && net(u.exit!) > 0),
    debts = former.filter((u) => !u.exit!.settled && net(u.exit!) < 0),
    headingAction =
      page === Page.Deposits
        ? 'Record deposit'
        : page === Page.Properties
          ? 'Add property'
          : page === Page.Tenants || page === Page.Tenancies
            ? 'Add tenant'
            : 'Record payment',
    payment = page === Page.Payments
  const exportRows = () =>
    csv(
      payment
        ? [
            [
              'Tenant',
              'House',
              'Tenancy reference',
              'Method',
              'Transaction',
              'Rent month',
              'Paid on',
              'KES',
            ],
            ...history.map((l) => [
              all[l.id].name,
              all[l.id].code,
              all[l.id].reference,
              l.method,
              l.ref,
              label(l.m),
              l.date,
              l.amount,
            ]),
          ]
        : [
            [
              'Month',
              'Property',
              'Location',
              'House',
              'Tenancy reference',
              'Tenant',
              'Rent KES',
              'Paid',
              'Balance',
              'Status',
            ],
            ...rows.map((u) => [
              label(monthIndex),
              u.property.name,
              u.property.city,
              u.code,
              u.name ? u.reference : '',
              u.name,
              u.rent,
              u.paid,
              u.balance,
              u.status,
            ]),
          ],
    )
  return (
    <div className="min-h-screen">
      {menuOpen && <div className="shade" onClick={() => setMenuOpen(false)} />}
      <aside className={menuOpen ? 'shown' : ''}>
        <div className="brand">
          <svg width="35" height="37" viewBox="0 0 36 38" fill="#009783">
            <path d="M1 15L18 1l17 14v21H22V21h-8v15H1z" />
            <path d="M5 17L18 7l13 10" stroke="white" strokeWidth="2.6" fill="none" />
          </svg>
          RentFlow
        </div>
        {[
          0,
          1,
          2,
          7,
          3,
          8,
          4,
          ...(demo ? [] : [9]),
          ...(data?.subscription?.operator ? [10] : []),
          5,
          6,
        ].map((i) => {
          const n = nav[i]
          const Icon = icons[i]
          return (
            <div key={n}>
              {[0, 5].includes(i) && <small>{i ? 'Management' : 'Main menu'}</small>}
              <button className={page === i ? 'active' : ''} onClick={() => go(i)}>
                <Icon />
                {n}
              </button>
            </div>
          )
        })}
        <button className="profile" onClick={() => go(Page.Settings)}>
          <b className="avatar">{initials(name)}</b>
          <span>
            {name}
            <em>Landlord</em>
          </span>
          <ChevronDown size={15} />
        </button>
        <button onClick={logout}>
          <LogOut />
          {demo ? 'Exit demo' : 'Sign out'}
        </button>
      </aside>
      <main>
        <header>
          <button className="mobile" onClick={() => setMenuOpen(true)}>
            <Menu />
          </button>
          <h1>{nav[page]}</h1>
          {page !== Page.Team && page !== Page.Accounts && (
            <>
              <div className="tools">
                <label className="control">
                  <Building2 />
                  {propertyIndex < 0 ? 'All properties' : propertyList[propertyIndex].name}
                  <ChevronDown />
                  <select
                    aria-label="Property"
                    value={propertyIndex}
                    onChange={(e) => {
                      setPropertyIndex(+e.target.value)
                      setQuery('')
                      setStatus('All statuses')
                    }}
                  >
                    <option value={-1}>All properties</option>
                    {propertyList.map((a, i) => (
                      <option key={i} value={i}>
                        {a.name} · {a.city}
                      </option>
                    ))}
                  </select>
                </label>
                {page !== Page.Tenancies && page !== Page.Deposits && (
                  <label className="control">
                    <CalendarDays />
                    {label(monthIndex)}
                    <ChevronDown />
                    <select
                      aria-label="Month"
                      value={monthIndex}
                      onChange={(e) => setMonthIndex(+e.target.value)}
                    >
                      {Array.from({ length: 12 }, (_, i) => (
                        <option key={i} value={-i}>
                          {label(-i)}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                <button
                  className="primary"
                  onClick={() => {
                    if (headingAction === 'Add tenant') setMonthIndex(0)
                    show(headingAction)
                  }}
                >
                  <Plus />
                  {page === Page.Tenancies ? 'Move in' : headingAction}
                </button>
              </div>
            </>
          )}
        </header>
        {data?.subscription && !data.subscription.active && page !== Page.Settings && (
          <button className="turnover" onClick={() => go(Page.Settings)}>
            {data.subscription.paidUntil
              ? 'Your subscription has ended, so records cannot be changed.'
              : 'Pay for a plan to start adding records.'}{' '}
            View plans <ArrowRight />
          </button>
        )}
        {page === Page.Accounts && data && <Accounts data={data} save={saveRemote} />}
        {page === Page.Team && data && <Team data={data} save={saveRemote} />}
        {!propertyList.length && page === Page.Dashboard && (
          <article className="mb-5">
            <h2>Welcome, {name}</h2>
            <p>Add your first property, then register houses and assign tenants.</p>
            <button className="primary" onClick={() => show('Add property')}>
              <Plus />
              Add property
            </button>
          </article>
        )}
        {(page === Page.Dashboard || page === Page.Reports) && (
          <Overview
            list={list}
            former={former}
            tenants={tenants}
            vacant={vacant}
            notices={notices}
            maintenance={maintenance}
            refunds={refunds}
            debts={debts}
            paid={paid}
            expected={expected}
            collectedPercent={collectedPercent}
            late={late}
            monthIndex={monthIndex}
            transactions={transactions}
            channels={channels}
            bars={bars}
            step={step}
            onOpenTenancies={() => go(Page.Tenancies)}
          />
        )}
        {page === Page.Properties && (
          <section className="properties">
            {propertyList.map((a, i) => {
              const houses = list.filter((u) => u.p === i)
              return (
                (propertyIndex < 0 || propertyIndex === i) && (
                  <article key={i}>
                    <Building2 color="#008777" />
                    <h2>{a.name}</h2>
                    <em>
                      {a.city} · {a.code}
                    </em>
                    <p>
                      {houses.length} houses ·{' '}
                      {houses.filter((u) => !u.name && !u.maintenance).length} vacant
                    </p>
                    <button
                      onClick={() => {
                        setPropertyIndex(i)
                        show('Add house')
                      }}
                    >
                      <Plus />
                      Add house
                    </button>
                  </article>
                )
              )
            })}
          </section>
        )}
        {page <= Page.Reports && (
          <article className="ledger-panel">
            <div className="heading">
              <h2>
                {
                  [
                    'Tenant payments',
                    'Houses',
                    'Tenant directory',
                    'Transaction history',
                    'Monthly report',
                  ][page]
                }
              </h2>
              <div className="tools">
                <label className="control">
                  <Search />
                  <input
                    placeholder="Search tenant or house..."
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                </label>
                <label className="control">
                  <ListFilter />
                  {status === 'All statuses' ? 'Filter' : status}
                  <select
                    aria-label="Filter"
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                  >
                    {[
                      'All statuses',
                      ...(payment
                        ? methods
                        : [
                            'Paid',
                            'Partial',
                            'Unpaid',
                            ...(page === Page.Properties ? ['Vacant', 'Maintenance'] : []),
                          ]),
                    ].map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </label>
                {page === Page.Dashboard ? (
                  <button className="link" onClick={() => setPage(Page.Tenants)}>
                    View all <ArrowRight />
                  </button>
                ) : (
                  <button onClick={exportRows}>
                    <Download />
                    Export
                  </button>
                )}
              </div>
            </div>
            <div className="overflow-auto">
              <table>
                <thead>
                  <tr>
                    {[
                      'Tenant',
                      'Property',
                      'House no.',
                      ...(payment
                        ? ['Method', 'Reference', 'Date', 'Amount']
                        : ['Monthly rent', 'Paid', 'Balance', 'Status']),
                      '',
                    ].map((s) => (
                      <th key={s}>{s}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {(payment ? history : rows.slice(0, page ? undefined : 6)).map((item, i) => {
                    const l = 'ref' in item ? item : null,
                      u = monthly.find((a) => a.id === item.id)!
                    return (
                      <tr key={i} onClick={() => show('Tenant details', u.id)}>
                        <td>
                          <div className="flex items-center gap-3">
                            <b className={'avatar a' + (u.id % 5)}>
                              {initials(u.name) || <DoorOpen />}
                            </b>
                            <span>
                              {u.name || u.status}
                              {u.exit && !monthIndex && <em>Former tenant</em>}
                              {u.notice && !u.exit && !monthIndex && <em>Notice given</em>}
                            </span>
                          </div>
                        </td>
                        <td>{u.property.name}</td>
                        <td>{u.no}</td>
                        {l ? (
                          <>
                            <td>{l.method}</td>
                            <td>{l.ref}</td>
                            <td>{l.date}</td>
                            <td>{money(l.amount)}</td>
                          </>
                        ) : (
                          <>
                            <td>{money(u.rent)}</td>
                            <td>{money(u.paid)}</td>
                            <td>{money(u.balance)}</td>
                            <td>
                              <span className={'pill ' + u.status}>{u.status}</span>
                            </td>
                          </>
                        )}
                        <td>
                          <button aria-label="View details">
                            <ArrowUpRight />
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
              {!(payment ? history : rows).length && (
                <p className="p-8 text-center">No matching records</p>
              )}
            </div>
          </article>
        )}
        {page === Page.Deposits && (
          <Deposits
            tenants={tenants}
            depositors={depositors}
            depositRows={depositRows}
            query={query}
            setQuery={setQuery}
            show={show}
          />
        )}
        {page === Page.Tenancies && (
          <Tenancies
            groups={groups}
            moves={moves}
            tab={tab}
            setTab={setTab}
            query={query}
            setQuery={setQuery}
            show={show}
            updateHouse={updateHouse}
          />
        )}
        {page === Page.Integrations && (
          <section className="properties">
            {methods.slice(0, 2).map((s, i) => (
              <article key={s}>
                {i ? <Landmark /> : <Smartphone />}
                <h2>{s}</h2>
                <em>{i ? 'Jenga API' : 'Daraja API'} · Not connected</em>
                <p>
                  Provider approval and a secure backend are required for automatic reconciliation.
                  Record verified receipts manually for now.
                </p>
                <button onClick={() => show('Record payment')}>Record payment</button>
              </article>
            ))}
          </section>
        )}
        {page === Page.Settings && (
          <article>
            <h2>{name} · Landlord</h2>
            <p>Currency: Kenyan Shilling (KES)</p>
            <label>
              Monthly rent due day{' '}
              <select
                className="border rounded p-2"
                value={due}
                onChange={(e) =>
                  data ? void saveRemote('due', { due: +e.target.value }) : setDue(+e.target.value)
                }
              >
                {Array.from({ length: 28 }, (_, i) => (
                  <option key={i}>{i + 1}</option>
                ))}
              </select>
            </label>
          </article>
        )}
        {page === Page.Settings && data?.subscription && !data.subscription.operator && (
          <Subscription details={data.subscription} save={saveRemote} />
        )}
        <footer>
          {demo ? 'Sample workspace · Changes reset on refresh' : 'Private workspace'} · Manual
          payments only
        </footer>
      </main>
      {modal && (
        <div
          className="shade"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setModal('')
          }}
        >
          <form onSubmit={save} role="dialog" aria-label={modal}>
            <div className="heading">
              <h2>{modal}</h2>
              <button type="button" onClick={() => setModal('')}>
                <X />
              </button>
            </div>
            <em>
              {label(monthIndex)} · {demo ? 'Sample workspace' : 'RentFlow'}
            </em>
            {modal === 'Tenant details' && unit ? (
              <TenantDetails
                unit={unit}
                deposits={deposits}
                logs={logs}
                monthIndex={monthIndex}
                show={show}
                updateHouse={updateHouse}
              />
            ) : depositForm && !unit ? (
              <p>No outstanding security deposits for this selection.</p>
            ) : modal === 'Record payment' && !unit ? (
              <p>No outstanding rent for this selection.</p>
            ) : modal === 'Add tenant' && !vacant.length ? (
              <button type="button" onClick={() => go(Page.Properties)}>
                No vacancies. Manage properties <ArrowRight />
              </button>
            ) : (
              <>
                {(modal === 'Move out' || modal === 'Record notice') && unit && (
                  <>
                    <h3>
                      {unit.name} · {unit.code}
                    </h3>
                    {modal === 'Record notice' ? (
                      <label>
                        Notice date
                        <input
                          type="date"
                          name="date"
                          required
                          defaultValue={today}
                          min={unit.since || dateString(month(unit.start))}
                          max={today}
                        />
                      </label>
                    ) : (
                      <>
                        {unit.notice && <em>Notice given {unit.notice}</em>}
                        <label>
                          Move-out date
                          <input
                            name="date"
                            type="date"
                            min={[first, unit.since || '', unit.notice || ''].sort().pop()}
                            max={today}
                            defaultValue={today}
                            required
                          />
                        </label>
                        <label>
                          Reason for leaving
                          <input required name="reason" />
                        </label>
                        <label>
                          House after move-out
                          <select name="condition">
                            <option>Vacant</option>
                            <option>Maintenance</option>
                          </select>
                        </label>
                        <em>
                          Confirm amounts in KES. Deposit held comes from recorded payments. Unpaid
                          rent includes all months since move-in, without proration.
                        </em>
                        <div className="grid grid-cols-2 gap-3">
                          {amounts.map((k) => (
                            <label key={k}>
                              {charges[k]}
                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                required
                                readOnly={k === 'deposit'}
                                defaultValue={draft[k]}
                                onChange={(e) =>
                                  setDraft({ ...draft, [k]: Number(e.target.value) })
                                }
                              />
                            </label>
                          ))}
                        </div>
                        <section className="settlement">
                          <h3>
                            {settlementLabel(draft)} · {money(Math.abs(net(draft)))}
                          </h3>
                          <em>
                            Closing this tenancy preserves receipts. No funds will be transferred.
                          </em>
                        </section>
                      </>
                    )}
                  </>
                )}
                {modal === 'Add property' && (
                  <>
                    <label>
                      Property name
                      <input required name="name" />
                    </label>
                    <label>
                      Location
                      <input required name="city" />
                    </label>
                    <label>
                      Property code
                      <input required pattern="[A-Za-z0-9]+" name="code" placeholder="SUN" />
                    </label>
                  </>
                )}
                {modal === 'Add house' && (
                  <>
                    <label>
                      Property
                      <select name="property" defaultValue={propertyIndex}>
                        {propertyList.map((a, i) => (
                          <option key={i} value={i}>
                            {a.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      House number
                      <input required pattern="[A-Za-z0-9]+" name="code" />
                    </label>
                    <label>
                      Monthly rent (KES)
                      <input type="number" name="rent" min="1" required />
                    </label>
                  </>
                )}
                {modal === 'Add tenant' && (
                  <>
                    <label>
                      Move-in date
                      <input
                        type="date"
                        name="since"
                        required
                        min={dateString(month(-11))}
                        max={today}
                        defaultValue={today}
                      />
                    </label>
                    <label>
                      Required security deposit (KES)
                      <input
                        name="required"
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="Defaults to one month’s rent"
                      />
                    </label>
                    <em>Enter 0 to waive. Record payments separately in Deposits.</em>
                    <em>A new reference and full monthly rent will apply.</em>
                    <label>
                      Full name
                      <input required name="name" />
                    </label>
                    <label>
                      Phone
                      <input name="phone" type="tel" />
                    </label>
                    <label>
                      Vacant house
                      <select
                        name="house"
                        defaultValue={
                          vacant.some((u) => u.id === selectedId) ? selectedId : vacant[0].id
                        }
                      >
                        {vacant.map((u) => (
                          <option key={u.id} value={u.id}>
                            {u.property.name} · {u.no} · {money(u.rent)}
                          </option>
                        ))}
                      </select>
                    </label>
                  </>
                )}
                {(depositForm || modal === 'Record payment') && unit && (
                  <>
                    {!depositForm && (
                      <label>
                        Rent month
                        <select
                          value={monthIndex}
                          onChange={(e) => chooseRentMonth(+e.target.value)}
                        >
                          {rentMonths.map((i) => (
                            <option key={i} value={i}>
                              {label(i)}
                            </option>
                          ))}
                        </select>
                      </label>
                    )}
                    <label>
                      Tenant and house
                      <select value={selectedId} onChange={(e) => setSelectedId(+e.target.value)}>
                        {(depositForm ? depositors : owing).map((u) => (
                          <option key={u.id} value={u.id}>
                            {u.name} · {u.reference}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Amount (KES) · Balance {num(remaining)}
                      <input
                        key={`${selectedId}:${monthIndex}`}
                        required
                        type="number"
                        step="0.01"
                        min="0.01"
                        max={remaining}
                        defaultValue={remaining}
                        name="amount"
                      />
                    </label>
                    <label>
                      Payment method
                      <select name="method">
                        {methods.map((s) => (
                          <option key={s}>{s}</option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Transaction or receipt number
                      <input name="ref" required />
                    </label>
                    <label>
                      Date paid
                      <input
                        name="date"
                        type="date"
                        min={unit.since || dateString(month(unit.start))}
                        max={today}
                        defaultValue={today}
                        required
                      />
                    </label>
                    <em>Manual entry only. No money will be transferred.</em>
                  </>
                )}
                {error && <p className="text-red-600">{error}</p>}
                <button className="primary">
                  {modal === 'Move out' ? 'Confirm move-out' : modal}
                </button>
              </>
            )}
          </form>
        </div>
      )}
    </div>
  )
}
