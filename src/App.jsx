import { useState, useEffect, useReducer, useRef } from 'react'
import { reducer } from './data/reducer'
import { ITEMS_SEED, seedTransactions, TEAM, ATHLETES, stockLevel } from './data/index'
import { loadState, saveState } from './data/db'
import { icons, ToastHost, LedgerSwitch } from './components/ui/index'
import { Dashboard } from './views/Dashboard'
import { Inventory } from './views/Inventory'
import { ItemDetail } from './views/ItemDetail'
import { ActivityLog } from './views/ActivityLog'
import { AthletesView } from './views/Athletes'
import { AnalyticsView } from './views/Analytics'
import { AddView } from './views/Intake'
import { OuttakeView } from './views/Outtake'
import { AuditView } from './views/Audit'
import { ExportView } from './views/Export'
import { UsersView, UserSwitcher } from './views/Users'
import { SettingsView } from './views/Settings'

function Sidebar({ route, navigate, items, ledger, users, currentUser, onSwitchUser }) {
  const lowCount = items.filter(i => {
    if (ledger === 'all') return stockLevel(i, 'nimrod') === 'low' || stockLevel(i, 'nimrod') === 'out' || stockLevel(i, 'team') === 'low' || stockLevel(i, 'team') === 'out'
    const l = stockLevel(i, ledger)
    return l === 'low' || l === 'out'
  }).length

  const groups = [
    { title: 'Workspace', items: [
      { id: 'dashboard', icon: icons.dashboard, label: 'Overview' },
      { id: 'inventory', icon: icons.list,      label: 'Inventory', badge: items.length },
      { id: 'analytics', icon: icons.trend,     label: 'Analytics' },
      { id: 'athletes',  icon: icons.users,     label: 'Team' },
      { id: 'activity',  icon: icons.activity,  label: 'Activity log' },
    ]},
    { title: 'Actions', items: [
      { id: 'add',     icon: icons.in,        label: 'Intake',  kbd: 'R' },
      { id: 'outtake', icon: icons.out,       label: 'Outtake', kbd: 'O' },
      { id: 'audit',   icon: icons.clipboard, label: 'Audit',   kbd: 'U' },
    ]},
    { title: 'Data', items: [
      { id: 'export',   icon: icons.download, label: 'Export' },
      { id: 'users',    icon: icons.user,     label: 'Users',   badge: users.length },
      { id: 'settings', icon: icons.settings, label: 'Settings' },
    ]},
  ]

  return (
    <aside className="sidebar">
      <div className="sidebar-head">
        <div className="brand-mark">{icons.target}</div>
        <div>
          <div className="brand-name">Inventory Tracker</div>
          <div className="brand-sub">Nimrod · Team</div>
        </div>
      </div>
      {groups.map(g => (
        <div key={g.title} className="nav-section">
          <div className="nav-section-title">{g.title}</div>
          {g.items.map(it => (
            <div key={it.id}
              className={'nav-item ' + (route === it.id || (route === 'detail' && it.id === 'inventory') ? 'active' : '')}
              onClick={() => navigate(it.id)}>
              <span className="nav-icon">{it.icon}</span>
              <span>{it.label}</span>
              {it.badge !== undefined && <span className="nav-badge">{it.badge}</span>}
              {it.id === 'inventory' && lowCount > 0 && route !== 'inventory' && (
                <span className="nav-badge warn">{lowCount}</span>
              )}
              {it.kbd && <span className="nav-kbd">{it.kbd}</span>}
            </div>
          ))}
        </div>
      ))}
      <div className="sidebar-foot">
        <UserSwitcher users={users} currentUser={currentUser} onSwitch={onSwitchUser}/>
      </div>
    </aside>
  )
}

function TopBar({ route, navigate, params, items, ledger, setLedger }) {
  const titles = {
    dashboard: 'Overview',
    inventory: 'Inventory',
    detail: items.find(i => i.sku === params?.sku)?.name || 'Item',
    athletes:  'Team',
    analytics: 'Analytics',
    add: 'Intake',
    outtake: 'Outtake',
    audit: 'Audit',
    activity: 'Activity log',
    export: 'Export',
    users: 'Users',
    settings: 'Settings',
  }

  const counts = {
    nimrod: items.reduce((s, i) => s + i.nimrodQty, 0),
    team:   items.reduce((s, i) => s + i.teamQty, 0),
  }
  counts.all = counts.nimrod + counts.team

  const showLedger = !['add', 'outtake', 'audit'].includes(route)

  return (
    <div className="topbar">
      <div className="crumbs">
        <span style={{ cursor: 'pointer' }} onClick={() => navigate('dashboard')}>
          {route === 'detail'
            ? <span onClick={e => { e.stopPropagation(); navigate('inventory') }}>Inventory</span>
            : 'Workspace'}
        </span>
        <span className="sep">›</span>
        <span className="cur">{titles[route] || ''}</span>
      </div>
      <div className="topbar-actions">
        {showLedger && <LedgerSwitch value={ledger} onChange={setLedger} counts={counts}/>}
        <button className="btn" onClick={() => navigate('outtake')}>{icons.out} Outtake <span className="kbd">O</span></button>
        <button className="btn" onClick={() => navigate('audit')}>{icons.clipboard} Audit <span className="kbd">U</span></button>
        <button className="btn primary" onClick={() => navigate('add')}>{icons.in} Intake <span className="kbd">R</span></button>
      </div>
    </div>
  )
}

export function App() {
  const [state, dispatch] = useReducer(reducer, null, () => ({
    items: ITEMS_SEED.map(i => ({ ...i })),
    transactions: seedTransactions(),
    users: TEAM.slice(),
    currentUserId: TEAM[0].id,
    athletes: ATHLETES.slice(),
  }))

  const [route, setRoute] = useState('dashboard')
  const [params, setParams] = useState({})
  const [ledger, setLedger] = useState('all')
  const [hydrated, setHydrated] = useState(false)
  const [lastSaved, setLastSaved] = useState(null)
  const [theme, setThemeState] = useState(() => localStorage.getItem('theme') || 'dark')
  const [density, setDensityState] = useState(() => localStorage.getItem('density') || 'compact')

  const setTheme = (v) => { setThemeState(v); localStorage.setItem('theme', v) }
  const setDensity = (v) => { setDensityState(v); localStorage.setItem('density', v) }

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
  }, [theme])

  useEffect(() => {
    document.documentElement.setAttribute('data-density', density)
  }, [density])

  useEffect(() => {
    loadState().then(saved => {
      if (saved?.items && saved?.transactions) {
        dispatch({ type: 'hydrate', state: {
          items: saved.items,
          transactions: saved.transactions,
          users: saved.users || TEAM.slice(),
          currentUserId: saved.currentUserId || TEAM[0].id,
          athletes: saved.athletes || ATHLETES.slice(),
        }})
      }
      setHydrated(true)
    })
  }, [])

  const saveTimer = useRef(null)
  useEffect(() => {
    if (!hydrated) return
    clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(() => {
      saveState(state).then(() => setLastSaved(Date.now()))
    }, 300)
  }, [state, hydrated])

  const navigate = (r, p) => { setRoute(r); setParams(p || {}); window.scrollTo(0, 0) }

  useEffect(() => {
    const onKey = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') return
      if (e.key === 'r') navigate('add')
      else if (e.key === 'o') navigate('outtake')
      else if (e.key === 'u') navigate('audit')
      else if (e.key === 'g') navigate('dashboard')
      else if (e.key === 'i') navigate('inventory')
      else if (e.key === 'l') navigate('activity')
      else if (e.key === 'e') navigate('export')
      else if (e.key === '1') setLedger('nimrod')
      else if (e.key === '2') setLedger('team')
      else if (e.key === '3') setLedger('all')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const currentUser = state.users.find(u => u.id === state.currentUserId) || state.users[0]
  const detailItem = state.items.find(i => i.sku === params.sku)

  let view = null
  if (route === 'dashboard') view = <Dashboard items={state.items} transactions={state.transactions} ledger={ledger} navigate={navigate} users={state.users} athletes={state.athletes}/>
  else if (route === 'inventory') view = <Inventory items={state.items} ledger={ledger} navigate={navigate} params={params}/>
  else if (route === 'detail') view = <ItemDetail item={detailItem} transactions={state.transactions} ledger={ledger} navigate={navigate} dispatch={dispatch} users={state.users} athletes={state.athletes}/>
  else if (route === 'athletes') view = <AthletesView transactions={state.transactions} items={state.items} navigate={navigate} athletes={state.athletes}/>
  else if (route === 'analytics') view = <AnalyticsView transactions={state.transactions} items={state.items} ledger={ledger} navigate={navigate}/>
  else if (route === 'add') view = <AddView items={state.items} ledger={ledger} navigate={navigate} dispatch={dispatch} params={params} users={state.users} currentUser={currentUser}/>
  else if (route === 'outtake') view = <OuttakeView items={state.items} ledger={ledger} navigate={navigate} dispatch={dispatch} params={params} athletes={state.athletes}/>
  else if (route === 'audit') view = <AuditView items={state.items} ledger={ledger} navigate={navigate} dispatch={dispatch} currentUser={currentUser}/>
  else if (route === 'activity') view = <ActivityLog transactions={state.transactions} items={state.items} ledger={ledger} navigate={navigate} params={params} users={state.users} athletes={state.athletes}/>
  else if (route === 'export') view = <ExportView transactions={state.transactions} items={state.items} ledger={ledger} users={state.users} athletes={state.athletes}/>
  else if (route === 'users') view = <UsersView state={state} dispatch={dispatch} navigate={navigate}/>
  else if (route === 'settings') view = <SettingsView state={state} dispatch={dispatch} hydrated={hydrated} lastSaved={lastSaved} navigate={navigate} theme={theme} density={density} setTheme={setTheme} setDensity={setDensity}/>

  return (
    <ToastHost>
      <div className="app">
        <Sidebar
          route={route}
          navigate={navigate}
          items={state.items}
          ledger={ledger}
          users={state.users}
          currentUser={currentUser}
          onSwitchUser={(id) => dispatch({ type: 'user-set-current', id })}
        />
        <div className="main">
          <TopBar route={route} navigate={navigate} params={params} items={state.items} ledger={ledger} setLedger={setLedger}/>
          <div className="content">{view}</div>
        </div>
      </div>
    </ToastHost>
  )
}
