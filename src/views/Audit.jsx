import { useState, useMemo } from 'react'
import { getQty, LEDGER_LABELS, findItem } from '../data/index'
import { icons, LedgerPill, ScannerInput, useToast } from '../components/ui/index'

export function AuditView({ items, ledger, dispatch, currentUser }) {
  const toast = useToast()
  const [active, setActive] = useState(false)
  const [auditLedger, setAuditLedger] = useState(ledger === 'all' ? 'nimrod' : ledger)
  const [typeScope, setTypeScope] = useState('All')
  const [counts, setCounts] = useState({})
  const [lastScan, setLastScan] = useState(null)

  const scopeItems = useMemo(() => {
    return items.filter(i => typeScope === 'All' || i.type === typeScope)
  }, [items, typeScope])

  const start = () => { setActive(true); setCounts({}); setLastScan(null) }
  const reset = () => { setActive(false); setCounts({}); setLastScan(null) }

  const handleScan = (code) => {
    if (!active) return
    const it = findItem(items, code)
    if (!it) {
      toast({ title: 'Unknown code', msg: code, kind: 'danger' })
      setLastScan({ code, unknown: true, time: Date.now() })
      return
    }
    if (typeScope !== 'All' && it.type !== typeScope) {
      toast({ title: 'Out of scope', msg: it.name + ' · ' + it.type, kind: 'warn' })
      return
    }
    setCounts(c => ({ ...c, [it.sku]: (c[it.sku] || 0) + 1 }))
    setLastScan({ sku: it.sku, name: it.name, expected: getQty(it, auditLedger), time: Date.now() })
  }

  const totalCounted = Object.values(counts).reduce((s, v) => s + v, 0)
  const totalExpected = scopeItems.reduce((s, i) => s + getQty(i, auditLedger), 0)
  const skuTouched = Object.keys(counts).length

  const rows = scopeItems.map(it => {
    const expected = getQty(it, auditLedger)
    const actual = counts[it.sku] || 0
    const variance = actual - expected
    const status = actual === 0 ? 'pending' : variance === 0 ? 'match' : variance > 0 ? 'over' : 'short'
    return { ...it, expected, actual, variance, status }
  }).sort((a, b) => (b.actual > 0 ? 1 : 0) - (a.actual > 0 ? 1 : 0))

  const commit = () => {
    rows.forEach(r => {
      if (r.actual > 0 || r.variance !== 0) {
        dispatch({ type: 'audit', sku: r.sku, adjust: r.variance, ledger: auditLedger, note: 'Audit reconciled · ' + auditLedger })
      }
    })
    toast({ title: 'Audit complete', msg: skuTouched + ' SKUs · ' + totalCounted + ' tins verified in ' + LEDGER_LABELS[auditLedger].label })
    reset()
  }

  if (!active) {
    return (
      <div className="page" style={{ maxWidth: 900 }}>
        <div className="page-head">
          <div>
            <h1 className="page-title">Audit</h1>
            <div className="page-sub">Scan-through count. The system tallies your scans against expected on-hand for the chosen ledger.</div>
          </div>
        </div>

        <div className="card">
          <div className="card-head"><div className="card-title">Set up audit session</div></div>
          <div className="card-body col" style={{ gap: 16 }}>
            <div>
              <label className="field-label">Ledger to audit</label>
              <div className="row" style={{ gap: 6 }}>
                <button className={'btn ' + (auditLedger === 'nimrod' ? 'primary' : '')} onClick={() => setAuditLedger('nimrod')}>
                  <span className="ldot" style={{ width: 6, height: 6, borderRadius: 3, background: LEDGER_LABELS.nimrod.accent }}/> Nimrod retail
                </button>
                <button className={'btn ' + (auditLedger === 'team' ? 'primary' : '')} onClick={() => setAuditLedger('team')}>
                  <span className="ldot" style={{ width: 6, height: 6, borderRadius: 3, background: LEDGER_LABELS.team.accent }}/> Team pool
                </button>
              </div>
              <div className="field-help">Audits are committed against this ledger's quantities only.</div>
            </div>

            <div>
              <label className="field-label">Scope</label>
              <div className="row" style={{ gap: 6 }}>
                {['All', 'Air Pellets', 'Gunpowder Rounds'].map(c => (
                  <button key={c} className={'btn sm ' + (typeScope === c ? 'primary' : '')} onClick={() => setTypeScope(c)}>{c}</button>
                ))}
              </div>
              <div className="field-help">{scopeItems.length} SKU{scopeItems.length === 1 ? '' : 's'} · {scopeItems.reduce((s,i) => s + getQty(i, auditLedger), 0)} tins expected.</div>
            </div>

            <div className="divider"/>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
              <div className="kpi">
                <div className="kpi-label">Ledger</div>
                <div style={{ fontSize: 18, fontWeight: 600, marginTop: 6 }}>{LEDGER_LABELS[auditLedger].label}</div>
                <div className="kpi-delta">{LEDGER_LABELS[auditLedger].sub}</div>
              </div>
              <div className="kpi">
                <div className="kpi-label">In scope</div>
                <div className="kpi-value" style={{ fontSize: 24 }}>{scopeItems.length}</div>
                <div className="kpi-delta">SKUs</div>
              </div>
              <div className="kpi">
                <div className="kpi-label">Expected tins</div>
                <div className="kpi-value" style={{ fontSize: 24 }}>{scopeItems.reduce((s,i) => s + getQty(i, auditLedger), 0)}</div>
              </div>
            </div>

            <div className="row">
              <div className="spacer"/>
              <button className="btn primary lg" onClick={start}>{icons.clipboard} Start audit session</button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="page" style={{ maxWidth: 'none' }}>
      <div className="page-head">
        <div>
          <div className="row" style={{ marginBottom: 4 }}>
            <span className="badge ok"><span className="dot"/>Live</span>
            <LedgerPill ledger={auditLedger}/>
            <span className="dim">·</span>
            <span className="dim">Scope: <strong style={{ color: 'var(--text)' }}>{typeScope}</strong></span>
            <span className="dim">·</span>
            <span className="dim">Auditor: <strong style={{ color: 'var(--text)' }}>{currentUser?.name || '—'}</strong></span>
          </div>
          <h1 className="page-title">Audit · {skuTouched}/{scopeItems.length} SKUs scanned</h1>
          <div className="page-sub">{totalCounted} of {totalExpected} tins accounted for</div>
        </div>
        <div className="row">
          <button className="btn" onClick={reset}>Cancel</button>
          <button className="btn primary lg" onClick={commit} disabled={skuTouched === 0}>{icons.check} Commit audit</button>
        </div>
      </div>

      <div style={{ marginBottom: 16 }}>
        <div className="progress-bar" style={{ height: 8 }}>
          <div style={{ width: (totalExpected ? Math.min(100, totalCounted / totalExpected * 100) : 0) + '%' }}/>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 360px', gap: 16 }}>
        <div className="col" style={{ gap: 16 }}>
          <div className="card">
            <div className="card-head">
              <div className="card-title">Scan next tin</div>
              <span className="scan-indicator"><span className="scan-dot"/>Listening</span>
            </div>
            <div className="card-body">
              <ScannerInput onScan={handleScan} placeholder="Scan tin to count…"/>
              {lastScan && (
                <div style={{ marginTop: 14, padding: 12, background: lastScan.unknown ? 'var(--danger-soft)' : 'var(--accent-soft)', borderRadius: 6, display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ width: 28, height: 28, borderRadius: 14, background: lastScan.unknown ? 'var(--danger)' : 'var(--accent)', color: '#000', display: 'grid', placeItems: 'center' }}>
                    {lastScan.unknown ? icons.x : icons.check}
                  </div>
                  <div style={{ flex: 1 }}>
                    {lastScan.unknown ? (
                      <>
                        <div style={{ fontWeight: 600, color: 'var(--danger)' }}>Unknown code</div>
                        <div className="dim mono" style={{ fontSize: 12 }}>{lastScan.code}</div>
                      </>
                    ) : (
                      <>
                        <div style={{ fontWeight: 600 }}>{lastScan.name}</div>
                        <div className="dim" style={{ fontSize: 12 }}>
                          Counted {counts[lastScan.sku] || 0} · expected {lastScan.expected}
                          {(counts[lastScan.sku] || 0) > lastScan.expected && <span style={{ color: 'var(--warning)' }}> · over by {(counts[lastScan.sku] || 0) - lastScan.expected}</span>}
                        </div>
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="card">
            <div className="card-head">
              <div className="card-title">Tally</div>
              <div className="card-sub">Items in scope · variance shown live</div>
            </div>
            <div className="card-body flush" style={{ maxHeight: 520, overflow: 'auto' }}>
              <table className="table">
                <thead>
                  <tr>
                    <th>Item</th>
                    <th className="num">Expected</th>
                    <th className="num">Counted</th>
                    <th className="num">Variance</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map(r => (
                    <tr key={r.sku} style={r.actual > 0 ? { background: 'var(--surface)' } : null}>
                      <td>
                        <div>{r.name}</div>
                        <div className="dim mono" style={{ fontSize: 11 }}>{r.sku}</div>
                      </td>
                      <td className="num dim">{r.expected}</td>
                      <td className="num" style={{ fontWeight: 600, color: r.actual === 0 ? 'var(--text-3)' : 'var(--text)' }}>{r.actual || '—'}</td>
                      <td className="num" style={{ color: r.status === 'pending' ? 'var(--text-3)' : r.variance === 0 ? 'var(--accent-text)' : r.variance > 0 ? 'var(--warning)' : 'var(--danger)', fontWeight: 600 }}>
                        {r.status === 'pending' ? '—' : (r.variance > 0 ? '+' : '') + r.variance}
                      </td>
                      <td>
                        {r.status === 'pending' && <span className="badge"><span className="dot"/>Pending</span>}
                        {r.status === 'match'   && <span className="badge ok"><span className="dot"/>Match</span>}
                        {r.status === 'over'    && <span className="badge warn"><span className="dot"/>Over</span>}
                        {r.status === 'short'   && <span className="badge err"><span className="dot"/>Short</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="col" style={{ gap: 16 }}>
          <div className="kpi">
            <div className="kpi-label">SKUs scanned</div>
            <div className="kpi-value">{skuTouched}<span style={{ color: 'var(--text-3)', fontSize: 18, fontWeight: 400 }}> / {scopeItems.length}</span></div>
          </div>
          <div className="kpi">
            <div className="kpi-label">Tins counted</div>
            <div className="kpi-value">{totalCounted}<span style={{ color: 'var(--text-3)', fontSize: 18, fontWeight: 400 }}> / {totalExpected}</span></div>
          </div>
          <div className="kpi">
            <div className="kpi-label">Variances</div>
            <div style={{ display: 'flex', gap: 12, marginTop: 4, alignItems: 'baseline' }}>
              <div><span style={{ fontSize: 20, fontWeight: 600, color: 'var(--warning)' }}>{rows.filter(r => r.variance > 0).length}</span><span className="dim" style={{ fontSize: 11 }}> over</span></div>
              <div><span style={{ fontSize: 20, fontWeight: 600, color: 'var(--danger)' }}>{rows.filter(r => r.actual > 0 && r.variance < 0).length}</span><span className="dim" style={{ fontSize: 11 }}> short</span></div>
              <div><span style={{ fontSize: 20, fontWeight: 600, color: 'var(--accent-text)' }}>{rows.filter(r => r.actual > 0 && r.variance === 0).length}</span><span className="dim" style={{ fontSize: 11 }}> match</span></div>
            </div>
          </div>

          <div className="card">
            <div className="card-head"><div className="card-title">Tip</div></div>
            <div className="card-body" style={{ fontSize: 12, color: 'var(--text-2)', lineHeight: 1.55 }}>
              Scan every physical tin you find in {LEDGER_LABELS[auditLedger].label.toLowerCase()} storage. The system increments the counted column per scan. When you commit, on-hand totals for this ledger are reconciled.
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
