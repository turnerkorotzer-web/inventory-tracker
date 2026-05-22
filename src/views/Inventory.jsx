import { useState, useMemo, useEffect, useRef, useCallback } from 'react'
import { getQty, getPar, stockLevel } from '../data/index'
import { icons, LedgerPill, StockBadge, CameraScanner } from '../components/ui/index'
import { useScanner } from '../hooks/useScanner'

function InventoryScanBar({ items, navigate }) {
  const [code, setCode] = useState('')
  const [result, setResult] = useState(null) // null | { item } | { missing: code }
  const [showCamera, setShowCamera] = useState(false)
  const inputRef = useRef(null)

  const lookup = useCallback((raw) => {
    const c = raw.trim()
    if (!c) return
    setCode(c)
    const item =
      items.find(i => i.sku === c) ||
      items.find(i => i.barcode && i.barcode === c)
    setResult(item ? { item } : { missing: c })
    inputRef.current?.focus()
  }, [items])

  // USB scanner fires while focus is outside any input — captured globally
  useScanner(lookup)

  // USB scanner fires while this input is focused — captured by onKeyDown
  const handleKey = (e) => { if (e.key === 'Enter') lookup(code) }

  const clear = () => { setCode(''); setResult(null); inputRef.current?.focus() }

  return (
    <div className="card" style={{ marginBottom: 16 }}>
      <div className="card-head">
        <div>
          <div className="card-title">Scan to look up</div>
          <div className="card-sub">USB scanner · type SKU · or use camera</div>
        </div>
        <span className="scan-indicator"><span className="scan-dot"/>Ready</span>
      </div>
      <div className="card-body" style={{ paddingBottom: result ? 0 : undefined }}>
        <div className="row" style={{ gap: 8 }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <div style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-3)' }}>
              {icons.barcode}
            </div>
            <input
              ref={inputRef}
              className="input xl"
              style={{ paddingLeft: 40 }}
              placeholder="Scan barcode or type SKU / UPC…"
              value={code}
              onChange={e => { setCode(e.target.value); setResult(null) }}
              onKeyDown={handleKey}
              spellCheck={false}
              autoComplete="off"
            />
          </div>
          {/* Camera button — to add phone camera support later, replace CameraScanner
              with your new camera component. The onScan callback stays the same. */}
          <button className="btn lg" onClick={() => setShowCamera(true)} title="Use camera">{icons.cam} Camera</button>
          <button className="btn primary lg" onClick={() => lookup(code)} disabled={!code.trim()}>Look up</button>
          {result && <button className="btn ghost lg" onClick={clear} title="Clear">{icons.x}</button>}
        </div>

        {result?.item && (
          <div style={{ marginTop: 12, padding: 12, background: 'var(--accent-soft)', borderRadius: 6, display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 32, height: 32, borderRadius: 16, background: 'var(--accent)', color: '#000', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
              {icons.check}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 600 }}>{result.item.name}</div>
              <div className="dim" style={{ fontSize: 12 }}>
                {result.item.caliber} · Nimrod: <strong style={{ color: 'var(--text)' }}>{result.item.nimrodQty}</strong> · Team: <strong style={{ color: 'var(--text)' }}>{result.item.teamQty}</strong>
              </div>
            </div>
            <button className="btn primary" onClick={() => navigate('detail', { sku: result.item.sku })}>
              View details →
            </button>
            <button className="btn" onClick={() => navigate('outtake', { sku: result.item.sku })}>
              {icons.out} Distribute
            </button>
          </div>
        )}

        {result?.missing && (
          <div style={{ marginTop: 12, padding: 12, background: 'var(--surface-hi)', borderRadius: 6, border: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 32, height: 32, borderRadius: 16, background: 'var(--surface)', border: '1px solid var(--border)', display: 'grid', placeItems: 'center', flexShrink: 0, color: 'var(--text-3)' }}>
              {icons.search}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 600 }}>Not in catalog</div>
              <div className="dim mono" style={{ fontSize: 12 }}>{result.missing}</div>
            </div>
            <button
              className="btn primary"
              onClick={() => navigate('add', { sku: result.missing })}
            >
              {icons.plus} Add as new item
            </button>
          </div>
        )}
      </div>

      {showCamera && (
        <CameraScanner
          onScan={(c) => { setShowCamera(false); lookup(c) }}
          onClose={() => setShowCamera(false)}
        />
      )}
    </div>
  )
}

export function Inventory({ items, ledger, navigate, params }) {
  const [query, setQuery] = useState("")
  const [type, setType] = useState("All")
  const [stockFilter, setStockFilter] = useState(params?.filter || "All")
  const [sort, setSort] = useState({ key: "name", dir: "asc" })

  useEffect(() => { if (params?.filter) setStockFilter(params.filter) }, [params?.filter])

  const filtered = useMemo(() => {
    let r = items
    if (type !== "All") r = r.filter(i => i.type === type)
    if (stockFilter !== "All") {
      r = r.filter(i => {
        const l = ledger === "all" ? "nimrod" : ledger
        const lvl = stockLevel(i, l)
        if (stockFilter === "Below par") return lvl === "low" || lvl === "out"
        if (stockFilter === "OK")        return lvl === "ok" || lvl === "mid"
        if (stockFilter === "Out")       return lvl === "out"
        return true
      })
    }
    if (query) {
      const q = query.toLowerCase()
      r = r.filter(i =>
        i.name.toLowerCase().includes(q) ||
        i.brand.toLowerCase().includes(q) ||
        i.variety.toLowerCase().includes(q) ||
        i.sku.toLowerCase().includes(q) ||
        i.caliber.toLowerCase().includes(q) ||
        (i.barcode && i.barcode.includes(q))
      )
    }
    return [...r].sort((a, b) => {
      let av, bv
      if (sort.key === "qty") { av = getQty(a, ledger); bv = getQty(b, ledger) }
      else if (sort.key === "par") { av = getPar(a, ledger); bv = getPar(b, ledger) }
      else { av = a[sort.key]; bv = b[sort.key] }
      const cmp = typeof av === "number" ? av - bv : String(av).localeCompare(String(bv))
      return sort.dir === "asc" ? cmp : -cmp
    })
  }, [items, query, type, stockFilter, sort, ledger])

  const totalTins = filtered.reduce((s, i) => s + getQty(i, ledger), 0)

  const headerCell = (label, key, opts = {}) => {
    const active = sort.key === key
    return (
      <th className={opts.num ? "num" : ""} style={{ cursor: "pointer", userSelect: "none", whiteSpace: "nowrap" }}
        onClick={() => setSort(s => ({ key, dir: s.key === key && s.dir === "asc" ? "desc" : "asc" }))}>
        {label}{active && (sort.dir === "asc" ? " ↑" : " ↓")}
      </th>
    )
  }

  return (
    <div className="page" style={{ maxWidth: "none" }}>
      <div className="page-head">
        <div>
          <div className="row" style={{ marginBottom: 6 }}><LedgerPill ledger={ledger}/></div>
          <h1 className="page-title">Inventory</h1>
          <div className="page-sub">{filtered.length} of {items.length} SKUs · {totalTins.toLocaleString()} tins shown</div>
        </div>
        <div className="row">
          <button className="btn" onClick={() => navigate("export")}>{icons.download} Export</button>
          {ledger !== "team" && <button className="btn primary" onClick={() => navigate("add")}>{icons.in} Intake</button>}
        </div>
      </div>

      <InventoryScanBar items={items} navigate={navigate}/>

      <div className="card">
        <div className="card-head" style={{ gap: 8, flexWrap: "wrap" }}>
          <div className="row" style={{ flex: 1, gap: 8, flexWrap: "wrap" }}>
            <div style={{ position: "relative", width: 260 }}>
              <div style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "var(--text-3)" }}>{icons.search}</div>
              <input className="input" style={{ paddingLeft: 30 }} placeholder="Search name, SKU, caliber, brand…" value={query} onChange={e => setQuery(e.target.value)}/>
            </div>
            <select className="select" style={{ width: 170 }} value={type} onChange={e => setType(e.target.value)}>
              <option>All</option>
              <option>Air Pellets</option>
              <option>Gunpowder Rounds</option>
            </select>
            <select className="select" style={{ width: 140 }} value={stockFilter} onChange={e => setStockFilter(e.target.value)}>
              <option>All</option>
              <option>Below par</option>
              <option>OK</option>
              <option>Out</option>
            </select>
          </div>
        </div>
        <div className="card-body flush">
          <table className="table">
            <thead>
              <tr>
                {headerCell("Item", "name")}
                {headerCell("Caliber", "caliber")}
                {headerCell("Type", "type")}
                {headerCell("SKU", "sku")}
                {ledger === "all" ? (
                  <>
                    <th className="num" style={{ whiteSpace: "nowrap" }}>Nimrod</th>
                    <th className="num" style={{ whiteSpace: "nowrap" }}>Team</th>
                    <th className="num" style={{ whiteSpace: "nowrap" }}>Total</th>
                  </>
                ) : (
                  <>
                    {headerCell("On hand", "qty", { num: true })}
                    {headerCell("Par", "par", { num: true })}
                    <th className="num">Per tin</th>
                  </>
                )}
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(i => (
                <tr key={i.sku} className="clickable" onClick={() => navigate("detail", { sku: i.sku })}>
                  <td>
                    <div>{i.name}</div>
                    <div className="dim" style={{ fontSize: 11, marginTop: 1 }}>{i.weight}{i.diameter ? " · " + i.diameter : ""}{i.speed ? " · " + i.speed : ""}</div>
                  </td>
                  <td className="dim">{i.caliber}</td>
                  <td className="dim">{i.type === "Air Pellets" ? "Pellet" : "Rimfire"}</td>
                  <td className="mono" style={{ fontSize: 11 }}>{i.sku}</td>
                  {ledger === "all" ? (
                    <>
                      <td className="num" style={{ color: i.nimrodQty === 0 ? "var(--danger)" : "var(--text)", fontWeight: 600 }}>{i.nimrodQty}</td>
                      <td className="num" style={{ color: i.teamQty === 0 ? "var(--text-3)" : "var(--text)", fontWeight: 600 }}>{i.teamQty}</td>
                      <td className="num" style={{ fontWeight: 600 }}>{i.nimrodQty + i.teamQty}</td>
                    </>
                  ) : (
                    <>
                      <td className="num" style={{
                        color: getQty(i, ledger) === 0 ? "var(--danger)"
                             : stockLevel(i, ledger) === "low" ? "var(--warning)" : "var(--text)",
                        fontWeight: 600,
                      }}>{getQty(i, ledger)}</td>
                      <td className="num dim">{getPar(i, ledger)}</td>
                      <td className="num dim">{i.qtyPerUnit}</td>
                    </>
                  )}
                  <td><StockBadge item={i} ledger={ledger === "all" ? "nimrod" : ledger}/></td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan={8}><div className="empty"><div className="empty-title">No matches</div>Try clearing filters.</div></td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
