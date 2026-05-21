import { useState, useMemo, useEffect } from 'react'
import { startOfDay, fmtTime, fmtDateTime, userById, athleteById } from '../data/index'
import { icons, LedgerPill, Avatar } from '../components/ui/index'

export function ActivityLog({ transactions, items, ledger, navigate, params, users, athletes }) {
  const [typeF, setTypeF] = useState("All")
  const [userF, setUserF] = useState("All")
  const [athF, setAthF] = useState("All")
  const [q, setQ] = useState("")
  const [rangeMode, setRangeMode] = useState(params?.range || "all")

  const filtered = transactions.filter(t => {
    if (ledger !== "all" && t.ledger !== ledger) return false
    if (rangeMode === "today" && t.time < startOfDay(Date.now())) return false
    if (typeF !== "All" && t.type !== typeF) return false
    if (userF !== "All" && t.user !== userF) return false
    if (athF !== "All" && t.athlete !== athF) return false
    if (q) {
      const s = q.toLowerCase()
      if (!t.name.toLowerCase().includes(s) && !t.sku.toLowerCase().includes(s)) return false
    }
    return true
  })

  const groups = useMemo(() => {
    const m = new Map()
    filtered.forEach(t => {
      const d = new Date(t.time); d.setHours(0,0,0,0)
      const k = d.getTime()
      if (!m.has(k)) m.set(k, [])
      m.get(k).push(t)
    })
    return [...m.entries()].sort((a, b) => b[0] - a[0])
  }, [filtered])

  return (
    <div className="page" style={{ maxWidth: "none" }}>
      <div className="page-head">
        <div>
          <div className="row" style={{ marginBottom: 6 }}><LedgerPill ledger={ledger}/></div>
          <h1 className="page-title">Activity log</h1>
          <div className="page-sub">{filtered.length} transactions · who did what{rangeMode === "today" ? " · today only" : ""}</div>
        </div>
        <div className="row">
          <div className="ledger-switch">
            <button className={rangeMode === "all" ? "active" : ""} onClick={() => setRangeMode("all")}>All time</button>
            <button className={rangeMode === "today" ? "active" : ""} onClick={() => setRangeMode("today")}>Today</button>
          </div>
          <button className="btn" onClick={() => navigate("export")}>{icons.download} Export</button>
        </div>
      </div>

      <div className="card">
        <div className="card-head" style={{ gap: 8, flexWrap: "wrap" }}>
          <div className="row" style={{ flex: 1, gap: 8, flexWrap: "wrap" }}>
            <div style={{ position: "relative", width: 240 }}>
              <div style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "var(--text-3)" }}>{icons.search}</div>
              <input className="input" style={{ paddingLeft: 30 }} placeholder="Search item or SKU" value={q} onChange={e => setQ(e.target.value)}/>
            </div>
            <select className="select" style={{ width: 130 }} value={typeF} onChange={e => setTypeF(e.target.value)}>
              <option>All</option><option value="in">Intake</option><option value="out">Outtake</option><option value="audit">Audit</option>
            </select>
            <select className="select" style={{ width: 160 }} value={userF} onChange={e => setUserF(e.target.value)}>
              <option value="All">All users</option>
              {(users || []).map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
            </select>
            {ledger !== "nimrod" && (
              <select className="select" style={{ width: 180 }} value={athF} onChange={e => setAthF(e.target.value)}>
                <option value="All">All athletes</option>
                <optgroup label="Rifle">{(athletes || []).filter(a => a.squad === "rifle").map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</optgroup>
                <optgroup label="Pistol">{(athletes || []).filter(a => a.squad === "pistol").map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</optgroup>
              </select>
            )}
          </div>
        </div>
        <div className="card-body flush">
          {groups.length === 0 && <div className="empty">No matching transactions.</div>}
          {groups.map(([dayTs, rows]) => (
            <div key={dayTs}>
              <div style={{ padding: "8px 16px", background: "var(--bg-elev)", borderBottom: "1px solid var(--border)", fontSize: 11, textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--text-3)", fontWeight: 500, display: "flex", justifyContent: "space-between" }}>
                <span>{new Date(dayTs).toLocaleDateString([], { weekday: "long", month: "short", day: "numeric" })}</span>
                <span>{rows.length} event{rows.length === 1 ? "" : "s"}</span>
              </div>
              {rows.map(t => {
                const u = userById(t.user, users)
                const ath = t.athlete && athleteById(t.athlete, athletes)
                return (
                  <div key={t.id} className="log-row" onClick={() => navigate("detail", { sku: t.sku })} style={{ cursor: "pointer", gridTemplateColumns: "110px 80px 80px 1fr 80px 130px" }}>
                    <span className="log-time">{fmtTime(t.time)}</span>
                    <LedgerPill ledger={t.ledger}/>
                    <span className={"badge " + (t.type === "in" ? "ok" : t.type === "out" ? "err" : "info")}>{t.type}</span>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                        {t.name} {ath && <span className="dim">→ {ath.short}</span>}
                      </div>
                      <div className="dim" style={{ fontSize: 11 }}>{t.note} · <span className="mono">{t.sku}</span></div>
                    </div>
                    <span className={"log-qty " + (t.qty > 0 ? "pos" : t.qty < 0 ? "neg" : "")}>{t.qty === 0 ? "—" : (t.qty > 0 ? "+" : "") + t.qty}</span>
                    <span className="log-user"><Avatar user={u} size={18}/>{u.name.split(" ")[0]}</span>
                  </div>
                )
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
