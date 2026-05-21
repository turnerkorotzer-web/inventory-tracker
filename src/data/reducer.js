export function reducer(state, action) {
  const now = Date.now()
  const userId = state.currentUserId || (state.users && state.users[0] && state.users[0].id) || "u1"
  const mkId = () => "t" + now.toString(36) + Math.random().toString(36).slice(2, 6)
  const setLedgerQty = (items, sku, ledger, delta) => items.map(i => {
    if (i.sku !== sku) return i
    if (ledger === "nimrod") return { ...i, nimrodQty: Math.max(0, i.nimrodQty + delta) }
    if (ledger === "team")   return { ...i, teamQty:   Math.max(0, i.teamQty + delta) }
    return i
  })

  switch (action.type) {
    case "hydrate":      return action.state
    case "bulk-replace": return { ...state, ...action.payload }
    case "create": {
      if (state.items.some(i => i.sku === action.item.sku)) return state
      return { ...state, items: [action.item, ...state.items] }
    }
    case "in": {
      const it = state.items.find(i => i.sku === action.sku)
      if (!it) return state
      const items = setLedgerQty(state.items, action.sku, action.ledger, action.qty)
      const tx = {
        id: mkId(), time: now, ledger: action.ledger, type: "in",
        sku: it.sku, name: it.name, qty: action.qty,
        user: userId, note: action.note || "Intake",
      }
      return { ...state, items, transactions: [tx, ...state.transactions] }
    }
    case "out": {
      const it = state.items.find(i => i.sku === action.sku)
      if (!it) return state
      const items = setLedgerQty(state.items, action.sku, action.ledger, action.qty)
      const tx = {
        id: mkId(), time: now, ledger: action.ledger, type: "out",
        sku: it.sku, name: it.name, qty: action.qty,
        athlete: action.athlete || null,
        user: userId, note: action.note || (action.ledger === "team" ? "Distributed" : "Sold"),
      }
      return { ...state, items, transactions: [tx, ...state.transactions] }
    }
    case "audit": {
      const it = state.items.find(i => i.sku === action.sku)
      if (!it) return state
      const items = setLedgerQty(state.items, action.sku, action.ledger, action.adjust || 0)
      const tx = {
        id: mkId(), time: now, ledger: action.ledger, type: "audit",
        sku: it.sku, name: it.name, qty: action.adjust || 0,
        user: userId, note: action.note || "Audit reconciled",
      }
      return { ...state, items, transactions: [tx, ...state.transactions] }
    }
    case "user-add":    return { ...state, users: [...state.users, action.user] }
    case "user-update": return { ...state, users: state.users.map(u => u.id === action.user.id ? { ...u, ...action.user } : u) }
    case "user-remove": {
      if (action.id === state.currentUserId) return state
      return { ...state, users: state.users.filter(u => u.id !== action.id) }
    }
    case "user-set-current": {
      if (!state.users.find(u => u.id === action.id)) return state
      return { ...state, currentUserId: action.id }
    }
    case "athlete-add":    return { ...state, athletes: [...state.athletes, action.athlete] }
    case "athlete-update": return { ...state, athletes: state.athletes.map(a => a.id === action.athlete.id ? { ...a, ...action.athlete } : a) }
    case "athlete-remove": return { ...state, athletes: state.athletes.filter(a => a.id !== action.id) }
    default: return state
  }
}
