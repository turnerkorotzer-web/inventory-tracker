import { LEDGER_LABELS, getQty, getPar, stockLevel, fmtDateTime, athleteById, userById } from '../data/index'
import { icons, LedgerPill, Avatar, useToast } from '../components/ui/index'

function LedgerHero({ ledger, item }) {
  const info = LEDGER_LABELS[ledger]
  const qty = getQty(item, ledger)
  const par = getPar(item, ledger)
  const lvl = stockLevel(item, ledger)
  return (
    <div style={{ padding: 16 }}>
      <div className="row" style={{ marginBottom: 8 }}>
        <span className="ldot" style={{ width: 8, height: 8, borderRadius: 4, background: info.accent }}/>
        <span style={{ fontSize: 12, fontWeight: 500 }}>{info.label}</span>
        <span className="dim" style={{ fontSize: 11 }}>· {info.sub}</span>
      </div>
      <div style={{
        fontSize: 48, fontWeight: 600, letterSpacing: "-0.03em",
        color: lvl === "out" ? "var(--danger)" : lvl === "low" ? "var(--warning)" : "var(--text)",
        fontVariantNumeric: "tabular-nums", lineHeight: 1,
      }}>{qty}</div>
      <div className="dim" style={{ fontSize: 12, marginTop: 6 }}>
        tins · par {par} · {(qty * item.qtyPerUnit).toLocaleString()} rounds
      </div>
    </div>
  )
}

export function ItemDetail({ item, transactions, ledger, navigate, dispatch, users, athletes }) {
  if (!item) return <div className="page"><div className="empty">Item not found.</div></div>

  const itemTx = transactions.filter(t => t.sku === item.sku).slice(0, 50)
  const itemTxL = ledger === "all" ? itemTx : itemTx.filter(t => t.ledger === ledger)

  const byAthlete = {}
  itemTx.forEach(t => {
    if (t.ledger === "team" && t.type === "out" && t.athlete) {
      byAthlete[t.athlete] = (byAthlete[t.athlete] || 0) + Math.abs(t.qty)
    }
  })
  const athleteRows = Object.entries(byAthlete).map(([id, n]) => ({ ath: athleteById(id, athletes), n })).filter(x => x.ath).sort((a, b) => b.n - a.n)
  const rifleTotal = athleteRows.filter(r => r.ath.squad === "rifle").reduce((s, r) => s + r.n, 0)
  const pistolTotal = athleteRows.filter(r => r.ath.squad === "pistol").reduce((s, r) => s + r.n, 0)

  return (
    <div className="page" style={{ maxWidth: "none" }}>
      <div className="page-head">
        <div style={{ minWidth: 0 }}>
          <div className="row" style={{ marginBottom: 6, flexWrap: "wrap" }}>
            <button className="btn ghost sm" onClick={() => navigate("inventory")}>← Inventory</button>
            <span className="badge">{item.type}</span>
            <span className="badge">{item.gun}</span>
          </div>
          <h1 className="page-title">{item.name}</h1>
          <div className="page-sub mono" style={{ fontSize: 13 }}>{item.sku}</div>
        </div>
        <div className="row">
          {ledger !== "team" && <button className="btn" onClick={() => navigate("add", { sku: item.sku, ledger: "nimrod" })}>{icons.in} Intake</button>}
          {ledger !== "nimrod" && <button className="btn primary" onClick={() => navigate("outtake", { sku: item.sku, ledger: "team" })}>{icons.out} Distribute</button>}
        </div>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-body" style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 0 }}>
          <LedgerHero ledger="nimrod" item={item}/>
          <div style={{ width: 1, background: "var(--border)" }}/>
          <LedgerHero ledger="team" item={item}/>
        </div>
        <div style={{ borderTop: "1px solid var(--border)", padding: "10px 16px", display: "flex", justifyContent: "space-between", alignItems: "center", background: "var(--bg-elev)" }}>
          <div className="dim" style={{ fontSize: 12 }}>
            Combined: <strong style={{ color: "var(--text)" }}>{item.nimrodQty + item.teamQty}</strong> tins · {((item.nimrodQty + item.teamQty) * item.qtyPerUnit).toLocaleString()} rounds
          </div>
          <div className="dim" style={{ fontSize: 12 }}>
            Original Nimrod stock: <strong style={{ color: "var(--text)" }}>{item.nimrodOriginal}</strong> · Sold: <strong style={{ color: "var(--text)" }}>{item.nimrodOriginal - item.nimrodQty}</strong>
          </div>
        </div>
      </div>

      <div className="detail-grid">
        <div className="col" style={{ gap: 16 }}>
          {athleteRows.length > 0 && (
            <div className="card">
              <div className="card-head">
                <div>
                  <div className="card-title">Athlete consumption · this SKU</div>
                  <div className="card-sub">Rifle {rifleTotal} · Pistol {pistolTotal} · Total {rifleTotal + pistolTotal} tins</div>
                </div>
              </div>
              <div className="card-body flush">
                <div className="ath-grid" style={{ padding: 12 }}>
                  {athleteRows.map(r => (
                    <div key={r.ath.id} className="ath-chip" style={{ cursor: "default" }}>
                      <Avatar user={r.ath} size={26}/>
                      <div className="meta">
                        <div className="nm">{r.ath.short}</div>
                        <div className="sq">{r.ath.squad}</div>
                      </div>
                      <div style={{ fontSize: 18, fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>{r.n}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          <div className="card">
            <div className="card-head">
              <div className="card-title">Activity history</div>
              <div className="card-sub">{itemTxL.length} transactions{ledger !== "all" ? " (" + LEDGER_LABELS[ledger].label + " only)" : ""}</div>
            </div>
            <div className="card-body flush" style={{ maxHeight: 480, overflow: "auto" }}>
              {itemTxL.length === 0 && <div className="empty">No history yet.</div>}
              {itemTxL.map(t => {
                const u = userById(t.user, users)
                const ath = t.athlete && athleteById(t.athlete, athletes)
                return (
                  <div key={t.id} className="log-row" style={{ gridTemplateColumns: "110px 80px 80px 1fr 80px 110px" }}>
                    <span className="log-time">{fmtDateTime(t.time)}</span>
                    <LedgerPill ledger={t.ledger}/>
                    <span className={"badge " + (t.type === "in" ? "ok" : t.type === "out" ? "err" : "info")}>{t.type}</span>
                    <span className="dim" style={{ fontSize: 12 }}>{ath ? "→ " + ath.short : t.note}</span>
                    <span className={"log-qty " + (t.qty > 0 ? "pos" : t.qty < 0 ? "neg" : "")}>{t.qty === 0 ? "—" : (t.qty > 0 ? "+" : "") + t.qty}</span>
                    <span className="log-user"><Avatar user={u} size={16}/>{u.name.split(" ")[0]}</span>
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        <div className="col" style={{ gap: 16 }}>
          <div className="card">
            <div className="card-head"><div className="card-title">Product details</div></div>
            <div className="card-body">
              <dl className="kv">
                <dt>Brand</dt><dd>{item.brand}</dd>
                <dt>Variety</dt><dd>{item.variety}</dd>
                <dt>Caliber</dt><dd>{item.caliber}</dd>
                <dt>Weight</dt><dd>{item.weight}</dd>
                {item.diameter && <><dt>Diameter</dt><dd>{item.diameter}</dd></>}
                {item.speed && <><dt>Speed</dt><dd>{item.speed}</dd></>}
                <dt>Type</dt><dd>{item.type}</dd>
                <dt>Gun</dt><dd>{item.gun}</dd>
                <dt>Per tin</dt><dd>{item.qtyPerUnit} {item.type === "Air Pellets" ? "pellets" : "rounds"}</dd>
              </dl>
            </div>
          </div>
          <div className="card">
            <div className="card-head"><div className="card-title">Pricing</div></div>
            <div className="card-body">
              <dl className="kv">
                <dt>Cost</dt><dd className="mono">${item.cost.toFixed(2)}</dd>
                <dt>Wholesale</dt><dd className="mono">${item.wholesale.toFixed(2)}</dd>
                <dt>Retail</dt><dd className="mono">${item.retail.toFixed(2)}</dd>
                <dt>Margin</dt><dd className="mono" style={{ color: "var(--accent-text)" }}>+${(item.retail - item.cost).toFixed(2)} ({Math.round((item.retail - item.cost) / item.retail * 100)}%)</dd>
              </dl>
            </div>
          </div>
          <div className="card">
            <div className="card-head"><div className="card-title">Identifiers</div></div>
            <div className="card-body">
              <dl className="kv">
                <dt>SKU</dt><dd className="mono">{item.sku}</dd>
                <dt>UPC</dt><dd className="mono">{item.barcode || <span className="dim">— not yet scanned</span>}</dd>
              </dl>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
