import { useState, useMemo } from 'react'
import { fmtRelative, athleteById } from '../data/index'
import { Avatar } from '../components/ui/index'

const RIFLE_COLOR  = "#a855f7"
const PISTOL_COLOR = "#f59e0b"

export function AthletesView({ transactions, items, navigate, athletes }) {
  const [squad, setSquad] = useState("all")
  const [days, setDays] = useState(90)

  const DAY = 86400000
  const cutoff = Date.now() - days * DAY
  const teamTx = transactions.filter(t => t.ledger === "team" && t.type === "out" && t.time >= cutoff)

  const rows = (athletes || []).filter(a => squad === "all" || a.squad === squad).map(a => {
    const myTx = teamTx.filter(t => t.athlete === a.id)
    const total = myTx.reduce((s, t) => s + Math.abs(t.qty), 0)
    const byType = {}
    myTx.forEach(t => {
      const it = items.find(i => i.sku === t.sku)
      const cat = it ? it.type : "Other"
      byType[cat] = (byType[cat] || 0) + Math.abs(t.qty)
    })
    const last = myTx[0]
    return { ath: a, total, byType, last, count: myTx.length }
  })

  const maxTotal = Math.max(1, ...rows.map(r => r.total))
  const now = Date.now()

  const daily = useMemo(() => {
    const arr = new Array(days).fill(null).map(() => ({ rifle: 0, pistol: 0, total: 0 }))
    teamTx.forEach(t => {
      const d = Math.floor((now - t.time) / DAY)
      if (d < 0 || d >= days) return
      const ath = athleteById(t.athlete, athletes)
      if (!ath) return
      const q = Math.abs(t.qty)
      const idx = days - 1 - d
      arr[idx][ath.squad] += q
      arr[idx].total += q
    })
    return arr
  }, [teamTx, days])

  const maxDaily = Math.max(1, ...daily.map(d => d.total))
  const rifleTotal  = teamTx.filter(t => athleteById(t.athlete, athletes)?.squad === "rifle").reduce((s, t) => s + Math.abs(t.qty), 0)
  const pistolTotal = teamTx.filter(t => athleteById(t.athlete, athletes)?.squad === "pistol").reduce((s, t) => s + Math.abs(t.qty), 0)

  return (
    <div className="page" style={{ maxWidth: "none" }}>
      <div className="page-head">
        <div>
          <h1 className="page-title">Team</h1>
          <div className="page-sub">Rifle ({(athletes || []).filter(a => a.squad === "rifle").length}) · Pistol ({(athletes || []).filter(a => a.squad === "pistol").length}) · Consumption over last {days} days</div>
        </div>
        <div className="row">
          <div className="ledger-switch">
            <button className={squad === "all" ? "active" : ""} onClick={() => setSquad("all")}>All</button>
            <button className={squad === "rifle" ? "active" : ""} onClick={() => setSquad("rifle")}>Rifle</button>
            <button className={squad === "pistol" ? "active" : ""} onClick={() => setSquad("pistol")}>Pistol</button>
          </div>
          <select className="select" style={{ width: 130 }} value={days} onChange={e => setDays(+e.target.value)}>
            <option value={30}>Last 30 days</option>
            <option value={60}>Last 60 days</option>
            <option value={90}>Last 90 days</option>
            <option value={365}>Last year</option>
          </select>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-head">
          <div>
            <div className="card-title">Outtake over time</div>
            <div className="card-sub">Tins distributed per day · Rifle (purple) + Pistol (amber) stacked</div>
          </div>
          <div className="row" style={{ gap: 12, fontSize: 11, color: "var(--text-3)" }}>
            <span className="row" style={{ gap: 4 }}><span className="ldot" style={{ width: 8, height: 8, borderRadius: 4, background: RIFLE_COLOR }}/>Rifle <strong style={{ color: "var(--text)" }}>{rifleTotal}</strong></span>
            <span className="row" style={{ gap: 4 }}><span className="ldot" style={{ width: 8, height: 8, borderRadius: 4, background: PISTOL_COLOR }}/>Pistol <strong style={{ color: "var(--text)" }}>{pistolTotal}</strong></span>
          </div>
        </div>
        <div className="card-body">
          <div style={{ display: "flex", alignItems: "flex-end", gap: 3, height: 160, position: "relative" }}>
            {daily.map((b, i) => {
              const totalH = Math.max(2, (b.total / maxDaily) * 160)
              const rifleH  = b.total ? totalH * (b.rifle / b.total)  : 0
              const pistolH = b.total ? totalH * (b.pistol / b.total) : 0
              const date = new Date(now - (days - 1 - i) * DAY)
              return (
                <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "flex-end", height: "100%" }} title={`${date.toLocaleDateString()} — ${b.total} tins`}>
                  {(squad === "all" || squad === "pistol") && <div style={{ height: pistolH, background: PISTOL_COLOR, opacity: 0.9 }}/>}
                  {(squad === "all" || squad === "rifle")  && <div style={{ height: rifleH,  background: RIFLE_COLOR }}/>}
                </div>
              )
            })}
            <div style={{ position: "absolute", left: 0, top: 0, color: "var(--text-3)", fontSize: 10, fontFamily: "var(--font-mono)" }}>{maxDaily}</div>
            <div style={{ position: "absolute", left: 0, bottom: 0, color: "var(--text-3)", fontSize: 10, fontFamily: "var(--font-mono)" }}>0</div>
          </div>
          <div style={{ display: "flex", marginTop: 6, color: "var(--text-3)", fontSize: 10, fontFamily: "var(--font-mono)" }}>
            {daily.map((_, i) => {
              const step = Math.max(1, Math.floor(days / 8))
              const date = new Date(now - (days - 1 - i) * DAY)
              const show = i % step === 0 || i === daily.length - 1
              return (
                <div key={i} style={{ flex: 1, textAlign: "center" }}>
                  {show ? `${date.getMonth() + 1}/${date.getDate()}` : ""}
                </div>
              )
            })}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-body flush">
          <table className="table">
            <thead>
              <tr>
                <th>Athlete</th>
                <th>Squad</th>
                <th className="num">Tins</th>
                <th>Distribution</th>
                <th className="num">Pellets</th>
                <th className="num">Rimfire</th>
                <th className="num">Pulls</th>
                <th>Last activity</th>
              </tr>
            </thead>
            <tbody>
              {rows.sort((a, b) => b.total - a.total).map(r => (
                <tr key={r.ath.id}>
                  <td>
                    <div className="row" style={{ gap: 8 }}>
                      <Avatar user={r.ath} size={22}/>
                      <span>{r.ath.name}</span>
                    </div>
                  </td>
                  <td>
                    <span className={"badge " + (r.ath.squad === "rifle" ? "rifle" : "pistol")}>{r.ath.squad}</span>
                  </td>
                  <td className="num" style={{ fontWeight: 600 }}>{r.total}</td>
                  <td style={{ minWidth: 180 }}>
                    <div style={{ height: 8, background: "var(--surface-hi)", borderRadius: 4, overflow: "hidden" }}>
                      <div style={{ height: "100%", width: (r.total / maxTotal * 100) + "%", background: r.ath.squad === "rifle" ? RIFLE_COLOR : PISTOL_COLOR }}/>
                    </div>
                  </td>
                  <td className="num dim">{r.byType["Air Pellets"] || 0}</td>
                  <td className="num dim">{r.byType["Gunpowder Rounds"] || 0}</td>
                  <td className="num dim">{r.count}</td>
                  <td className="dim" style={{ fontSize: 12 }}>{r.last ? fmtRelative(r.last.time) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
