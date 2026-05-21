import { useState, useEffect } from 'react'
import { getQty, LEDGER_LABELS, athleteById, findItem } from '../data/index'
import { icons, LedgerPill, Avatar, ScannerInput, useToast } from '../components/ui/index'

export function OuttakeView({ items, ledger, navigate, dispatch, params, athletes }) {
  const toast = useToast()
  const [activeLedger, setActiveLedger] = useState(params?.ledger || (ledger === 'nimrod' ? 'nimrod' : 'team'))
  const [queue, setQueue] = useState([])
  const [athlete, setAthlete] = useState(null)
  const [note, setNote] = useState('')

  useEffect(() => {
    if (params?.sku) addToQueue(params.sku)
  }, [])

  const addToQueue = (code) => {
    const it = findItem(items, code)
    if (!it) { toast({ title: 'Unknown code', msg: code + ' — intake it first.', kind: 'danger' }); return }
    setQueue(q => {
      const existing = q.find(x => x.sku === it.sku)
      if (existing) return q.map(x => x.sku === it.sku ? { ...x, qty: x.qty + 1 } : x)
      return [{ sku: it.sku, qty: 1, name: it.name, currentQty: getQty(it, activeLedger), perTin: it.qtyPerUnit }, ...q]
    })
  }

  const setQty = (sku, qty) => {
    if (qty <= 0) setQueue(q => q.filter(x => x.sku !== sku))
    else setQueue(q => q.map(x => x.sku === sku ? { ...x, qty } : x))
  }

  const total = queue.reduce((s, x) => s + x.qty, 0)
  const totalRounds = queue.reduce((s, x) => s + x.qty * x.perTin, 0)
  const canCommit = queue.length > 0 && (activeLedger !== 'team' || !!athlete)

  const commit = () => {
    if (!canCommit) return
    const athId = activeLedger === 'team' ? athlete : null
    queue.forEach(x => dispatch({
      type: 'out', sku: x.sku, qty: -x.qty,
      ledger: activeLedger,
      athlete: athId,
      note: note || (activeLedger === 'team' ? 'Distributed to athlete' : 'Retail sale'),
    }))
    const a = athId && athleteById(athId, athletes)
    toast({
      title: (activeLedger === 'team' ? 'Distributed' : 'Sold') + ' · ' + total + ' tin' + (total === 1 ? '' : 's'),
      msg: queue.length + ' SKU · ' + totalRounds.toLocaleString() + ' rounds' + (a ? ' → ' + a.short : ''),
    })
    setQueue([]); setAthlete(null); setNote('')
  }

  const selectedAthlete = athlete && athleteById(athlete, athletes)

  return (
    <div className="page" style={{ maxWidth: 'none' }}>
      <div className="page-head">
        <div>
          <div className="row" style={{ marginBottom: 6 }}><LedgerPill ledger={activeLedger}/></div>
          <h1 className="page-title">{activeLedger === 'team' ? 'Distribute to athlete' : 'Retail outtake'}</h1>
          <div className="page-sub">{activeLedger === 'team' ? 'Scan tins as they leave the team pool with the athlete.' : 'Scan tins leaving retail stock.'}</div>
        </div>
        <div className="row">
          <button className="btn" onClick={() => { setQueue([]); setAthlete(null); setNote('') }} disabled={!queue.length}>Clear</button>
          <button className="btn primary lg" onClick={commit} disabled={!canCommit}>
            {icons.out} Commit · {total} tin{total === 1 ? '' : 's'}
          </button>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-body row" style={{ gap: 12, flexWrap: 'wrap' }}>
          <div>
            <div className="kpi-label">Source ledger</div>
            <div className="row" style={{ marginTop: 6, gap: 6 }}>
              <button className={'btn ' + (activeLedger === 'nimrod' ? 'primary' : '')} onClick={() => { setActiveLedger('nimrod'); setAthlete(null); setQueue([]) }}>
                <span className="ldot" style={{ width: 6, height: 6, borderRadius: 3, background: LEDGER_LABELS.nimrod.accent }}/> Nimrod · sale
              </button>
              <button className={'btn ' + (activeLedger === 'team' ? 'primary' : '')} onClick={() => { setActiveLedger('team'); setQueue([]) }}>
                <span className="ldot" style={{ width: 6, height: 6, borderRadius: 3, background: LEDGER_LABELS.team.accent }}/> Team · distribute
              </button>
            </div>
          </div>
          <div style={{ flex: 1 }}/>
          <div>
            <div className="kpi-label">Note (optional)</div>
            <input className="input" style={{ marginTop: 6, width: 280 }} value={note} onChange={e => setNote(e.target.value)} placeholder={activeLedger === 'team' ? 'e.g. Match prep · range session' : 'e.g. Walk-in sale'}/>
          </div>
        </div>
      </div>

      {activeLedger === 'team' && (
        <div className="card" style={{ marginBottom: 16 }}>
          <div className="card-head">
            <div>
              <div className="card-title">
                Athlete{selectedAthlete
                  ? <span style={{ color: 'var(--accent-text)', marginLeft: 6 }}>· {selectedAthlete.name}</span>
                  : <span className="dim" style={{ marginLeft: 6, fontWeight: 400 }}>· required</span>}
              </div>
              <div className="card-sub">Each distribution is recorded against an athlete.</div>
            </div>
            {athlete && <button className="btn sm ghost" onClick={() => setAthlete(null)}>Clear</button>}
          </div>
          <div className="card-body">
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <div>
                <div className="kpi-label" style={{ marginBottom: 6 }}>Rifle squad</div>
                <div className="ath-grid">
                  {(athletes || []).filter(a => a.squad === 'rifle').map(a => (
                    <div key={a.id} className={'ath-chip ' + (athlete === a.id ? 'selected' : '')} onClick={() => setAthlete(a.id)}>
                      <Avatar user={a} size={24}/>
                      <div className="meta"><div className="nm">{a.short}</div><div className="sq">{a.squad}</div></div>
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <div className="kpi-label" style={{ marginBottom: 6 }}>Pistol squad</div>
                <div className="ath-grid">
                  {(athletes || []).filter(a => a.squad === 'pistol').map(a => (
                    <div key={a.id} className={'ath-chip ' + (athlete === a.id ? 'selected' : '')} onClick={() => setAthlete(a.id)}>
                      <Avatar user={a} size={24}/>
                      <div className="meta"><div className="nm">{a.short}</div><div className="sq">{a.squad}</div></div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1.3fr 1fr', gap: 16 }}>
        <div className="card">
          <div className="card-head">
            <div className="card-title">Scan items leaving stock</div>
            <span className="scan-indicator"><span className="scan-dot"/>Scanner ready</span>
          </div>
          <div className="card-body">
            <ScannerInput onScan={addToQueue} placeholder={'Scan tin to add to ' + (activeLedger === 'team' ? 'distribution' : 'sale') + ' queue…'}/>
            <div className="dim-er" style={{ fontSize: 11, marginTop: 10 }}>
              Each scan adds 1 tin · re-scanning the same SKU increments. Adjust with − / + in the queue.
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-head">
            <div className="card-title">Pending {activeLedger === 'team' ? 'distribution' : 'sale'}</div>
            <div className="card-sub">{queue.length} item{queue.length === 1 ? '' : 's'} · {total} tin{total === 1 ? '' : 's'} · {totalRounds.toLocaleString()} rounds</div>
          </div>
          <div className="card-body flush" style={{ maxHeight: 420, overflow: 'auto' }}>
            {queue.length === 0 ? (
              <div className="empty"><div className="empty-title">Queue empty</div>Scan an item to begin.</div>
            ) : (
              <table className="table">
                <thead><tr><th>Item</th><th className="num">Tins</th><th></th></tr></thead>
                <tbody>
                  {queue.map(x => {
                    const willGo = x.currentQty - x.qty
                    return (
                      <tr key={x.sku}>
                        <td>
                          <div>{x.name}</div>
                          <div className="dim" style={{ fontSize: 11 }}>
                            <span className="mono">{x.sku}</span> · on hand {x.currentQty} → <span style={{ color: willGo < 0 ? 'var(--danger)' : willGo < 3 ? 'var(--warning)' : 'var(--text-2)', fontWeight: 600 }}>{willGo}</span>
                          </div>
                        </td>
                        <td className="num">
                          <div className="row" style={{ justifyContent: 'flex-end', gap: 4 }}>
                            <button className="btn sm" onClick={() => setQty(x.sku, x.qty - 1)}>−</button>
                            <span style={{ minWidth: 24, textAlign: 'center', fontFamily: 'var(--font-mono)' }}>{x.qty}</span>
                            <button className="btn sm" onClick={() => setQty(x.sku, x.qty + 1)}>+</button>
                          </div>
                        </td>
                        <td><button className="btn ghost sm" onClick={() => setQty(x.sku, 0)}>{icons.x}</button></td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
