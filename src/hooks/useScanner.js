import { useEffect, useRef } from 'react'

// USB barcode scanners act like keyboards: they type chars very rapidly then
// press Enter. This hook detects that pattern from outside any text input and
// calls onScan(code). It deliberately ignores input/textarea elements so it
// doesn't conflict with a visible scan field that captures chars naturally.
//
// To add camera scanning later, keep the same onScan callback and pass it
// to a <CameraScanner onScan={onScan}/> component alongside this hook.
const GAP_MS = 50   // max ms between scanner keystrokes
const MIN_LEN = 4   // ignore accidental short sequences

export function useScanner(onScan, { enabled = true } = {}) {
  const buf = useRef('')
  const lastTime = useRef(0)
  const cbRef = useRef(onScan)
  cbRef.current = onScan

  useEffect(() => {
    if (!enabled) return
    const handler = (e) => {
      if (
        e.target.tagName === 'INPUT' ||
        e.target.tagName === 'TEXTAREA' ||
        e.target.tagName === 'SELECT'
      ) return

      const now = Date.now()
      if (now - lastTime.current > GAP_MS) buf.current = ''
      lastTime.current = now

      if (e.key === 'Enter') {
        const code = buf.current.trim()
        buf.current = ''
        if (code.length >= MIN_LEN) cbRef.current?.(code)
      } else if (e.key.length === 1) {
        buf.current += e.key
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [enabled])
}
