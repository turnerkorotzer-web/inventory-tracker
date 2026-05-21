import { useState, useEffect, useRef, useCallback, createContext, useContext } from 'react'
import { icons } from './icons'
import { LEDGER_LABELS, stockLevel } from '../../data/index'

export { icons }

export function Avatar({ user, size = 22 }) {
  if (!user) return null
  const initials = user.initials || (user.short ? user.short.split(" ").map(p => p[0]).join("") : "?")
  return (
    <div className={"avatar " + user.color} style={{ width: size, height: size, fontSize: size < 22 ? 9 : 10 }}>
      {initials}
    </div>
  )
}

export function StockBadge({ item, ledger }) {
  const lvl = stockLevel(item, ledger || "nimrod")
  if (lvl === "out") return <span className="badge err"><span className="dot"/>Out</span>
  if (lvl === "low") return <span className="badge warn"><span className="dot"/>Low</span>
  if (lvl === "mid") return <span className="badge info"><span className="dot"/>Mid</span>
  return <span className="badge ok"><span className="dot"/>OK</span>
}

export function LedgerPill({ ledger }) {
  const info = LEDGER_LABELS[ledger]
  if (!info) return null
  return (
    <span className="ledger-pill">
      <span className="ldot" style={{ background: info.accent }}/>
      {info.label}
    </span>
  )
}

export function LedgerSwitch({ value, onChange, counts }) {
  return (
    <div className="ledger-switch">
      {["nimrod", "team", "all"].map(k => {
        const info = LEDGER_LABELS[k]
        return (
          <button key={k} className={value === k ? "active" : ""} onClick={() => onChange(k)} title={info.sub}>
            <span className="ldot" style={{ background: info.accent }}/>
            {info.label}
            {counts && counts[k] !== undefined && (
              <span style={{ color: "var(--text-3)", fontVariantNumeric: "tabular-nums", marginLeft: 2 }}>{counts[k]}</span>
            )}
          </button>
        )
      })}
    </div>
  )
}

const ToastCtx = createContext(null)

export function ToastHost({ children }) {
  const [toasts, setToasts] = useState([])
  const push = useCallback((t) => {
    const id = Math.random().toString(36).slice(2)
    setToasts(ts => [...ts, { id, ...t }])
    setTimeout(() => setToasts(ts => ts.filter(x => x.id !== id)), t.duration || 3500)
  }, [])
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="toast-wrap">
        {toasts.map(t => (
          <div key={t.id} className={"toast " + (t.kind || "")}>
            <div className="toast-title">{t.title}</div>
            {t.msg && <div className="toast-msg">{t.msg}</div>}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  )
}

export function useToast() { return useContext(ToastCtx) }

export function Modal({ title, onClose, children, footer, size }) {
  useEffect(() => {
    const h = (e) => { if (e.key === "Escape") onClose && onClose() }
    window.addEventListener("keydown", h)
    return () => window.removeEventListener("keydown", h)
  }, [onClose])
  return (
    <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose && onClose() }}>
      <div className={"modal " + (size === "lg" ? "lg" : "")}>
        <div className="modal-head">
          <div className="modal-title">{title}</div>
          <button className="btn ghost sm" onClick={onClose} aria-label="Close">{icons.x}</button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  )
}

export function CameraScanner({ onScan, onClose, itemsSeed, externalApi }) {
  const [status, setStatus] = useState("loading")
  const [error, setError] = useState("")
  const [last, setLast] = useState(null)
  const scannerRef = useRef(null)
  const startedRef = useRef(false)
  const SCAN_REGION_ID = "__inv_scanner_region"

  useEffect(() => {
    let cancelled = false
    const loadH5Q = () => {
      if (window.Html5Qrcode) return Promise.resolve(window.Html5Qrcode)
      return new Promise((resolve, reject) => {
        const s = document.createElement("script")
        s.src = "https://unpkg.com/html5-qrcode@2.3.8/html5-qrcode.min.js"
        s.onload  = () => resolve(window.Html5Qrcode)
        s.onerror = () => reject(new Error("Failed to load scanner"))
        document.head.appendChild(s)
      })
    }
    ;(async () => {
      try {
        const Html5Qrcode = await loadH5Q()
        if (cancelled) return
        await new Promise(r => setTimeout(r, 30))
        if (cancelled || !document.getElementById(SCAN_REGION_ID)) return
        const scanner = new Html5Qrcode(SCAN_REGION_ID, false)
        scannerRef.current = scanner
        startedRef.current = false
        const cfg = {
          fps: 10,
          qrbox: (vw, vh) => ({ width: Math.floor(Math.min(vw, vh) * 0.75), height: Math.floor(Math.min(vw, vh) * 0.45) }),
          aspectRatio: window.innerHeight > window.innerWidth ? 0.75 : 1.33,
        }
        await scanner.start(
          { facingMode: { ideal: "environment" } }, cfg,
          (decoded) => {
            const now = Date.now()
            if (last && last.code === decoded && now - last.time < 1500) return
            setLast({ code: decoded, time: now })
            if (navigator.vibrate) navigator.vibrate(60)
            scanner.stop().then(() => onScan(decoded)).catch(() => onScan(decoded))
          },
          () => {}
        )
        startedRef.current = true
        if (!cancelled) setStatus("active")
      } catch (e) {
        if (cancelled) return
        setError((e && (e.message || e.toString())) || "Camera unavailable")
        setStatus("error")
      }
    })()
    return () => {
      cancelled = true
      const scanner = scannerRef.current
      if (scanner && startedRef.current) {
        scanner.stop().catch(() => {}).then(() => { try { scanner.clear() } catch (e) {} })
      }
    }
  }, [])

  const demoScan = () => {
    const pool = [...(itemsSeed || []).map(i => i.sku), ...Object.keys(externalApi || {})]
    const code = pool[Math.floor(Math.random() * pool.length)]
    onScan(code)
  }

  return (
    <div className="camera-overlay" onClick={(e) => { if (e.target === e.currentTarget) onClose && onClose() }}>
      <div className="camera-sheet">
        <div className="camera-head">
          <div className="row" style={{ gap: 8 }}>
            <span className="scan-indicator"><span className="scan-dot"/>Camera scanner</span>
          </div>
          <button className="btn ghost sm" onClick={onClose} aria-label="Close">{icons.x}</button>
        </div>
        <div className="camera-stage">
          <div id={SCAN_REGION_ID} className="camera-video"/>
          {status === "loading" && (
            <div className="camera-state">
              <div className="spinner"/>
              <div style={{ marginTop: 10 }}>Loading camera…</div>
            </div>
          )}
          {status === "error" && (
            <div className="camera-state">
              <div style={{ color: "var(--danger)", fontWeight: 600, marginBottom: 4 }}>Camera unavailable</div>
              <div className="dim" style={{ fontSize: 12, maxWidth: 280, textAlign: "center" }}>
                {error.length < 140 ? error : "Browser blocked camera access."}
              </div>
              <button className="btn primary" style={{ marginTop: 14 }} onClick={demoScan}>
                {icons.barcode} Use demo scan
              </button>
            </div>
          )}
          {status === "active" && (
            <>
              <div className="camera-frame">
                <div className="cf tl"/><div className="cf tr"/><div className="cf bl"/><div className="cf br"/>
              </div>
              <div className="camera-hint">Point at a UPC / EAN barcode</div>
            </>
          )}
        </div>
        <div className="camera-foot">
          <button className="btn ghost" onClick={onClose}>Cancel</button>
          <div className="spacer"/>
          <button className="btn" onClick={demoScan}>{icons.barcode} Demo scan</button>
        </div>
      </div>
    </div>
  )
}

export function ScannerInput({ onScan, placeholder = "Scan UPC or enter SKU…", autoFocus = true, lg = true, itemsSeed, externalApi }) {
  const [val, setVal] = useState("")
  const [showCam, setShowCam] = useState(false)
  const ref = useRef(null)
  const lastKeyTime = useRef(0)
  const buffer = useRef("")

  useEffect(() => { if (autoFocus && ref.current) ref.current.focus() }, [autoFocus])

  useEffect(() => {
    const onKey = (e) => {
      if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return
      const now = Date.now()
      if (now - lastKeyTime.current > 80) buffer.current = ""
      lastKeyTime.current = now
      if (e.key === "Enter") {
        if (buffer.current.length >= 6) { onScan && onScan(buffer.current); buffer.current = "" }
      } else if (/^[0-9A-Za-z._-]$/.test(e.key)) {
        buffer.current += e.key
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [onScan])

  const submit = () => {
    const v = val.trim()
    if (v.length >= 3) { onScan && onScan(v); setVal("") }
  }

  const cameraResult = (code) => {
    setShowCam(false)
    setVal(code)
    setTimeout(() => { onScan && onScan(code); setVal("") }, 80)
  }

  return (
    <>
      <div className="row scanner-row" style={{ gap: 8 }}>
        <div style={{ position: "relative", flex: 1 }}>
          <div style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "var(--text-3)" }}>
            {icons.barcode}
          </div>
          <input ref={ref} className={lg ? "input xl" : "input mono"}
            style={{ paddingLeft: lg ? 40 : 32 }}
            placeholder={placeholder} value={val}
            onChange={e => setVal(e.target.value)}
            onKeyDown={e => { if (e.key === "Enter") submit() }}
            spellCheck={false} autoComplete="off"/>
        </div>
        <button className={"btn " + (lg ? "lg" : "")} onClick={() => setShowCam(true)} title="Use camera scanner">{icons.cam} Camera</button>
        <button className={"btn primary " + (lg ? "lg" : "")} onClick={submit} disabled={!val.trim()}>Scan</button>
      </div>
      {showCam && <CameraScanner onScan={cameraResult} onClose={() => setShowCam(false)} itemsSeed={itemsSeed} externalApi={externalApi}/>}
    </>
  )
}
