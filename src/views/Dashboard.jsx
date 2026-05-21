import { useMemo } from 'react'
import { LEDGER_LABELS, getQty, getPar, stockLevel, startOfDay, fmtDate, fmtRelative, athleteById } from '../data/index'
import { icons, LedgerPill, StockBadge, Avatar } from '../components/ui/index'

export function Dashboard({ items, transactions, ledger, navigate, athletes }) {
  const inLedger = ledger === "all" ? null : ledger
  const txs = inLedger ? transactions.filter(t => t.ledger === inLedger) : transactions
  const info = LEDGER_LABELS[ledger]

  const tinsN = items.reduce((s, i) => s + i.nimrodQty, 0)
  const tinsT = items.reduce((s, i) => s + i.teamQty, 0)
  const tinsTotal = tinsN + tinsT
  const tinsHere = ledger === "nimrod" ? tinsN : ledger === "team" ? tinsT : tinsTotal
  const roundsHere = items.reduce((s, i) => s + getQty(i, ledger) * i.qtyPerUnit, 0)

  const lowStock = items.filter(i => {
    if (ledger === "all") {
      return stockLevel(i, "nimrod") === "low" || stockLevel(i, "nimrod") === "out"
          || stockLevel(i, "team") === "low" || stockLevel(i, "team") === "out"
    }
    const l = stockLevel(i, ledger)
    return l === "low" || l === "out"
  })

  const todayStart = startOfDay(Date.now())
  const todayTx = txs.filter(t => t.time >= todayStart)
  const todayOut = todayTx.filter(t => t.type === "out").reduce((s, t) => s + Math.abs(t.qty), 0)
  const todayIn  = todayTx.filter(t => t.type === "in").reduce((s, t) => s + t.qty, 0)

  const DAY = 86400000
  const spark = useMemo(() => {
    const arr = new Array(14).fill(0)
    txs.forEach(t => {
      const days = Math.floor((Date.now() - t.time) / DAY)
      if (days >= 0 && days < 14 && t.type === "out") arr[13 - days] += Math.abs(t.qty)
    })
    return arr
  }, [txs])

  const breakdown = [
    { key: "nimrod", label: "Nimrod (retail)",      units: tinsN },
    { key: "team",   label: "Team (athlete pool)",  units: tinsT },
  ]
  const maxB = Math.max(1, ...breakdown.map(b => b.units))

  const showAthletes = ledger !== "nimrod"
  const athStats = useMemo(() => {
    const cutoff = Date.now() - 30 * DAY
    const m = {}
    transactions.forEach(t => {
      if (t.ledger !== "team" || t.type !== "out" || t.time < cutoff || !t.athlete) return
      m[t.athlete] = (m[t.athlete] || 0) + Math.abs(t.qty)
    })
    return Object.entries(m).map(([id, n]) => ({ ath: athleteById(id, athletes), n })).filter(x => x.ath).sort((a, b) => b.n - a.n)
  }, [transactions, athletes])

  const recent = txs.slice(0, 8)

  return (
    <div className="page" style={{ maxWidth: "none" }}>
      <div className="page-head">
        <div>
          <div className="row" style={{ marginBottom: 6 }}>
            <LedgerPill ledger={ledger}/>
            <span className="dim">·</span>
            <span className="dim">{info.sub}</span>
          </div>
          <h1 className="page-title">Overview</h1>
          <div className="page-sub">{items.length} SKUs · {fmtDate(Date.now())}</div>
        </div>
        <div className="row">
          <button className="btn" onClick={() => navigate("activity")}>{icons.activity} Activity</button>
          {ledger !== "team" && <button className="btn" onClick={() => navigate("add")}>{icons.in} Intake</button>}
          {ledger !== "nimrod" && <button className="btn primary" onClick={() => navigate("outtake")}>{icons.out} Distribute</button>}
        </div>
      </div>

      <div className="kpi-grid" style={{ marginBottom: 16 }}>
        <div className="kpi clickable" onClick={() => navigate("inventory")}>
          <div className="kpi-go">{icons.arrow}</div>
          <div className="kpi-label">Tins / boxes on hand</div>
          <div className="kpi-value">{tinsHere.toLocaleString()}</div>
          <div className="kpi-delta">{roundsHere.toLocaleString()} rounds · pellets</div>
        </div>
        <div className="kpi clickable" onClick={() => navigate("inventory")}>
          <div className="kpi-go">{icons.arrow}</div>
          <div className="kpi-label">Active SKUs</div>
          <div className="kpi-value">{items.filter(i => getQty(i, ledger) > 0).length}<span style={{ color: "var(--text-3)", fontSize: 18, fontWeight: 400 }}> / {items.length}</span></div>
          <div className="kpi-delta">{items.filter(i => i.type === "Air Pellets").length} pellet · {items.filter(i => i.type === "Gunpowder Rounds").length} rimfire</div>
        </div>
        <div className="kpi clickable" onClick={() => navigate("inventory", { filter: "Below par" })}>
          <div className="kpi-go">{icons.arrow}</div>
          <div className="kpi-label">Below par</div>
          <div className="kpi-value" style={{ color: lowStock.length ? "var(--warning)" : "var(--text)" }}>{lowStock.length}</div>
          <div className="kpi-delta neg">{lowStock.filter(i => getQty(i, ledger) === 0).length} stocked out</div>
        </div>
        <div className="kpi clickable" onClick={() => navigate("activity", { range: "today" })}>
          <div className="kpi-go">{icons.arrow}</div>
          <div className="kpi-label">Today</div>
          <div className="kpi-value">{todayTx.length}</div>
          <div className="kpi-delta">+{todayIn} in · −{todayOut} out</div>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: 16, marginBottom: 16 }}>
        <div className="card clickable-card" onClick={() => navigate("analytics")} style={{ cursor: "pointer" }}>
          <div className="card-head">
            <div>
              <div className="card-title">{ledger === "team" ? "Distribution" : ledger === "nimrod" ? "Sales" : "Outtake"} · last 14 days</div>
              <div className="card-sub">{ledger === "team" ? "Tins distributed to athletes" : ledger === "nimrod" ? "Retail tins sold" : "Across both ledgers"} · view analytics →</div>
            </div>
          </div>
          <div className="card-body" style={{ display: "flex", alignItems: "flex-end", gap: 16 }}>
            <div style={{ flex: 1, display: "flex", alignItems: "flex-end", gap: 4, height: 96 }}>
              {spark.map((v, i) => {
                const max = Math.max(1, ...spark)
                return <div key={i} style={{
                  flex: 1,
                  height: Math.max(4, (v / max) * 96),
                  background: i === spark.length - 1 ? info.accent : "var(--accent-soft)",
                  border: "1px solid " + (i === spark.length - 1 ? info.accent : "transparent"),
                  borderRadius: 2,
                }} title={v + " tins"}/>
              })}
            </div>
            <div style={{ width: 120 }}>
              <div className="kpi-label">14d total</div>
              <div style={{ fontSize: 24, fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>
                {spark.reduce((a, b) => a + b, 0)}
              </div>
              <div className="dim" style={{ fontSize: 11, marginTop: 2 }}>
                avg {Math.round(spark.reduce((a,b)=>a+b,0)/14)} tins / day
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-head">
            <div>
              <div className="card-title">Stock by ledger</div>
              <div className="card-sub">Tins / boxes on hand</div>
            </div>
          </div>
          <div className="card-body col" style={{ gap: 12 }}>
            {breakdown.map(b => {
              const linfo = LEDGER_LABELS[b.key]
              return (
                <div key={b.key} style={{ display: "grid", gridTemplateColumns: "150px 1fr 56px", alignItems: "center", gap: 10 }}>
                  <span className="row" style={{ gap: 6 }}>
                    <span className="ldot" style={{ width: 8, height: 8, borderRadius: 4, background: linfo.accent }}/>
                    <span style={{ fontSize: 12 }}>{b.label}</span>
                  </span>
                  <div style={{ height: 10, background: "var(--surface-hi)", borderRadius: 5, overflow: "hidden" }}>
                    <div style={{ height: "100%", width: ((b.units / maxB) * 100) + "%", background: linfo.accent }}/>
                  </div>
                  <span className="mono" style={{ fontSize: 12, textAlign: "right" }}>{b.units}</span>
                </div>
              )
            })}
            <div style={{ height: 1, background: "var(--border)", margin: "4px 0" }}/>
            <div style={{ display: "grid", gridTemplateColumns: "150px 1fr 56px", alignItems: "center", gap: 10 }}>
              <span style={{ fontSize: 12, fontWeight: 500 }}>Combined total</span>
              <span/>
              <span className="mono" style={{ fontSize: 14, fontWeight: 600, textAlign: "right" }}>{tinsTotal}</span>
            </div>
          </div>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: showAthletes ? "1.4fr 1fr" : "1fr 1fr", gap: 16 }}>
        <div className="card">
          <div className="card-head">
            <div>
              <div className="card-title">Needs reorder</div>
              <div className="card-sub">{lowStock.length} below par {ledger !== "all" && "in " + info.label}</div>
            </div>
            <button className="btn sm" onClick={() => navigate("inventory")}>View all</button>
          </div>
          <div className="card-body flush">
            {lowStock.length === 0 ? (
              <div className="empty"><div className="empty-title">All above par</div>Nothing to reorder.</div>
            ) : (
              <table className="table">
                <thead>
                  <tr>
                    <th>Item</th>
                    {ledger === "all" ? <><th className="num">Nimrod</th><th className="num">Team</th></> : <><th className="num">On hand</th><th className="num">Par</th></>}
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {lowStock.slice(0, 8).map(i => (
                    <tr key={i.sku} className="clickable" onClick={() => navigate("detail", { sku: i.sku })}>
                      <td>
                        <div>{i.name}</div>
                        <div className="dim" style={{ fontSize: 11, marginTop: 1 }}>{i.caliber} · {i.weight} · {i.sku}</div>
                      </td>
                      {ledger === "all" ? (
                        <>
                          <td className="num" style={{ color: i.nimrodQty === 0 ? "var(--danger)" : i.nimrodQty < i.nimrodPar * 0.3 ? "var(--warning)" : "var(--text)" }}>{i.nimrodQty}</td>
                          <td className="num" style={{ color: i.teamQty === 0 ? "var(--danger)" : i.teamQty < i.teamPar * 0.3 ? "var(--warning)" : "var(--text)" }}>{i.teamQty}</td>
                        </>
                      ) : (
                        <>
                          <td className="num" style={{ color: getQty(i, ledger) === 0 ? "var(--danger)" : "var(--warning)", fontWeight: 600 }}>{getQty(i, ledger)}</td>
                          <td className="num dim">{getPar(i, ledger)}</td>
                        </>
                      )}
                      <td><StockBadge item={i} ledger={ledger === "all" ? "nimrod" : ledger}/></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {showAthletes && athStats.length > 0 ? (
          <div className="card">
            <div className="card-head">
              <div>
                <div className="card-title">Top consumers · 30 days</div>
                <div className="card-sub">Tins distributed to athletes</div>
              </div>
              <button className="btn sm" onClick={() => navigate("athletes")}>View team</button>
            </div>
            <div className="card-body flush">
              {athStats.slice(0, 8).map(s => (
                <div key={s.ath.id} style={{ display: "grid", gridTemplateColumns: "auto 1fr auto auto", gap: 10, alignItems: "center", padding: "8px 16px", borderBottom: "1px solid var(--border)" }}>
                  <Avatar user={s.ath} size={20}/>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 13 }}>{s.ath.short}</div>
                    <div className="dim" style={{ fontSize: 10, textTransform: "uppercase", letterSpacing: "0.08em" }}>{s.ath.squad}</div>
                  </div>
                  <div style={{ width: 80, height: 6, background: "var(--surface-hi)", borderRadius: 3, overflow: "hidden" }}>
                    <div style={{ height: "100%", width: (s.n / athStats[0].n * 100) + "%", background: "var(--accent)" }}/>
                  </div>
                  <span className="mono" style={{ fontSize: 12, minWidth: 28, textAlign: "right" }}>{s.n}</span>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="card">
            <div className="card-head">
              <div>
                <div className="card-title">Recent activity</div>
                <div className="card-sub">Last 8 transactions</div>
              </div>
              <button className="btn sm" onClick={() => navigate("activity")}>Full log</button>
            </div>
            <div className="card-body flush">
              {recent.map(t => {
                const ath = t.athlete && athleteById(t.athlete, athletes)
                return (
                  <div key={t.id} className="log-row" style={{ gridTemplateColumns: "auto 1fr auto" }}>
                    <span className={"log-qty " + (t.type === "out" ? "neg" : t.type === "in" ? "pos" : "")} style={{ minWidth: 44 }}>
                      {t.type === "audit" ? "audit" : (t.qty > 0 ? "+" : "") + t.qty}
                    </span>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{t.name}</div>
                      <div className="dim" style={{ fontSize: 11 }}>{fmtRelative(t.time)} · {ledger === "all" ? <LedgerPill ledger={t.ledger}/> : null} {ath ? "→ " + ath.short : ""}</div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
