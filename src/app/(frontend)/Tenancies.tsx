import { Search, ArrowRight } from 'lucide-react'
import { money } from '@/lib/format'
import { net, settlementLabel, type House, type Tenancy } from '@/lib/tenancy'

type Props = {
  groups: Record<string, Tenancy[]>
  moves: Tenancy[]
  tab: string
  setTab: (tab: string) => void
  query: string
  setQuery: (query: string) => void
  show: (title: string, id?: number) => void
  updateHouse: (id: number, patch: Partial<House>) => void
}

export default function Tenancies({
  groups,
  moves,
  tab,
  setTab,
  query,
  setQuery,
  show,
  updateHouse,
}: Props) {
  return (
    <article className="ledger-panel">
      <div className="heading">
        <h2>Tenancies</h2>
        <label className="control">
          <Search />
          <input
            placeholder="Search tenant or house..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
      </div>
      <div className="tools flex-wrap px-5 pb-5">
        {Object.entries(groups).map(([name, items]) => (
          <button
            key={name}
            className={tab === name ? 'primary' : ''}
            onClick={() => {
              setTab(name)
              setQuery('')
            }}
          >
            {name} · {items.length}
          </button>
        ))}
      </div>
      <div className="overflow-auto">
        <table>
          <thead>
            <tr>
              {['Tenant', 'Property', 'House', 'Monthly rent', 'Status', ''].map((h) => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {moves.map((u) => (
              <tr key={u.id} onClick={() => show('Tenant details', u.id)}>
                <td>
                  {u.name || '—'}
                  <em>{u.name ? u.reference : ''}</em>
                </td>
                <td>
                  {u.property.name}
                  <em>{u.property.city}</em>
                </td>
                <td>{u.no}</td>
                <td>{money(u.rent)}</td>
                <td>
                  {u.exit ? (
                    <>
                      {settlementLabel(u.exit)} · {money(Math.abs(net(u.exit)))}
                      <em>Left {u.exit.date}</em>
                    </>
                  ) : u.notice ? (
                    'Notice · ' + u.notice
                  ) : u.name ? (
                    'Occupied'
                  ) : (
                    u.status
                  )}
                </td>
                <td>
                  <div className="tools" onClick={(e) => e.stopPropagation()}>
                    {u.exit ? (
                      <button onClick={() => show('Tenant details', u.id)}>View settlement</button>
                    ) : u.name ? (
                      <>
                        <button
                          onClick={() =>
                            u.notice
                              ? updateHouse(u.id, { notice: undefined })
                              : show('Record notice', u.id)
                          }
                        >
                          {u.notice ? 'Cancel notice' : 'Record notice'}
                        </button>
                        <button className="link" onClick={() => show('Move out', u.id)}>
                          Move out <ArrowRight />
                        </button>
                      </>
                    ) : u.maintenance ? (
                      <button onClick={() => updateHouse(u.id, { maintenance: false })}>
                        Mark vacant
                      </button>
                    ) : (
                      <>
                        <button onClick={() => updateHouse(u.id, { maintenance: true })}>
                          Maintenance
                        </button>
                        <button className="link" onClick={() => show('Add tenant', u.id)}>
                          Move in
                        </button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!moves.length && (
          <p className="p-8 text-center">
            {query
              ? 'No matching records'
              : tab === 'Former tenants'
                ? 'Completed move-outs and final settlements will appear here.'
                : 'No houses in this group.'}
          </p>
        )}
      </div>
    </article>
  )
}
