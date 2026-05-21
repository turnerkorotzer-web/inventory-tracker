import { useState, useEffect } from 'react'
import { LEDGER_LABELS, getQty, getPar, lookupBarcode, findItem, fmtRelative, ITEMS_SEED, EXTERNAL_API } from '../data/index'
import { icons, LedgerPill, ScannerInput, useToast } from '../components/ui/index'

function QtyStepper({ value, setValue }) {
  return (
    <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
      <button className="btn lg" onClick={() => setValue(Math.max(1, value - 10))} title="-10">−10</button>
      <button className="btn lg" onClick={() => setValue(Math.max(1, value - 1))}>−</button>
      <input type="number" className="input xl" style={{ width: 120, textAlign: "center" }}
        value={value} onChange={e => setValue(Math.max(0, +e.target.value || 0))}/>
      <button className="btn lg" onClick={() => setValue(value + 1)}>+</button>
      <button className="btn lg" onClick={() => setValue(value + 10)} title="+10">+10</button>
      <div className="spacer"/>
      {[1, 5, 10, 25, 50].map(p => (
        <button key={p} className="btn sm" onClick={() => setValue(p)}>{p}</button>
      ))}
    </div>
  )
}

export function AddView({ items, ledger, navigate, dispatch, params }) {
  const toast = useToast()
  const [stage, setStage] = useState("scan")
  const [code, setCode] = useState("")
  const [match, setMatch] = useState(null)
  const [draft, setDraft] = useState(null)
  const [qty, setQty] = useState(1)
  const [par, setPar] = useState(20)
  const [targetLedger, setTargetLedger] = useState(ledger === "team" ? "team" : "nimrod")
  const [supplier, setSupplier] = useState("Champion's Choice")
  const [recent, setRecent] = useState([])

  const handleCode = (input) => {
    const c = input.trim()
    setCode(c)
    const hit = findItem(items, c)
    if (hit) { setMatch(hit); setQty(1); setStage("known"); return }
    setStage("api-loading")
    lookupBarcode(c).then(info => {
      setDraft({ ...info })
      setQty(1)
      setPar(20)
      setStage("api-found")
    }).catch(() => {
      setDraft({
        sku: c.match(/^\d{8,14}$/) ? "" : c,
        barcode: c.match(/^\d{8,14}$/) ? c : "",
        brand: "", variety: "", caliber: ".22LR", weight: "", diameter: "", speed: "",
        type: "Gunpowder Rounds", gun: "Either",
        qtyPerUnit: 50, cost: 0, wholesale: 0, retail: 0,
      })
      setQty(1); setPar(20)
      setStage("api-missed")
    })
  }

  useEffect(() => {
    if (params && params.sku) handleCode(params.sku)
    if (params && params.ledger) setTargetLedger(params.ledger)
  }, [])

  const reset = () => { setStage("scan"); setCode(""); setMatch(null); setDraft(null); setQty(1); setPar(20) }

  const receiveExisting = () => {
    dispatch({ type: "in", sku: match.sku, qty, ledger: targetLedger, note: targetLedger === "team" ? "Transferred to team pool" : "Intake · " + supplier })
    toast({ title: "+" + qty + " tin" + (qty === 1 ? "" : "s") + " · " + match.name, msg: LEDGER_LABELS[targetLedger].label + " · new on hand " + (getQty(match, targetLedger) + qty) })
    setRecent(r => [{ name: match.name, qty, time: Date.now(), ledger: targetLedger }, ...r].slice(0, 6))
    reset()
  }

  const createAndReceive = () => {
    if (!draft.sku || !draft.brand || !draft.variety) { toast({ title: "SKU, brand, variety required", kind: "danger" }); return }
    const newItem = {
      sku: draft.sku,
      barcode: draft.barcode || (code.match(/^\d{8,14}$/) ? code : ""),
      type: draft.type, gun: draft.gun,
      brand: draft.brand, variety: draft.variety,
      caliber: draft.caliber, weight: draft.weight, diameter: draft.diameter, speed: draft.speed,
      qtyPerUnit: +draft.qtyPerUnit || 50,
      cost: +draft.cost || 0, wholesale: +draft.wholesale || 0, retail: +draft.retail || 0,
      name: draft.brand + " " + draft.variety,
      nimrodQty: 0, nimrodPar: targetLedger === "nimrod" ? par : 20, nimrodOriginal: 0,
      teamQty: 0,   teamPar:   targetLedger === "team"   ? par : 4, teamInitial: 0,
    }
    dispatch({ type: "create", item: newItem })
    dispatch({ type: "in", sku: newItem.sku, qty, ledger: targetLedger, note: "Initial stock" })
    toast({ title: "Created · " + newItem.name, msg: "Saved to local catalog" })
    setRecent(r => [{ name: newItem.name, qty, time: Date.now(), ledger: targetLedger, isNew: true }, ...r].slice(0, 6))
    reset()
  }

  return (
    <div className="page" style={{ maxWidth: 1100 }}>
      <div className="page-head">
        <div>
          <div className="row" style={{ marginBottom: 6 }}><LedgerPill ledger={targetLedger}/></div>
          <h1 className="page-title">{targetLedger === "team" ? "Stock the team pool" : "Intake shipment"}</h1>
          <div className="page-sub">Scan a tin's UPC, or type the SKU directly. New items hit the lookup API once and save locally.</div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-body row" style={{ gap: 12, flexWrap: "wrap" }}>
          <div>
            <div className="kpi-label">Destination ledger</div>
            <div className="row" style={{ marginTop: 6, gap: 6 }}>
              <button className={"btn " + (targetLedger === "nimrod" ? "primary" : "")} onClick={() => setTargetLedger("nimrod")}>
                <span className="ldot" style={{ width: 6, height: 6, borderRadius: 3, background: LEDGER_LABELS.nimrod.accent }}/> Nimrod · retail
              </button>
              <button className={"btn " + (targetLedger === "team" ? "primary" : "")} onClick={() => setTargetLedger("team")}>
                <span className="ldot" style={{ width: 6, height: 6, borderRadius: 3, background: LEDGER_LABELS.team.accent }}/> Team · athlete pool
              </button>
            </div>
          </div>
          {targetLedger === "nimrod" && (
            <div style={{ flex: 1, maxWidth: 320 }}>
              <div className="kpi-label">Supplier</div>
              <input className="input" style={{ marginTop: 6 }} value={supplier} onChange={e => setSupplier(e.target.value)} placeholder="Supplier or vendor"/>
            </div>
          )}
          <div style={{ flex: 1 }}/>
          <div className="dim" style={{ fontSize: 12, alignSelf: "center", maxWidth: 280, textAlign: "right" }}>
            {targetLedger === "nimrod"
              ? "Adds tins to retail/shelf stock. Recorded as a purchase from the supplier."
              : "Adds tins to the team's distributable pool. Athletes pull from here at the range."}
          </div>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: 16 }}>
        <div className="col" style={{ gap: 16 }}>
          <div className="card">
            <div className="card-head">
              <div>
                <div className="card-title">Scan or enter code</div>
                <div className="card-sub">USB scanner works anywhere on this page · or type SKU / UPC</div>
              </div>
              <span className="scan-indicator"><span className="scan-dot"/>Scanner ready</span>
            </div>
            <div className="card-body">
              <ScannerInput onScan={handleCode} itemsSeed={ITEMS_SEED} externalApi={EXTERNAL_API}/>
              <div className="dim-er" style={{ fontSize: 11, marginTop: 10 }}>
                Try existing SKU <span className="mono">Eley_Match_.22LR_40_1040</span> ·
                first-time UPC <span className="mono">4014886100143</span> (Lapua Center-X) ·
                unknown <span className="mono">123456789012</span>
              </div>
            </div>
          </div>

          {stage === "known" && match && (
            <div className="card">
              <div className="card-head">
                <div className="card-title">Found in catalog</div>
                <span className="badge ok"><span className="dot"/>Existing item</span>
              </div>
              <div className="card-body">
                <div style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: 16, alignItems: "center" }}>
                  <div>
                    <div style={{ fontSize: 16, fontWeight: 600 }}>{match.name}</div>
                    <div className="dim" style={{ fontSize: 13, marginTop: 2 }}>
                      {match.caliber} · {match.weight}{match.diameter ? " · " + match.diameter : ""} · {match.qtyPerUnit}/tin
                    </div>
                    <div className="dim-er mono" style={{ fontSize: 11, marginTop: 4 }}>{match.sku}</div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div className="kpi-label">{LEDGER_LABELS[targetLedger].label} on hand</div>
                    <div style={{ fontSize: 28, fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>{getQty(match, targetLedger)}</div>
                    <div className="dim-er" style={{ fontSize: 11 }}>par {getPar(match, targetLedger)}</div>
                  </div>
                </div>
                <div className="divider"/>
                <label className="field-label">Intake how many tins?</label>
                <QtyStepper value={qty} setValue={setQty}/>
                <div className="row" style={{ marginTop: 16, gap: 8 }}>
                  <button className="btn ghost" onClick={reset}>Cancel</button>
                  <div className="spacer"/>
                  <button className="btn primary lg" onClick={receiveExisting}>
                    {icons.in} Intake {qty} → {LEDGER_LABELS[targetLedger].label} · {getQty(match, targetLedger) + qty} on hand
                  </button>
                </div>
              </div>
            </div>
          )}

          {stage === "api-loading" && (
            <div className="card">
              <div className="card-head"><div className="card-title">Looking up product…</div></div>
              <div className="card-body" style={{ display: "flex", alignItems: "center", gap: 12, padding: "32px var(--pad)" }}>
                <div className="spinner"/>
                <div>
                  <div>Querying ammunition lookup for <span className="mono">{code}</span></div>
                  <div className="dim" style={{ fontSize: 12 }}>This only happens for first-time codes. Future scans use the local catalog.</div>
                </div>
              </div>
            </div>
          )}

          {(stage === "api-found" || stage === "api-missed") && draft && (
            <div className="card">
              <div className="card-head">
                <div className="card-title">{stage === "api-found" ? "From lookup · review and save" : "Not in lookup · enter manually"}</div>
                {stage === "api-found"
                  ? <span className="badge info"><span className="dot"/>Lookup match</span>
                  : <span className="badge warn"><span className="dot"/>Manual entry</span>}
              </div>
              <div className="card-body">
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                  <div>
                    <label className="field-label">SKU</label>
                    <input className="input mono" value={draft.sku} onChange={e => setDraft({ ...draft, sku: e.target.value })} placeholder="Brand_Variety_Caliber_Weight_Diameter"/>
                  </div>
                  <div>
                    <label className="field-label">UPC barcode</label>
                    <input className="input mono" value={draft.barcode || ""} onChange={e => setDraft({ ...draft, barcode: e.target.value })}/>
                  </div>
                  <div>
                    <label className="field-label">Brand</label>
                    <input className="input" value={draft.brand} onChange={e => setDraft({ ...draft, brand: e.target.value })} autoFocus={stage === "api-missed"}/>
                  </div>
                  <div>
                    <label className="field-label">Variety</label>
                    <input className="input" value={draft.variety} onChange={e => setDraft({ ...draft, variety: e.target.value })}/>
                  </div>
                  <div>
                    <label className="field-label">Caliber</label>
                    <input className="input" value={draft.caliber} onChange={e => setDraft({ ...draft, caliber: e.target.value })} placeholder=".177 / .22LR"/>
                  </div>
                  <div>
                    <label className="field-label">Weight</label>
                    <input className="input" value={draft.weight} onChange={e => setDraft({ ...draft, weight: e.target.value })} placeholder="0.53 g / 40 gr"/>
                  </div>
                  <div>
                    <label className="field-label">Type</label>
                    <select className="select" value={draft.type} onChange={e => setDraft({ ...draft, type: e.target.value })}>
                      <option>Air Pellets</option><option>Gunpowder Rounds</option>
                    </select>
                  </div>
                  <div>
                    <label className="field-label">Gun</label>
                    <select className="select" value={draft.gun} onChange={e => setDraft({ ...draft, gun: e.target.value })}>
                      <option>Either</option>
                      <option>Either, Rifle Recommended</option>
                      <option>Either, Pistol Recommended</option>
                      <option>Rifle Recommended</option>
                      <option>Pistol Recommended</option>
                    </select>
                  </div>
                  <div>
                    <label className="field-label">Per tin / box</label>
                    <input className="input" type="number" value={draft.qtyPerUnit} onChange={e => setDraft({ ...draft, qtyPerUnit: +e.target.value })}/>
                  </div>
                  <div>
                    <label className="field-label">Par level (this ledger)</label>
                    <input className="input" type="number" value={par} onChange={e => setPar(+e.target.value || 0)}/>
                  </div>
                  <div>
                    <label className="field-label">Cost / Wholesale / Retail</label>
                    <div className="row" style={{ gap: 6 }}>
                      <input className="input mono" type="number" step="0.01" value={draft.cost} onChange={e => setDraft({ ...draft, cost: +e.target.value })} placeholder="cost"/>
                      <input className="input mono" type="number" step="0.01" value={draft.wholesale} onChange={e => setDraft({ ...draft, wholesale: +e.target.value })} placeholder="ws"/>
                      <input className="input mono" type="number" step="0.01" value={draft.retail} onChange={e => setDraft({ ...draft, retail: +e.target.value })} placeholder="retail"/>
                    </div>
                  </div>
                  <div>
                    <label className="field-label">Intake initial qty (tins)</label>
                    <input className="input" type="number" value={qty} onChange={e => setQty(+e.target.value || 0)}/>
                  </div>
                </div>
                <div className="field-help" style={{ marginTop: 12 }}>↳ Saved to local catalog. Future scans of this code won't hit the lookup.</div>
                <div className="row" style={{ marginTop: 16 }}>
                  <button className="btn ghost" onClick={reset}>Cancel</button>
                  <div className="spacer"/>
                  <button className="btn primary lg" onClick={createAndReceive} disabled={!draft.sku || !draft.brand}>
                    {icons.plus} Create &amp; intake {qty}
                  </button>
                </div>
              </div>
            </div>
          )}

          {stage === "scan" && (
            <div className="card">
              <div className="card-body" style={{ display: "flex", gap: 16, alignItems: "center" }}>
                <div style={{ width: 48, height: 48, borderRadius: 8, background: "var(--accent-soft)", color: "var(--accent-text)", display: "grid", placeItems: "center" }}>
                  {icons.barcode}
                </div>
                <div>
                  <div style={{ fontWeight: 600 }}>Ready to scan</div>
                  <div className="dim" style={{ fontSize: 12 }}>
                    Scan a tin's UPC, type its SKU, or hit Camera for a demo scan. Existing items go straight to a quantity prompt. New codes will hit the lookup API and be saved locally for next time.
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="col" style={{ gap: 16 }}>
          <div className="card">
            <div className="card-head">
              <div className="card-title">This session</div>
              <div className="card-sub">{recent.length} taken in</div>
            </div>
            <div className="card-body flush">
              {recent.length === 0
                ? <div className="empty" style={{ padding: 32 }}>Scanned items appear here.</div>
                : recent.map((r, i) => (
                  <div key={i} style={{ padding: "10px 16px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", gap: 10 }}>
                    <span className="log-qty pos" style={{ minWidth: 36 }}>+{r.qty}</span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{r.name}</div>
                      <div className="dim-er" style={{ fontSize: 11, display: "flex", gap: 6, alignItems: "center" }}>
                        <LedgerPill ledger={r.ledger}/> {fmtRelative(r.time)} {r.isNew && "· new"}
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          </div>
          <div className="card">
            <div className="card-head"><div className="card-title">How this flow works</div></div>
            <div className="card-body" style={{ fontSize: 12, color: "var(--text-2)", lineHeight: 1.6 }}>
              <p style={{ margin: "0 0 8px" }}><strong style={{ color: "var(--text)" }}>1.</strong> Pick the destination ledger (Nimrod retail or Team pool).</p>
              <p style={{ margin: "0 0 8px" }}><strong style={{ color: "var(--text)" }}>2.</strong> Scan or type the SKU/UPC.</p>
              <p style={{ margin: "0 0 8px" }}><strong style={{ color: "var(--text)" }}>3.</strong> Existing items → quantity prompt. New codes → lookup API → fill in details → save.</p>
              <p style={{ margin: 0 }}><strong style={{ color: "var(--text)" }}>4.</strong> The item is now in the local catalog; future scans don't hit the network.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
