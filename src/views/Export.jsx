import { useState } from 'react'
import { fmtDate, startOfDay, endOfDay, toInput, fromInput, userById, athleteById } from '../data/index'
import { loadSheetJS } from '../data/db'
import { icons, LedgerSwitch, useToast } from '../components/ui/index'

function RadioRow({ checked, onChange, title, sub }) {
  return (
    <div onClick={onChange} style={{
      padding: 10, border: '1px solid ' + (checked ? 'var(--accent)' : 'var(--border)'),
      borderRadius: 6, cursor: 'pointer',
      background: checked ? 'var(--accent-soft)' : 'transparent',
      display: 'flex', gap: 10, alignItems: 'flex-start',
    }}>
      <div style={{
        width: 14, height: 14, borderRadius: 7, marginTop: 2,
        border: '2px solid ' + (checked ? 'var(--accent)' : 'var(--border-hi)'),
        display: 'grid', placeItems: 'center',
        background: checked ? 'var(--accent)' : 'transparent',
      }}>{checked && <div style={{ width: 4, height: 4, borderRadius: 2, background: '#052e16' }}/>}</div>
      <div>
        <div style={{ fontWeight: 500 }}>{title}</div>
        <div className="dim" style={{ fontSize: 12 }}>{sub}</div>
      </div>
    </div>
  )
}

export function ExportView({ transactions, items, ledger, users, athletes }) {
  const toast = useToast()
  const DAY = 86400000
  const [from, setFrom] = useState(toInput(Date.now() - 30 * DAY))
  const [to, setTo] = useState(toInput(Date.now()))
  const [dataset, setDataset] = useState('transactions')
  const [exportLedger, setExportLedger] = useState(ledger)
  const [preset, setPreset] = useState('30d')

  const setPresetRange = (key) => {
    setPreset(key)
    const now = Date.now()
    if (key === 'today')       { setFrom(toInput(now)); setTo(toInput(now)) }
    else if (key === '7d')     { setFrom(toInput(now - 7*DAY)); setTo(toInput(now)) }
    else if (key === '30d')    { setFrom(toInput(now - 30*DAY)); setTo(toInput(now)) }
    else if (key === '90d')    { setFrom(toInput(now - 90*DAY)); setTo(toInput(now)) }
    else if (key === 'mtd')    { const d = new Date(); d.setDate(1); setFrom(toInput(d.getTime())); setTo(toInput(now)) }
    else if (key === 'ytd')    { const d = new Date(); const s = new Date(d.getFullYear(), 0, 1); setFrom(toInput(s.getTime())); setTo(toInput(now)) }
    else if (key === 'season') { setFrom('2025-09-01'); setTo('2026-05-31') }
  }

  const fromTs = startOfDay(fromInput(from) || 0)
  const toTs = endOfDay(fromInput(to) || Date.now())

  const filtered = transactions.filter(t => {
    if (exportLedger !== 'all' && t.ledger !== exportLedger) return false
    return t.time >= fromTs && t.time <= toTs
  })
  const types = {
    in:    filtered.filter(t => t.type === 'in').length,
    out:   filtered.filter(t => t.type === 'out').length,
    audit: filtered.filter(t => t.type === 'audit').length,
  }

  // Returns a 2-D array [headerRow, ...dataRows] used for both preview and XLSX
  const buildData = () => {
    if (dataset === 'transactions') {
      const headers = ['Timestamp', 'Date', 'Ledger', 'Type', 'SKU', 'Item', 'Brand', 'Variety', 'Caliber', 'Qty (tins)', 'Rounds', 'User', 'Athlete', 'Note']
      const rows = filtered.map(t => {
        const u = userById(t.user, users)
        const it = items.find(i => i.sku === t.sku)
        const ath = t.athlete ? athleteById(t.athlete, athletes) : null
        return [
          new Date(t.time).toISOString(), fmtDate(t.time),
          t.ledger, t.type, t.sku, t.name,
          it?.brand || '', it?.variety || '', it?.caliber || '',
          t.qty, it ? t.qty * it.qtyPerUnit : '',
          u?.name || t.user, ath?.name || '', t.note || '',
        ]
      })
      return [headers, ...rows]
    }
    if (dataset === 'inventory-snapshot') {
      const headers = ['SKU', 'UPC', 'Brand', 'Variety', 'Caliber', 'Weight', 'Type', 'Gun', 'Per Tin', 'Nimrod On Hand', 'Team On Hand', 'Combined', 'Nimrod Par', 'Team Par', 'Cost', 'Wholesale', 'Retail']
      const rows = items.map(i => [
        i.sku, i.barcode || '', i.brand, i.variety, i.caliber, i.weight, i.type, i.gun,
        i.qtyPerUnit, i.nimrodQty, i.teamQty, i.nimrodQty + i.teamQty,
        i.nimrodPar, i.teamPar, i.cost, i.wholesale, i.retail,
      ])
      return [headers, ...rows]
    }
    if (dataset === 'summary-by-item') {
      const headers = ['SKU', 'Item', 'Ledger', 'Intake (tins)', 'Outtake (tins)', 'Audits', 'Net Change', 'Revenue at Retail']
      const rows = []
      items.forEach(i => {
        const tx = filtered.filter(t => t.sku === i.sku)
        const ledgers = exportLedger === 'all' ? ['nimrod', 'team'] : [exportLedger]
        ledgers.forEach(l => {
          const lt = tx.filter(t => t.ledger === l)
          const inn = lt.filter(t => t.type === 'in').reduce((s,t) => s + t.qty, 0)
          const out = lt.filter(t => t.type === 'out').reduce((s,t) => s + Math.abs(t.qty), 0)
          const a   = lt.filter(t => t.type === 'audit').length
          if (inn || out || a) rows.push([i.sku, i.name, l, inn, out, a, inn - out, l === 'nimrod' ? out * i.retail : 0])
        })
      })
      return [headers, ...rows]
    }
    if (dataset === 'athlete-consumption') {
      const headers = ['Athlete', 'Squad', 'SKU', 'Item', 'Caliber', 'Tins', 'Rounds', 'Sessions']
      const teamTx = filtered.filter(t => t.ledger === 'team' && t.type === 'out' && t.athlete)
      const byAS = {}
      teamTx.forEach(t => {
        const k = t.athlete + '|' + t.sku
        if (!byAS[k]) byAS[k] = { tins: 0, sessions: 0 }
        byAS[k].tins += Math.abs(t.qty)
        byAS[k].sessions += 1
      })
      const rows = Object.entries(byAS).map(([k, v]) => {
        const [athId, sku] = k.split('|')
        const a = athleteById(athId, athletes)
        const it = items.find(i => i.sku === sku)
        return [a?.name || athId, a?.squad || '', sku, it?.name || '', it?.caliber || '', v.tins, it ? v.tins * it.qtyPerUnit : '', v.sessions]
      })
      return [headers, ...rows]
    }
    return []
  }

  const [exporting, setExporting] = useState(false)

  const doExport = async () => {
    setExporting(true)
    try {
      const XLSX = await loadSheetJS()
      const data = buildData()
      const ws = XLSX.utils.aoa_to_sheet(data)
      const wb = XLSX.utils.book_new()
      XLSX.utils.book_append_sheet(wb, ws, 'Export')
      const fn = `inventory_${exportLedger}_${dataset}_${from}_to_${to}.xlsx`
      XLSX.writeFile(wb, fn)
      toast({ title: 'Exported', msg: fn })
    } catch (e) {
      toast({ title: 'Export failed', msg: e.message, kind: 'danger' })
    } finally {
      setExporting(false)
    }
  }

  const previewData = buildData().slice(0, 13) // header + 12 rows

  return (
    <div className="page" style={{ maxWidth: 1200 }}>
      <div className="page-head">
        <div>
          <h1 className="page-title">Export</h1>
          <div className="page-sub">Excel (.xlsx) exports scoped by ledger and date range.</div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        <div className="card">
          <div className="card-head"><div className="card-title">Range &amp; scope</div></div>
          <div className="card-body col" style={{ gap: 16 }}>
            <div>
              <label className="field-label">Ledger</label>
              <LedgerSwitch value={exportLedger} onChange={setExportLedger}/>
            </div>

            <div>
              <label className="field-label">Quick range</label>
              <div className="range-presets">
                {[['today','Today'],['7d','Last 7 days'],['30d','Last 30 days'],['90d','Last 90 days'],['mtd','Month-to-date'],['ytd','Year-to-date'],['season','This season']].map(([k,l]) => (
                  <button key={k} className={'btn ' + (preset === k ? 'active' : '')} onClick={() => setPresetRange(k)}>{l}</button>
                ))}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div><label className="field-label">From</label><input className="input" type="date" value={from} onChange={e => { setFrom(e.target.value); setPreset('custom') }}/></div>
              <div><label className="field-label">To</label><input className="input" type="date" value={to} onChange={e => { setTo(e.target.value); setPreset('custom') }}/></div>
            </div>

            <div>
              <label className="field-label">Dataset</label>
              <div className="col" style={{ gap: 6 }}>
                <RadioRow checked={dataset === 'transactions'} onChange={() => setDataset('transactions')} title="Transactions" sub="Every in / out / audit event in the range."/>
                <RadioRow checked={dataset === 'inventory-snapshot'} onChange={() => setDataset('inventory-snapshot')} title="Inventory snapshot" sub="Current on-hand + par per SKU, both ledgers. (Range ignored.)"/>
                <RadioRow checked={dataset === 'summary-by-item'} onChange={() => setDataset('summary-by-item')} title="Summary by item" sub="Rolled-up totals per SKU per ledger over the range. Includes Nimrod revenue at retail."/>
                <RadioRow checked={dataset === 'athlete-consumption'} onChange={() => setDataset('athlete-consumption')} title="Athlete consumption" sub="Team-only · tins distributed per athlete per SKU in the range."/>
              </div>
            </div>

            <div className="row" style={{ marginTop: 4 }}>
              <div className="spacer"/>
              <button className="btn primary lg" onClick={doExport} disabled={exporting}>
                {icons.download} {exporting ? 'Building…' : 'Download Excel (.xlsx)'}
              </button>
            </div>
          </div>
        </div>

        <div className="col" style={{ gap: 16 }}>
          <div className="card">
            <div className="card-head"><div className="card-title">Summary</div></div>
            <div className="card-body">
              <div className="row" style={{ gap: 16, flexWrap: 'wrap' }}>
                <div><div className="kpi-label">In range</div><div style={{ fontSize: 22, fontWeight: 600 }}>{filtered.length}</div><div className="dim" style={{ fontSize: 11 }}>transactions</div></div>
                <div><div className="kpi-label">Intake</div><div style={{ fontSize: 22, fontWeight: 600, color: 'var(--accent-text)' }}>{types.in}</div></div>
                <div><div className="kpi-label">Outtake</div><div style={{ fontSize: 22, fontWeight: 600, color: 'var(--danger)' }}>{types.out}</div></div>
                <div><div className="kpi-label">Audits</div><div style={{ fontSize: 22, fontWeight: 600, color: 'var(--info)' }}>{types.audit}</div></div>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-head">
              <div className="card-title">Preview</div>
              <div className="card-sub">First {Math.min(previewData.length - 1, 12)} rows</div>
            </div>
            <div className="card-body flush" style={{ maxHeight: 280, overflow: 'auto' }}>
              {previewData.length <= 1
                ? <div className="empty">No data in range.</div>
                : (
                  <table className="table" style={{ fontSize: 11 }}>
                    <thead>
                      <tr>{previewData[0].map((h, i) => <th key={i}>{h}</th>)}</tr>
                    </thead>
                    <tbody>
                      {previewData.slice(1).map((row, ri) => (
                        <tr key={ri}>{row.map((cell, ci) => <td key={ci} className="mono">{cell ?? ''}</td>)}</tr>
                      ))}
                    </tbody>
                  </table>
                )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
