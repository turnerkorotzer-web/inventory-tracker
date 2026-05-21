import { useState, useMemo, useEffect } from 'react'
import { getQty, getPar, stockLevel } from '../data/index'
import { icons, LedgerPill, StockBadge } from '../components/ui/index'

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
          <span className="scan-indicator"><span className="scan-dot"/>Scanner ready</span>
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
