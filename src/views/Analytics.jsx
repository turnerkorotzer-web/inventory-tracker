import { useState, useMemo } from 'react'
import { LEDGER_LABELS, getQty, fmtRelative } from '../data/index'
import { icons, LedgerPill } from '../components/ui/index'

export function AnalyticsView({ items, transactions, ledger, navigate }) {
  const [days, setDays] = useState(30)
  const [scope, setScope] = useState(ledger)
  const DAY = 86400000
  const cutoff = Date.now() - days * DAY
  const now = Date.now()

  const tx = useMemo(() => {
    return transactions.filter(t =>
      t.type === "out" && t.time >= cutoff && (scope === "all" || t.ledger === scope)
    )
  }, [transactions, cutoff, scope])

  const totalTins = tx.reduce((s, t) => s + Math.abs(t.qty), 0)
  const totalRounds = tx.reduce((s, t) => {
    const it = items.find(i => i.sku === t.sku)
    return s + Math.abs(t.qty) * (it ? it.qtyPerUnit : 0)
  }, 0)
  const totalRevenue = tx.reduce((s, t) => {
    if (t.ledger !== "nimrod") return s
    const it = items.find(i => i.sku === t.sku)
    return s + Math.abs(t.qty) * (it ? it.retail : 0)
  }, 0)
  const totalCost = tx.reduce((s, t) => {
    if (t.ledger !== "nimrod") return s
    const it = items.find(i => i.sku === t.sku)
    return s + Math.abs(t.qty) * (it ? it.cost : 0)
  }, 0)
  const margin = totalRevenue - totalCost
  const avgDaily = (totalTins / days).toFixed(1)
  const activeSkus = new Set(tx.map(t => t.sku)).size

  const dailyBuckets = useMemo(() => {
    const buckets = new Array(days).fill(null).map(() => ({ nimrod: 0, team: 0, total: 0 }))
    tx.forEach(t => {
      const d = Math.floor((now - t.time) / DAY)
      if (d < 0 || d >= days) return
      const idx = days - 1 - d
      const q = Math.abs(t.qty)
      buckets[idx].total += q
      if (t.ledger === "nimrod") buckets[idx].nimrod += q
      else if (t.ledger === "team") buckets[idx].team += q
    })
    return buckets
  }, [tx, days])
  const maxDaily = Math.max(1, ...dailyBuckets.map(b => b.total))

  const dowBuckets = useMemo(() => {
    const dow = new Array(7).fill(0)
    tx.forEach(t => { dow[new Date(t.time).getDay()] += Math.abs(t.qty) })
    return dow
  }, [tx])
  const maxDow = Math.max(1, ...dowBuckets)
  const dowLabels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]

  const hourBuckets = useMemo(() => {
    const h = new Array(24).fill(0)
    tx.forEach(t => { h[new Date(t.time).getHours()] += Math.abs(t.qty) })
    return h
  }, [tx])
  const maxHour = Math.max(1, ...hourBuckets)
  const peakHour = hourBuckets.indexOf(maxHour)

  const moverMap = useMemo(() => {
    const m = {}
    tx.forEach(t => {
      const it = items.find(i => i.sku === t.sku)
      if (!it) return
      if (!m[t.sku]) m[t.sku] = { item: it, tins: 0, rounds: 0, revenue: 0, lastSale: 0, salesByLedger: { nimrod: 0, team: 0 } }
      const q = Math.abs(t.qty)
      m[t.sku].tins += q
      m[t.sku].rounds += q * it.qtyPerUnit
      if (t.ledger === "nimrod") { m[t.sku].revenue += q * it.retail; m[t.sku].salesByLedger.nimrod += q }
      else if (t.ledger === "team") m[t.sku].salesByLedger.team += q
      if (t.time > m[t.sku].lastSale) m[t.sku].lastSale = t.time
    })
    return Object.values(m).sort((a, b) => b.tins - a.tins)
  }, [tx, items])

  const velocity = useMemo(() => {
    return items.map(i => {
      const myTx = tx.filter(t => t.sku === i.sku)
      const out = myTx.reduce((s, t) => s + Math.abs(t.qty), 0)
      const rate = out / days
      const onHand = scope === "all" ? i.nimrodQty + i.teamQty : getQty(i, scope)
      const dos = rate > 0 ? onHand / rate : null
      return { item: i, rate, onHand, dos }
    }).filter(v => v.rate > 0).sort((a, b) => (a.dos ?? Infinity) - (b.dos ?? Infinity))
  }, [items, tx, days, scope])

  const byType = useMemo(() => {
    const m = { "Air Pellets": 0, "Gunpowder Rounds": 0 }
    tx.forEach(t => {
      const it = items.find(i => i.sku === t.sku)
      if (!it) return
      m[it.type] = (m[it.type] || 0) + Math.abs(t.qty)
    })
    return m
  }, [tx, items])
  const byCaliber = useMemo(() => {
    const m = {}
    tx.forEach(t => {
      const it = items.find(i => i.sku === t.sku)
      if (!it) return
      m[it.caliber] = (m[it.caliber] || 0) + Math.abs(t.qty)
    })
    return Object.entries(m).sort((a, b) => b[1] - a[1])
  }, [tx, items])

  return (
    <div className="page" style={{ maxWidth: "none" }}>
      <div className="page-head">
        <div>
          <div className="row" style={{ marginBottom: 6 }}>
            <button className="btn ghost sm" onClick={() => navigate("dashboard")}>← Overview</button>
            <LedgerPill ledger={scope}/>
          </div>
          <h1 className="page-title">Sales &amp; outtake analytics</h1>
          <div className="page-sub">When items move and how much · last {days} days</div>
        </div>
        <div className="row">
          <div className="ledger-switch">
            {[7, 14, 30, 60, 90].map(d => (
              <button key={d} className={days === d ? "active" : ""} onClick={() => setDays(d)}>{d}d</button>
            ))}
          </div>
          <div className="ledger-switch">
            {[{ k: "all", l: "All" }, { k: "nimrod", l: "Nimrod" }, { k: "team", l: "Team" }].map(({ k, l }) => (
              <button key={k} className={scope === k ? "active" : ""} onClick={() => setScope(k)}>
                <span className="ldot" style={{ background: LEDGER_LABELS[k].accent }}/>{l}
              </button>
            ))}
          </div>
          <button className="btn" onClick={() => navigate("export")}>{icons.download} Export</button>
        </div>
      </div>

      <div className="kpi-grid" style={{ marginBottom: 16 }}>
        <div className="kpi">
          <div className="kpi-label">Tins out</div>
          <div className="kpi-value">{totalTins.toLocaleString()}</div>
          <div className="kpi-delta">{totalRounds.toLocaleString()} rounds · pellets</div>
        </div>
        <div className="kpi">
          <div className="kpi-label">Daily avg</div>
          <div className="kpi-value">{avgDaily}</div>
          <div className="kpi-delta">tins/day across {activeSkus} SKUs</div>
        </div>
        <div className="kpi">
          <div className="kpi-label">Revenue · Nimrod</div>
          <div className="kpi-value" style={{ color: "var(--accent-text)" }}>${Math.round(totalRevenue).toLocaleString()}</div>
          <div className="kpi-delta">margin ${Math.round(margin).toLocaleString()}{totalRevenue ? " · " + Math.round(margin / totalRevenue * 100) + "%" : ""}</div>
        </div>
        <div className="kpi">
          <div className="kpi-label">Peak hour →</div>
          <div className="kpi-value">{String(peakHour).padStart(2, "0")}<span style={{ color: "var(--text-3)", fontSize: 18, fontWeight: 400 }}>:00</span></div>
          <div className="kpi-delta">{maxHour} tins · busiest time</div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-head">
          <div>
            <div className="card-title">Outtake over time</div>
            <div className="card-sub">Tins leaving stock per day{scope === "all" ? " · Nimrod (green) + Team (blue) stacked" : ""}</div>
          </div>
          <div className="row" style={{ gap: 6 }}>
            <span className="dim" style={{ fontSize: 11, marginRight: 4 }}>Filter:</span>
            <button className={"ledger-chip " + (scope === "nimrod" ? "active" : "")} onClick={() => setScope(scope === "nimrod" ? "all" : "nimrod")}>
              <span className="ldot" style={{ width: 8, height: 8, borderRadius: 4, background: LEDGER_LABELS.nimrod.accent }}/>Nimrod
            </button>
            <button className={"ledger-chip " + (scope === "team" ? "active" : "")} onClick={() => setScope(scope === "team" ? "all" : "team")}>
              <span className="ldot" style={{ width: 8, height: 8, borderRadius: 4, background: LEDGER_LABELS.team.accent }}/>Team
            </button>
          </div>
        </div>
        <div className="card-body">
          <div style={{ display: "flex", alignItems: "flex-end", gap: 3, height: 160, position: "relative" }}>
            {dailyBuckets.map((b, i) => {
              const totalH = Math.max(2, (b.total / maxDaily) * 160)
              const nimH  = b.total ? totalH * (b.nimrod / b.total) : 0
              const teamH = b.total ? totalH * (b.team / b.total)   : 0
              const date = new Date(now - (days - 1 - i) * DAY)
              return (
                <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "flex-end", height: "100%" }} title={`${date.toLocaleDateString()} — ${b.total} tins`}>
                  {scope === "all" ? (
                    <>
                      <div style={{ height: teamH, background: LEDGER_LABELS.team.accent, opacity: 0.85 }}/>
                      <div style={{ height: nimH,  background: LEDGER_LABELS.nimrod.accent }}/>
                    </>
                  ) : (
                    <div style={{ height: totalH, background: LEDGER_LABELS[scope].accent, borderRadius: "2px 2px 0 0" }}/>
                  )}
                </div>
              )
            })}
            <div style={{ position: "absolute", left: 0, top: 0, color: "var(--text-3)", fontSize: 10, fontFamily: "var(--font-mono)" }}>{maxDaily}</div>
            <div style={{ position: "absolute", left: 0, bottom: 0, color: "var(--text-3)", fontSize: 10, fontFamily: "var(--font-mono)" }}>0</div>
          </div>
          <div style={{ display: "flex", marginTop: 6, color: "var(--text-3)", fontSize: 10, fontFamily: "var(--font-mono)" }}>
            {dailyBuckets.map((_, i) => {
              const step = Math.max(1, Math.floor(days / 8))
              const date = new Date(now - (days - 1 - i) * DAY)
              const show = i % step === 0 || i === dailyBuckets.length - 1
              return <div key={i} style={{ flex: 1, textAlign: "center" }}>{show ? `${date.getMonth() + 1}/${date.getDate()}` : ""}</div>
            })}
          </div>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1.4fr", gap: 16, marginBottom: 16 }}>
        <div className="card">
          <div className="card-head"><div><div className="card-title">Day of week</div><div className="card-sub">When sales happen</div></div></div>
          <div className="card-body">
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr 1fr 1fr 1fr", gap: 6, alignItems: "flex-end", height: 120 }}>
              {dowBuckets.map((v, i) => {
                const h = Math.max(2, (v / maxDow) * 100)
                const isWeekend = i === 0 || i === 6
                return (
                  <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6, height: "100%", justifyContent: "flex-end" }}>
                    <span style={{ fontSize: 10, color: "var(--text-3)", fontFamily: "var(--font-mono)" }}>{v}</span>
                    <div style={{ width: "100%", height: h + "%", background: isWeekend ? "var(--info)" : "var(--accent)", borderRadius: "3px 3px 0 0" }}/>
                  </div>
                )
              })}
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr 1fr 1fr 1fr", gap: 6, marginTop: 6 }}>
              {dowLabels.map((l, i) => (
                <div key={l} style={{ textAlign: "center", fontSize: 10, color: i === 0 || i === 6 ? "var(--info)" : "var(--text-3)", textTransform: "uppercase", letterSpacing: "0.05em" }}>{l}</div>
              ))}
            </div>
          </div>
        </div>

        <div className="card" id="hour-of-day">
          <div className="card-head"><div><div className="card-title">Hour of day</div><div className="card-sub">Distribution across the day · peak {String(peakHour).padStart(2,"0")}:00</div></div></div>
          <div className="card-body">
            <div style={{ display: "grid", gridTemplateColumns: "repeat(24, 1fr)", gap: 2, alignItems: "flex-end", height: 90 }}>
              {hourBuckets.map((v, i) => {
                const h = Math.max(2, (v / maxHour) * 90)
                return (
                  <div key={i} title={`${String(i).padStart(2,"0")}:00 — ${v} tins`} style={{
                    height: h, background: i === peakHour ? "var(--accent)" : v ? "var(--accent-soft)" : "var(--surface-hi)",
                    border: "1px solid " + (i === peakHour ? "var(--accent)" : "transparent"), borderRadius: 2,
                  }}/>
                )
              })}
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(24, 1fr)", gap: 2, marginTop: 6, fontSize: 9, color: "var(--text-3)", fontFamily: "var(--font-mono)" }}>
              {hourBuckets.map((_, i) => (
                <div key={i} style={{ textAlign: "center" }}>{i % 3 === 0 ? String(i).padStart(2, "0") : ""}</div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: 16 }}>
        <div className="card">
          <div className="card-head"><div><div className="card-title">Top movers</div><div className="card-sub">Best-selling items in window</div></div></div>
          <div className="card-body flush">
            <table className="table">
              <thead>
                <tr>
                  <th>#</th><th>Item</th><th className="num">Tins</th><th className="num">Rounds</th>
                  {scope !== "team" && <th className="num">Revenue</th>}
                  <th className="num">Last sold</th>
                </tr>
              </thead>
              <tbody>
                {moverMap.slice(0, 12).map((m, i) => (
                  <tr key={m.item.sku} className="clickable" onClick={() => navigate("detail", { sku: m.item.sku })}>
                    <td className="dim mono" style={{ fontSize: 11 }}>{i + 1}</td>
                    <td>
                      <div>{m.item.name}</div>
                      <div className="dim" style={{ fontSize: 11, marginTop: 1 }}>{m.item.caliber} · {m.item.weight}</div>
                    </td>
                    <td className="num" style={{ fontWeight: 600 }}>{m.tins}</td>
                    <td className="num dim">{m.rounds.toLocaleString()}</td>
                    {scope !== "team" && <td className="num mono" style={{ color: m.revenue > 0 ? "var(--accent-text)" : "var(--text-3)" }}>${Math.round(m.revenue).toLocaleString()}</td>}
                    <td className="num dim" style={{ fontSize: 11 }}>{fmtRelative(m.lastSale)}</td>
                  </tr>
                ))}
                {moverMap.length === 0 && <tr><td colSpan={scope !== "team" ? 6 : 5}><div className="empty">No outtake in this window.</div></td></tr>}
              </tbody>
            </table>
          </div>
        </div>

        <div className="col" style={{ gap: 16 }}>
          <div className="card">
            <div className="card-head"><div><div className="card-title">Days of supply</div><div className="card-sub">At current rate · low first</div></div></div>
            <div className="card-body flush" style={{ maxHeight: 280, overflow: "auto" }}>
              {velocity.length === 0 ? (
                <div className="empty">No movement yet.</div>
              ) : (
                <table className="table">
                  <thead><tr><th>Item</th><th className="num">Rate</th><th className="num">DOS</th></tr></thead>
                  <tbody>
                    {velocity.slice(0, 10).map(v => {
                      const dos = v.dos
                      const color = dos === null ? "var(--text-3)" : dos < 7 ? "var(--danger)" : dos < 21 ? "var(--warning)" : "var(--accent-text)"
                      return (
                        <tr key={v.item.sku} className="clickable" onClick={() => navigate("detail", { sku: v.item.sku })}>
                          <td>
                            <div style={{ fontSize: 12 }}>{v.item.name}</div>
                            <div className="dim mono" style={{ fontSize: 10 }}>{v.item.caliber}</div>
                          </td>
                          <td className="num dim" style={{ fontSize: 11 }}>{v.rate.toFixed(2)}/d</td>
                          <td className="num" style={{ color, fontWeight: 600 }}>{dos === null ? "—" : dos > 365 ? "365+" : Math.round(dos) + "d"}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>

          <div className="card">
            <div className="card-head"><div><div className="card-title">Mix</div><div className="card-sub">By caliber &amp; type</div></div></div>
            <div className="card-body col" style={{ gap: 10 }}>
              <div>
                <div className="kpi-label" style={{ marginBottom: 6 }}>Type</div>
                <div style={{ display: "flex", height: 18, borderRadius: 4, overflow: "hidden", background: "var(--surface-hi)" }}>
                  {(byType["Air Pellets"] || 0) > 0 && <div title={`Air Pellets: ${byType["Air Pellets"]}`} style={{ width: ((byType["Air Pellets"] || 0) / (totalTins || 1) * 100) + "%", background: "var(--info)" }}/>}
                  {(byType["Gunpowder Rounds"] || 0) > 0 && <div title={`Gunpowder: ${byType["Gunpowder Rounds"]}`} style={{ width: ((byType["Gunpowder Rounds"] || 0) / (totalTins || 1) * 100) + "%", background: "var(--accent)" }}/>}
                </div>
                <div className="row" style={{ marginTop: 6, fontSize: 11, color: "var(--text-2)", gap: 12 }}>
                  <span className="row" style={{ gap: 4 }}><span className="ldot" style={{ width: 6, height: 6, borderRadius: 3, background: "var(--info)" }}/>Pellets <strong style={{ color: "var(--text)" }}>{byType["Air Pellets"] || 0}</strong></span>
                  <span className="row" style={{ gap: 4 }}><span className="ldot" style={{ width: 6, height: 6, borderRadius: 3, background: "var(--accent)" }}/>Rimfire <strong style={{ color: "var(--text)" }}>{byType["Gunpowder Rounds"] || 0}</strong></span>
                </div>
              </div>
              <div style={{ height: 1, background: "var(--border)" }}/>
              <div>
                <div className="kpi-label" style={{ marginBottom: 6 }}>Caliber</div>
                <div className="col" style={{ gap: 6 }}>
                  {byCaliber.map(([cal, v]) => (
                    <div key={cal} style={{ display: "grid", gridTemplateColumns: "60px 1fr 32px", alignItems: "center", gap: 8 }}>
                      <span className="mono" style={{ fontSize: 11 }}>{cal}</span>
                      <div style={{ height: 6, background: "var(--surface-hi)", borderRadius: 3, overflow: "hidden" }}>
                        <div style={{ height: "100%", width: (v / (byCaliber[0]?.[1] || 1) * 100) + "%", background: "var(--accent)" }}/>
                      </div>
                      <span className="mono" style={{ fontSize: 11, textAlign: "right" }}>{v}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
