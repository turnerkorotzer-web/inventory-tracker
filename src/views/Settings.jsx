import { useState, useEffect, useRef } from 'react'
import { ITEMS_SEED, seedTransactions, fmtRelative, toInput, fromInput } from '../data/index'
import { estimateUsage, loadSheetJS } from '../data/db'
import { icons, LedgerPill, Avatar, useToast } from '../components/ui/index'

function PreviewPanel({ title, onCancel, onCommit, commitLabel, modeRow, children }) {
  return (
    <div>
      <div className="row" style={{ marginBottom: 12, gap: 8, flexWrap: 'wrap' }}>
        <strong style={{ fontSize: 14 }}>{title}</strong>
        <div className="spacer"/>
      </div>
      {modeRow && <div style={{ marginBottom: 12 }}>{modeRow}</div>}
      <div style={{ maxHeight: 360, overflow: 'auto', border: '1px solid var(--border)', borderRadius: 6 }}>
        {children}
      </div>
      <div className="row" style={{ marginTop: 12 }}>
        <button className="btn ghost" onClick={onCancel}>Cancel</button>
        <div className="spacer"/>
        <button className="btn primary lg" onClick={onCommit}>{icons.check} {commitLabel}</button>
      </div>
    </div>
  )
}

function NimrodImport({ state, dispatch }) {
  const toast = useToast()
  const fileRef = useRef(null)
  const [parsing, setParsing] = useState(false)
  const [preview, setPreview] = useState(null)
  const [merge, setMerge] = useState('merge')

  const handleFile = async (file) => {
    setParsing(true)
    try {
      const XLSX = await loadSheetJS()
      const buf = await file.arrayBuffer()
      const wb = XLSX.read(buf, { type: 'array' })
      const ws = wb.Sheets[wb.SheetNames[0]]
      const rows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' })
      let hdrIdx = -1
      for (let i = 0; i < rows.length; i++) {
        const r = rows[i].map(c => String(c).trim().toLowerCase())
        if (r.includes('brand') && r.some(c => c.includes('remaining'))) { hdrIdx = i; break }
      }
      if (hdrIdx === -1) throw new Error("Couldn't find header row (needs 'Brand' and 'Remaining Stock').")
      const headers = rows[hdrIdx].map(c => String(c).trim())
      const col = (name) => {
        const i = headers.findIndex(h => h.toLowerCase() === name.toLowerCase())
        return i === -1 ? null : i
      }
      const c = {
        sku: 0,
        original:   col('Original Stock'),
        sold:       col('Sold'),
        remaining:  col('Remaining Stock'),
        type:       col('Type'),
        gun:        col('Gun'),
        qtyPerUnit: col('Quantity'),
        cost:       col('Cost'),
        wholesale:  col('Wholesale'),
        retail:     col('Retail'),
        brand:      col('Brand'),
        variety:    col('Variety'),
        caliber:    col('Caliber'),
        weight:     col('Weight'),
        diameter:   col('Diameter'),
        speed:      col('Speed'),
      }
      const parsed = []
      for (let i = hdrIdx + 1; i < rows.length; i++) {
        const row = rows[i]
        const sku = String(row[c.sku] || '').trim()
        if (!sku) continue
        const numOr = (idx, dflt = 0) => idx === null ? dflt : (parseFloat(row[idx]) || dflt)
        const strOr = (idx, dflt = '') => idx === null ? dflt : String(row[idx] || '').trim()
        parsed.push({
          sku,
          nimrodOriginal: numOr(c.original, 0),
          nimrodSold:     numOr(c.sold, 0),
          nimrodQty:      numOr(c.remaining, 0),
          type:           strOr(c.type, 'Air Pellets'),
          gun:            strOr(c.gun, 'Either'),
          qtyPerUnit:     numOr(c.qtyPerUnit, 50),
          cost:           numOr(c.cost),
          wholesale:      numOr(c.wholesale),
          retail:         numOr(c.retail),
          brand:          strOr(c.brand),
          variety:        strOr(c.variety),
          caliber:        strOr(c.caliber),
          weight:         strOr(c.weight),
          diameter:       strOr(c.diameter),
          speed:          strOr(c.speed),
        })
      }
      if (!parsed.length) throw new Error('No rows found.')
      setPreview({ rows: parsed, fileName: file.name })
    } catch (e) {
      toast({ title: 'Import failed', msg: e.message, kind: 'danger' })
    } finally {
      setParsing(false)
    }
  }

  const commit = () => {
    if (!preview) return
    const existingBySku = Object.fromEntries(state.items.map(i => [i.sku, i]))
    let added = 0, updated = 0
    const newItems = merge === 'replace' ? [] : state.items.slice()
    const itemsBySku = merge === 'replace' ? {} : Object.fromEntries(newItems.map(i => [i.sku, i]))

    preview.rows.forEach(p => {
      const existing = existingBySku[p.sku]
      const item = {
        sku:            p.sku,
        barcode:        existing?.barcode || '',
        name:           p.brand + ' ' + p.variety,
        type:           p.type,
        gun:            p.gun,
        brand:          p.brand,
        variety:        p.variety,
        caliber:        p.caliber,
        weight:         p.weight,
        diameter:       p.diameter,
        speed:          p.speed,
        qtyPerUnit:     p.qtyPerUnit,
        cost:           p.cost,
        wholesale:      p.wholesale,
        retail:         p.retail,
        nimrodQty:      p.nimrodQty,
        nimrodOriginal: p.nimrodOriginal,
        nimrodPar:      existing?.nimrodPar || Math.max(20, Math.ceil(p.nimrodOriginal * 0.35)),
        teamQty:        existing?.teamQty || 0,
        teamPar:        existing?.teamPar || 4,
        teamInitial:    existing?.teamInitial || 0,
      }
      if (itemsBySku[p.sku]) {
        const idx = newItems.findIndex(i => i.sku === p.sku)
        newItems[idx] = item
        updated++
      } else {
        newItems.unshift(item)
        added++
      }
      itemsBySku[p.sku] = item
    })

    const auditTx = {
      id: 'imp_' + Date.now().toString(36),
      time: Date.now(),
      ledger: 'nimrod',
      type: 'audit',
      sku: preview.rows[0].sku,
      name: 'Imported from ' + preview.fileName,
      qty: 0,
      user: state.currentUserId || 'u1',
      note: `Nimrod import · ${added} added, ${updated} updated · ${merge}`,
    }

    dispatch({ type: 'bulk-replace', payload: {
      items: newItems,
      transactions: [auditTx, ...state.transactions],
    }})
    toast({ title: 'Nimrod import complete', msg: `${added} added · ${updated} updated` })
    setPreview(null)
  }

  return (
    <div className="card">
      <div className="card-head">
        <div>
          <div className="card-title">Import Nimrod inventory</div>
          <div className="card-sub">Drop your Nimrod Ammunition Inventory.xlsx — updates SKUs, stock, prices.</div>
        </div>
        <LedgerPill ledger="nimrod"/>
      </div>
      <div className="card-body">
        {!preview ? (
          <div>
            <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv" style={{ display: 'none' }}
              onChange={e => { if (e.target.files[0]) handleFile(e.target.files[0]); e.target.value = '' }}/>
            <div className="row" style={{ gap: 12, alignItems: 'center' }}>
              <button className="btn lg" onClick={() => fileRef.current?.click()} disabled={parsing}>
                {parsing ? 'Parsing…' : <>{icons.in} Choose file…</>}
              </button>
              <div className="dim" style={{ fontSize: 12 }}>
                Expects columns: SKU, Original Stock, Sold, Remaining Stock, Type, Gun, Quantity, Cost, Wholesale, Retail, Brand, Variety, Caliber, Weight, Diameter, Speed.
              </div>
            </div>
          </div>
        ) : (
          <PreviewPanel
            title={`${preview.rows.length} rows from ${preview.fileName}`}
            onCancel={() => setPreview(null)}
            onCommit={commit}
            commitLabel={`Import ${preview.rows.length} SKUs (${merge})`}
            modeRow={(
              <div className="row" style={{ gap: 8, alignItems: 'center' }}>
                <span className="dim" style={{ fontSize: 12 }}>Mode:</span>
                <div className="ledger-switch">
                  <button className={merge === 'merge' ? 'active' : ''} onClick={() => setMerge('merge')}>Merge</button>
                  <button className={merge === 'replace' ? 'active' : ''} onClick={() => setMerge('replace')}>Replace catalog</button>
                </div>
                <span className="dim" style={{ fontSize: 11 }}>
                  {merge === 'merge' ? 'Upsert by SKU; keep team data' : 'Wipe catalog before importing'}
                </span>
              </div>
            )}
          >
            <table className="table">
              <thead><tr><th>SKU</th><th>Brand · Variety</th><th>Caliber</th><th className="num">Orig</th><th className="num">Sold</th><th className="num">Remain</th><th className="num">Retail</th></tr></thead>
              <tbody>
                {preview.rows.slice(0, 30).map(r => (
                  <tr key={r.sku}>
                    <td className="mono" style={{ fontSize: 11 }}>{r.sku}</td>
                    <td>{r.brand} {r.variety}</td>
                    <td className="dim">{r.caliber}</td>
                    <td className="num dim">{r.nimrodOriginal}</td>
                    <td className="num dim">{r.nimrodSold}</td>
                    <td className="num" style={{ fontWeight: 600 }}>{r.nimrodQty}</td>
                    <td className="num mono">${r.retail.toFixed(2)}</td>
                  </tr>
                ))}
                {preview.rows.length > 30 && (
                  <tr><td colSpan={7} className="empty" style={{ padding: 12 }}>… and {preview.rows.length - 30} more</td></tr>
                )}
              </tbody>
            </table>
          </PreviewPanel>
        )}
      </div>
    </div>
  )
}

function TeamImport({ state, dispatch }) {
  const toast = useToast()
  const fileRef = useRef(null)
  const [parsing, setParsing] = useState(false)
  const [preview, setPreview] = useState(null)
  const [importDate, setImportDate] = useState(toInput(Date.now()))
  const [replaceExisting, setReplaceExisting] = useState(false)

  const athletes = state.athletes || []

  const matchAthlete = (header) => {
    const h = header.toLowerCase().replace(/[,\s.]+/g, ' ').trim()
    return athletes.find(a => {
      const an = a.name.toLowerCase().replace(/[,\s.]+/g, ' ').trim()
      return an === h || an.includes(h) || h.includes(a.name.split(',')[0].trim().toLowerCase())
    })
  }

  const handleFile = async (file) => {
    setParsing(true)
    try {
      const XLSX = await loadSheetJS()
      const buf = await file.arrayBuffer()
      const wb = XLSX.read(buf, { type: 'array' })
      const ws = wb.Sheets[wb.SheetNames[0]]
      const rows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' })

      let hdrIdx = -1
      for (let i = 0; i < rows.length; i++) {
        const r = rows[i].map(c => String(c).trim())
        if (r[0] && r[0].toLowerCase() === 'sku' && r.some(c => c.includes(','))) { hdrIdx = i; break }
      }
      if (hdrIdx === -1) throw new Error("Couldn't find header row (column A 'SKU' + athlete name columns).")
      const headers = rows[hdrIdx].map(c => String(c).trim())

      const athleteCols = []
      const unmatched = []
      headers.forEach((h, idx) => {
        if (idx === 0) return
        if (!h) return
        if (/^(rifle total|pistol total|team total|sku)$/i.test(h)) return
        if (!h.includes(',')) return
        const ath = matchAthlete(h)
        if (ath) athleteCols.push({ col: idx, athlete: ath, header: h })
        else unmatched.push(h)
      })

      const knownSkus = new Set(state.items.map(i => i.sku))
      const distributions = []
      const unknownSkus = []
      for (let i = hdrIdx + 1; i < rows.length; i++) {
        const row = rows[i]
        const sku = String(row[0] || '').trim()
        if (!sku || /^(rifle total|pistol total|team total)$/i.test(sku)) continue
        if (!knownSkus.has(sku)) unknownSkus.push(sku)
        athleteCols.forEach(ac => {
          const v = parseFloat(row[ac.col])
          if (v > 0) distributions.push({ sku, athlete: ac.athlete, count: v })
        })
      }
      setPreview({
        fileName: file.name,
        distributions,
        athleteCols,
        unmatched,
        unknownSkus: [...new Set(unknownSkus)],
      })
    } catch (e) {
      toast({ title: 'Import failed', msg: e.message, kind: 'danger' })
    } finally {
      setParsing(false)
    }
  }

  const commit = () => {
    if (!preview) return
    const date = fromInput(importDate) || Date.now()
    let i = 0
    const newTxs = preview.distributions.map(d => ({
      id: 'imp_' + Date.now().toString(36) + '_' + (i++).toString(36),
      time: date + i * 1000,
      ledger: 'team',
      type: 'out',
      sku: d.sku,
      name: (state.items.find(it => it.sku === d.sku)?.name) || d.sku,
      qty: -d.count,
      athlete: d.athlete.id,
      user: state.currentUserId || 'u1',
      note: 'Imported · ' + preview.fileName,
    }))

    let transactions = state.transactions
    if (replaceExisting) {
      transactions = transactions.filter(t => !(t.ledger === 'team' && t.type === 'out' && t.athlete))
    }
    transactions = [...newTxs, ...transactions]

    const adjustments = {}
    preview.distributions.forEach(d => { adjustments[d.sku] = (adjustments[d.sku] || 0) + d.count })
    const items = state.items.map(it => adjustments[it.sku]
      ? { ...it, teamQty: Math.max(0, it.teamQty - adjustments[it.sku]) }
      : it)

    dispatch({ type: 'bulk-replace', payload: { items, transactions } })
    toast({ title: 'Team import complete', msg: `${newTxs.length} transactions across ${preview.athleteCols.length} athletes` })
    setPreview(null)
  }

  return (
    <div className="card">
      <div className="card-head">
        <div>
          <div className="card-title">Import Team tracking</div>
          <div className="card-sub">Drop your Team Ammunition Tracking.xlsx — converts each cell into a distribution transaction.</div>
        </div>
        <LedgerPill ledger="team"/>
      </div>
      <div className="card-body">
        {!preview ? (
          <div>
            <input ref={fileRef} type="file" accept=".xlsx,.xls" style={{ display: 'none' }}
              onChange={e => { if (e.target.files[0]) handleFile(e.target.files[0]); e.target.value = '' }}/>
            <div className="row" style={{ gap: 12, alignItems: 'center' }}>
              <button className="btn lg" onClick={() => fileRef.current?.click()} disabled={parsing}>
                {parsing ? 'Parsing…' : <>{icons.in} Choose file…</>}
              </button>
              <div className="dim" style={{ fontSize: 12 }}>
                Expects column A = SKU, header row with athlete names as "Last, First". Each cell value becomes a distribution event.
              </div>
            </div>
          </div>
        ) : (
          <PreviewPanel
            title={`${preview.distributions.length} distributions · ${preview.athleteCols.length} athletes`}
            onCancel={() => setPreview(null)}
            onCommit={commit}
            commitLabel={`Import ${preview.distributions.length} transactions`}
            modeRow={(
              <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
                <div className="row" style={{ gap: 6 }}>
                  <span className="dim" style={{ fontSize: 12 }}>Date stamp:</span>
                  <input className="input" style={{ width: 160, height: 26 }} type="date" value={importDate} onChange={e => setImportDate(e.target.value)}/>
                </div>
                <label className="row" style={{ gap: 6, fontSize: 12, color: 'var(--text-2)', cursor: 'pointer' }}>
                  <input type="checkbox" checked={replaceExisting} onChange={e => setReplaceExisting(e.target.checked)}/>
                  Replace existing team distributions first
                </label>
                {preview.unmatched.length > 0 && (
                  <span className="badge warn" title={preview.unmatched.join(', ')}>
                    {preview.unmatched.length} unmatched athlete{preview.unmatched.length === 1 ? '' : 's'} skipped
                  </span>
                )}
                {preview.unknownSkus.length > 0 && (
                  <span className="badge warn" title={preview.unknownSkus.join(', ')}>
                    {preview.unknownSkus.length} unknown SKU{preview.unknownSkus.length === 1 ? '' : 's'}
                  </span>
                )}
              </div>
            )}
          >
            <table className="table">
              <thead><tr><th>Athlete</th><th>Squad</th><th>SKU</th><th className="num">Tins</th></tr></thead>
              <tbody>
                {preview.distributions.slice(0, 40).map((d, i) => (
                  <tr key={i}>
                    <td><div className="row" style={{ gap: 6 }}><Avatar user={d.athlete} size={18}/>{d.athlete.short}</div></td>
                    <td><span className={'badge ' + (d.athlete.squad === 'rifle' ? 'info' : 'ok')}>{d.athlete.squad}</span></td>
                    <td className="mono" style={{ fontSize: 11 }}>{d.sku}</td>
                    <td className="num" style={{ fontWeight: 600 }}>{d.count}</td>
                  </tr>
                ))}
                {preview.distributions.length > 40 && (
                  <tr><td colSpan={4} className="empty" style={{ padding: 12 }}>… and {preview.distributions.length - 40} more</td></tr>
                )}
              </tbody>
            </table>
          </PreviewPanel>
        )}
      </div>
    </div>
  )
}

const ATH_COLORS = ['blue', 'amber', 'purple', 'green']

function newAthleteId() {
  return 'ath-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5)
}

function deriveShort(name) {
  if (!name) return '?'
  if (name.includes(',')) {
    const [last, first] = name.split(',').map(s => s.trim())
    if (first) return first[0] + '. ' + last
    return last
  }
  const parts = name.trim().split(/\s+/)
  if (parts.length >= 2) return parts[0][0] + '. ' + parts.slice(1).join(' ')
  return name
}

function AthleteEditor({ athlete, onCancel, onSave }) {
  const [name, setName] = useState(athlete?.name || '')
  const [short, setShort] = useState(athlete?.short || '')
  const [squad, setSquad] = useState(athlete?.squad || 'rifle')
  const [color, setColor] = useState(athlete?.color || ATH_COLORS[Math.floor(Math.random() * ATH_COLORS.length)])
  const isNew = !athlete

  useEffect(() => {
    if (isNew || !athlete.short) setShort(deriveShort(name))
  }, [name])

  const save = () => {
    if (!name.trim()) return
    onSave({
      id: athlete?.id || newAthleteId(),
      name: name.trim(),
      short: short.trim() || deriveShort(name.trim()),
      squad,
      color,
    })
  }

  const previewInitials = (short || deriveShort(name) || '?').split(' ').map(p => p[0]).join('').slice(0,2)

  return (
    <Modal title={isNew ? 'Add athlete' : 'Edit athlete'} onClose={onCancel} footer={
      <>
        <button className="btn ghost" onClick={onCancel}>Cancel</button>
        <button className="btn primary" onClick={save} disabled={!name.trim()}>{icons.check} {isNew ? 'Add athlete' : 'Save'}</button>
      </>
    }>
      <div style={{ display: 'flex', gap: 16, alignItems: 'center', marginBottom: 16 }}>
        <Avatar user={{ initials: previewInitials, color }} size={56}/>
        <div className="dim" style={{ fontSize: 12 }}>Preview · {squad} squad</div>
      </div>

      <label className="field-label">Full name</label>
      <input className="input lg" value={name} onChange={e => setName(e.target.value)} placeholder="Last, First (e.g. Roche, Benjamin)" autoFocus/>

      <div style={{ height: 12 }}/>
      <label className="field-label">Short name <span className="dim" style={{ fontWeight: 400 }}>· shown in pickers and chips</span></label>
      <input className="input" value={short} onChange={e => setShort(e.target.value)} placeholder={deriveShort(name)}/>

      <div style={{ height: 12 }}/>
      <label className="field-label">Squad</label>
      <div className="row" style={{ gap: 6 }}>
        <button className={'btn ' + (squad === 'rifle' ? 'primary' : '')} onClick={() => setSquad('rifle')}>
          <span style={{ width: 6, height: 6, borderRadius: 3, background: '#a855f7', display: 'inline-block' }}/> Rifle
        </button>
        <button className={'btn ' + (squad === 'pistol' ? 'primary' : '')} onClick={() => setSquad('pistol')}>
          <span style={{ width: 6, height: 6, borderRadius: 3, background: '#f59e0b', display: 'inline-block' }}/> Pistol
        </button>
      </div>

      <div style={{ height: 12 }}/>
      <label className="field-label">Avatar color</label>
      <div className="row" style={{ gap: 8 }}>
        {ATH_COLORS.map(c => (
          <button key={c} onClick={() => setColor(c)} style={{
            width: 32, height: 32, borderRadius: 16,
            border: '2px solid ' + (color === c ? 'var(--text)' : 'transparent'),
            background: 'transparent', padding: 0, cursor: 'pointer',
          }} aria-label={c}>
            <div className={'avatar ' + c} style={{ width: 28, height: 28, fontSize: 11 }}>{previewInitials}</div>
          </button>
        ))}
      </div>
    </Modal>
  )
}

function SquadList({ title, color, athletes, txCounts, onEdit, onRemove }) {
  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
        <span style={{ width: 8, height: 8, borderRadius: 4, background: color }}/>
        <span style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 500, color: 'var(--text-3)' }}>{title}</span>
        <span style={{ fontSize: 11, color: 'var(--text-3)', fontFamily: 'var(--font-mono)' }}>{athletes.length}</span>
      </div>
      <div style={{ border: '1px solid var(--border)', borderRadius: 6, overflow: 'hidden' }}>
        {athletes.length === 0
          ? <div className="empty" style={{ padding: 24, fontSize: 12 }}>No athletes in this squad.</div>
          : athletes.map(a => (
            <div key={a.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 12px', borderBottom: '1px solid var(--border)' }}>
              <Avatar user={{ initials: a.short ? a.short.split(' ').map(p => p[0]).join('').slice(0,2) : '?', color: a.color }} size={26}/>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13, fontWeight: 500 }}>{a.name}</div>
                <div className="dim" style={{ fontSize: 11 }}>{a.short} · {(txCounts[a.id] || 0)} tins distributed</div>
              </div>
              <button className="btn sm" onClick={() => onEdit(a)}>Edit</button>
              <button className="btn sm danger" onClick={() => onRemove(a)}>Remove</button>
            </div>
          ))
        }
      </div>
    </div>
  )
}

function AthletesManager({ state, dispatch }) {
  const toast = useToast()
  const [editing, setEditing] = useState(null)
  const [search, setSearch] = useState('')
  const athletes = state.athletes || []

  const txCounts = {}
  state.transactions.forEach(t => {
    if (t.athlete && t.type === 'out') txCounts[t.athlete] = (txCounts[t.athlete] || 0) + Math.abs(t.qty)
  })

  const filtered = athletes.filter(a =>
    !search || a.name.toLowerCase().includes(search.toLowerCase()) || a.squad.includes(search.toLowerCase())
  )
  const rifle  = filtered.filter(a => a.squad === 'rifle')
  const pistol = filtered.filter(a => a.squad === 'pistol')

  const removeAthlete = (a) => {
    const tins = txCounts[a.id] || 0
    const msg = tins > 0
      ? `${a.name} has ${tins} tins recorded in the activity log. Their history will remain attached to their ID, but they'll be removed from pickers. Continue?`
      : `Remove ${a.name}?`
    if (!confirm(msg)) return
    dispatch({ type: 'athlete-remove', id: a.id })
    toast({ title: 'Removed ' + a.short })
  }

  return (
    <div className="card">
      <div className="card-head">
        <div>
          <div className="card-title">Team roster</div>
          <div className="card-sub">
            {athletes.length} athlete{athletes.length === 1 ? '' : 's'} ·
            <span style={{ color: '#c084fc' }}> {rifle.length} rifle</span> ·
            <span style={{ color: '#fbbf24' }}> {pistol.length} pistol</span>
          </div>
        </div>
        <button className="btn primary" onClick={() => setEditing('new')}>{icons.plus} Add athlete</button>
      </div>
      <div className="card-body">
        <div style={{ position: 'relative', marginBottom: 12 }}>
          <div style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-3)' }}>{icons.search}</div>
          <input className="input" style={{ paddingLeft: 30 }} placeholder="Search roster…" value={search} onChange={e => setSearch(e.target.value)}/>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          <SquadList title="Rifle"  color="#c084fc" athletes={rifle}  txCounts={txCounts} onEdit={setEditing} onRemove={removeAthlete}/>
          <SquadList title="Pistol" color="#fbbf24" athletes={pistol} txCounts={txCounts} onEdit={setEditing} onRemove={removeAthlete}/>
        </div>

        {athletes.length === 0 && (
          <div className="empty"><div className="empty-title">No athletes yet</div>Add your first athlete to enable team distribution.</div>
        )}
      </div>

      {editing && (
        <AthleteEditor
          athlete={editing === 'new' ? null : editing}
          onCancel={() => setEditing(null)}
          onSave={(a) => {
            if (editing === 'new') {
              dispatch({ type: 'athlete-add', athlete: a })
              toast({ title: 'Added ' + a.name })
            } else {
              dispatch({ type: 'athlete-update', athlete: a })
              toast({ title: 'Updated ' + a.name })
            }
            setEditing(null)
          }}
        />
      )}
    </div>
  )
}

export function SettingsView({ state, dispatch, hydrated, lastSaved, theme, density, setTheme, setDensity }) {
  const toast = useToast()
  const [usage, setUsage] = useState(null)

  useEffect(() => {
    estimateUsage().then(setUsage)
    const id = setInterval(() => estimateUsage().then(setUsage), 5000)
    return () => clearInterval(id)
  }, [])

  const txCount = state.transactions.length
  const itemCount = state.items.length

  const doReset = () => {
    if (!confirm('Reset to the demo seed data? This replaces your current items and history.')) return
    dispatch({ type: 'bulk-replace', payload: { items: ITEMS_SEED.map(i => ({ ...i })), transactions: seedTransactions() } })
    toast({ title: 'Reset to demo data', msg: 'Catalog and history replaced.' })
  }

  const doClear = () => {
    if (!confirm('Erase ALL items and transactions? This cannot be undone.')) return
    dispatch({ type: 'bulk-replace', payload: { items: [], transactions: [] } })
    toast({ title: 'Cleared', msg: 'Catalog and history erased.', kind: 'warn' })
  }

  const downloadBackup = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `inventory-backup-${new Date().toISOString().slice(0,10)}.json`
    a.click()
    URL.revokeObjectURL(url)
    toast({ title: 'Backup downloaded', msg: itemCount + ' SKUs · ' + txCount + ' transactions' })
  }

  const restoreRef = useRef(null)
  const restoreFromFile = async (file) => {
    try {
      const text = await file.text()
      const data = JSON.parse(text)
      if (!data.items || !data.transactions) throw new Error('Not a valid backup')
      if (!confirm(`Restore ${data.items.length} SKUs and ${data.transactions.length} transactions? This replaces all current data.`)) return
      dispatch({ type: 'bulk-replace', payload: data })
      toast({ title: 'Restored from backup', msg: data.items.length + ' SKUs · ' + data.transactions.length + ' transactions' })
    } catch (e) {
      toast({ title: 'Restore failed', msg: e.message, kind: 'danger' })
    }
  }

  return (
    <div className="page" style={{ maxWidth: 1100 }}>
      <div className="page-head">
        <div>
          <h1 className="page-title">Settings</h1>
          <div className="page-sub">Persistence, import, backup, and reset.</div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        <div className="card">
          <div className="card-head">
            <div>
              <div className="card-title">Storage</div>
              <div className="card-sub">Saved locally in this browser (IndexedDB)</div>
            </div>
            <span className={'badge ' + (hydrated ? 'ok' : 'warn')}>
              <span className="dot"/>{hydrated ? 'Saved' : 'Loading…'}
            </span>
          </div>
          <div className="card-body">
            <dl className="kv">
              <dt>SKUs</dt><dd>{itemCount.toLocaleString()}</dd>
              <dt>Transactions</dt><dd>{txCount.toLocaleString()}</dd>
              <dt>Last save</dt><dd className="dim">{lastSaved ? fmtRelative(lastSaved) : '—'}</dd>
              {usage && (
                <>
                  <dt>Disk used</dt>
                  <dd className="mono">{(usage.used / 1024).toFixed(1)} KB <span className="dim">of {(usage.quota / 1024 / 1024).toFixed(0)} MB available</span></dd>
                </>
              )}
            </dl>
            <div className="field-help" style={{ marginTop: 12 }}>
              Data is stored on this device only. Refreshing or closing the tab won't lose it.
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-head">
            <div>
              <div className="card-title">Backup &amp; restore</div>
              <div className="card-sub">Snapshot the whole database as JSON</div>
            </div>
          </div>
          <div className="card-body col" style={{ gap: 12 }}>
            <button className="btn" onClick={downloadBackup}>{icons.download} Download full backup (.json)</button>
            <input ref={restoreRef} type="file" accept="application/json,.json" style={{ display: 'none' }}
              onChange={e => { if (e.target.files[0]) restoreFromFile(e.target.files[0]); e.target.value = '' }}/>
            <button className="btn" onClick={() => restoreRef.current?.click()}>{icons.in} Restore from backup file…</button>
            <div className="field-help">Use this for off-device backups, sharing data between machines, or rolling back after a bad import.</div>
          </div>
        </div>
      </div>

      <div style={{ height: 16 }}/>

      <div className="card">
        <div className="card-head"><div className="card-title">Appearance</div></div>
        <div className="card-body" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          <div>
            <label className="field-label">Theme</label>
            <div className="ledger-switch" style={{ marginTop: 6 }}>
              <button className={theme === 'dark' ? 'active' : ''} onClick={() => setTheme('dark')}>Dark</button>
              <button className={theme === 'light' ? 'active' : ''} onClick={() => setTheme('light')}>Light</button>
            </div>
          </div>
          <div>
            <label className="field-label">Density</label>
            <div className="ledger-switch" style={{ marginTop: 6 }}>
              <button className={density === 'compact' ? 'active' : ''} onClick={() => setDensity('compact')}>Compact</button>
              <button className={density === 'spacious' ? 'active' : ''} onClick={() => setDensity('spacious')}>Spacious</button>
            </div>
          </div>
        </div>
      </div>

      <div style={{ height: 16 }}/>

      <NimrodImport state={state} dispatch={dispatch}/>

      <div style={{ height: 16 }}/>

      <TeamImport state={state} dispatch={dispatch}/>

      <div style={{ height: 16 }}/>

      <AthletesManager state={state} dispatch={dispatch}/>

      <div style={{ height: 16 }}/>

      <div className="card" style={{ borderColor: 'var(--danger-soft)' }}>
        <div className="card-head">
          <div>
            <div className="card-title" style={{ color: 'var(--danger)' }}>Danger zone</div>
            <div className="card-sub">Irreversible operations</div>
          </div>
        </div>
        <div className="card-body col" style={{ gap: 10 }}>
          <div className="row" style={{ gap: 12, alignItems: 'center' }}>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 500 }}>Reset to demo data</div>
              <div className="dim" style={{ fontSize: 12 }}>Replace everything with the original sample catalog &amp; history.</div>
            </div>
            <button className="btn" onClick={doReset}>Reset</button>
          </div>
          <div style={{ height: 1, background: 'var(--border)' }}/>
          <div className="row" style={{ gap: 12, alignItems: 'center' }}>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 500 }}>Clear all data</div>
              <div className="dim" style={{ fontSize: 12 }}>Erase the catalog and the activity log. Use before a clean import.</div>
            </div>
            <button className="btn danger" onClick={doClear}>Clear everything</button>
          </div>
        </div>
      </div>
    </div>
  )
}
