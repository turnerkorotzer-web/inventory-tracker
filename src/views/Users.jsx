import { useState, useMemo, useRef, useEffect } from 'react'
import { icons, Avatar, Modal, useToast } from '../components/ui/index'

const USER_COLORS = ['blue', 'amber', 'purple', 'green']
const USER_ROLES = ['Admin', 'Manager', 'Coach', 'Armorer', 'Viewer']

function deriveInitials(name) {
  if (!name) return '?'
  if (name.includes(',')) {
    const [last, first] = name.split(',').map(s => s.trim())
    return ((first[0] || '') + (last[0] || '')).toUpperCase()
  }
  const parts = name.trim().split(/\s+/)
  return ((parts[0]?.[0] || '') + (parts[1]?.[0] || '')).toUpperCase()
}

function newUserId() {
  return 'u_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5)
}

function RoleCard({ role, note }) {
  return (
    <div style={{ padding: 10, border: '1px solid var(--border)', borderRadius: 6, background: 'var(--surface)' }}>
      <span className={'badge ' + (role === 'Admin' ? 'info' : '')} style={{ marginBottom: 6 }}>{role}</span>
      <div className="dim" style={{ fontSize: 12, marginTop: 6 }}>{note}</div>
    </div>
  )
}

function UserEditor({ user, onCancel, onSave }) {
  const [name, setName] = useState(user?.name || '')
  const [role, setRole] = useState(user?.role || 'Coach')
  const [color, setColor] = useState(user?.color || USER_COLORS[Math.floor(Math.random() * USER_COLORS.length)])
  const [active, setActive] = useState(user?.active !== false)
  const isNew = !user

  const save = () => {
    if (!name.trim()) return
    onSave({
      id: user?.id || newUserId(),
      name: name.trim(),
      initials: deriveInitials(name.trim()),
      role, color, active,
    })
  }

  return (
    <Modal title={isNew ? 'Add user' : 'Edit user'} onClose={onCancel} footer={
      <>
        <button className="btn ghost" onClick={onCancel}>Cancel</button>
        <button className="btn primary" onClick={save} disabled={!name.trim()}>{icons.check} {isNew ? 'Add user' : 'Save'}</button>
      </>
    }>
      <div style={{ display: 'flex', gap: 16, alignItems: 'center', marginBottom: 16 }}>
        <Avatar user={{ initials: deriveInitials(name) || '?', color }} size={56}/>
        <div className="dim" style={{ fontSize: 12 }}>
          Preview avatar — initials are derived from the name automatically.
        </div>
      </div>

      <label className="field-label">Full name</label>
      <input className="input lg" value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Maya Chen" autoFocus/>

      <div style={{ height: 12 }}/>
      <label className="field-label">Role</label>
      <select className="select" value={role} onChange={e => setRole(e.target.value)}>
        {USER_ROLES.map(r => <option key={r}>{r}</option>)}
      </select>

      <div style={{ height: 12 }}/>
      <label className="field-label">Avatar color</label>
      <div className="row" style={{ gap: 8 }}>
        {USER_COLORS.map(c => (
          <button key={c} onClick={() => setColor(c)} style={{
            width: 32, height: 32, borderRadius: 16,
            border: '2px solid ' + (color === c ? 'var(--text)' : 'transparent'),
            background: 'transparent', padding: 0, cursor: 'pointer',
          }} aria-label={c}>
            <div className={'avatar ' + c} style={{ width: 28, height: 28, fontSize: 11 }}>{deriveInitials(name) || '?'}</div>
          </button>
        ))}
      </div>

      <div style={{ height: 12 }}/>
      <label className="row" style={{ gap: 8, fontSize: 13, cursor: 'pointer' }}>
        <input type="checkbox" checked={active} onChange={e => setActive(e.target.checked)}/>
        Active <span className="dim" style={{ fontSize: 12 }}>· inactive users can't sign in</span>
      </label>
    </Modal>
  )
}

export function UsersView({ state, dispatch }) {
  const toast = useToast()
  const users = state.users
  const currentUser = users.find(u => u.id === state.currentUserId) || users[0]
  const isAdmin = currentUser?.role === 'Admin'

  const [editing, setEditing] = useState(null)
  const [search, setSearch] = useState('')

  const txCounts = useMemo(() => {
    const m = {}
    state.transactions.forEach(t => { m[t.user] = (m[t.user] || 0) + 1 })
    return m
  }, [state.transactions])

  const filtered = users.filter(u =>
    !search ||
    u.name.toLowerCase().includes(search.toLowerCase()) ||
    u.role.toLowerCase().includes(search.toLowerCase())
  )

  const switchTo = (u) => {
    if (u.id === currentUser.id) return
    dispatch({ type: 'user-set-current', id: u.id })
    toast({ title: 'Signed in as ' + u.name, msg: u.role })
  }

  const removeUser = (u) => {
    if (u.id === currentUser.id) {
      toast({ title: "Can't remove yourself", msg: 'Switch to another user first.', kind: 'danger' })
      return
    }
    const txCount = txCounts[u.id] || 0
    const msg = txCount > 0
      ? `${u.name} has ${txCount} transactions in the log. Their history will remain but the user record will be removed. Continue?`
      : `Remove ${u.name}?`
    if (!confirm(msg)) return
    dispatch({ type: 'user-remove', id: u.id })
    toast({ title: 'Removed ' + u.name })
  }

  return (
    <div className="page" style={{ maxWidth: 'none' }}>
      <div className="page-head">
        <div>
          <div className="row" style={{ marginBottom: 6 }}>
            <span className="dim" style={{ fontSize: 12 }}>Signed in as</span>
            <Avatar user={currentUser} size={18}/>
            <strong style={{ fontSize: 13 }}>{currentUser.name}</strong>
            <span className="badge">{currentUser.role}</span>
          </div>
          <h1 className="page-title">Users</h1>
          <div className="page-sub">{users.length} user{users.length === 1 ? '' : 's'} · staff and admins for this workspace</div>
        </div>
        <div className="row">
          {isAdmin
            ? <button className="btn primary" onClick={() => setEditing('new')}>{icons.plus} Add user</button>
            : <span className="badge warn"><span className="dot"/>Admin only — sign in as an Admin to add or edit users</span>}
        </div>
      </div>

      <div className="card">
        <div className="card-head" style={{ gap: 8 }}>
          <div style={{ position: 'relative', width: 260 }}>
            <div style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-3)' }}>{icons.search}</div>
            <input className="input" style={{ paddingLeft: 30 }} placeholder="Search users…" value={search} onChange={e => setSearch(e.target.value)}/>
          </div>
        </div>
        <div className="card-body flush">
          <table className="table">
            <thead>
              <tr>
                <th>User</th>
                <th>Role</th>
                <th>Status</th>
                <th className="num">Activity</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(u => {
                const isMe = u.id === currentUser.id
                return (
                  <tr key={u.id}>
                    <td>
                      <div className="row" style={{ gap: 10 }}>
                        <Avatar user={u} size={26}/>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            {u.name}
                            {isMe && <span className="badge ok" style={{ fontSize: 9 }}><span className="dot"/>You</span>}
                          </div>
                          <div className="dim mono" style={{ fontSize: 10 }}>{u.id}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className={'badge ' + (u.role === 'Admin' ? 'info' : '')}>{u.role}</span>
                    </td>
                    <td>
                      {u.active === false
                        ? <span className="badge"><span className="dot"/>Inactive</span>
                        : <span className="badge ok"><span className="dot"/>Active</span>}
                    </td>
                    <td className="num dim mono" style={{ fontSize: 12 }}>{txCounts[u.id] || 0}</td>
                    <td>
                      <div className="row" style={{ justifyContent: 'flex-end', gap: 4 }}>
                        {!isMe && <button className="btn sm ghost" onClick={() => switchTo(u)}>Sign in</button>}
                        {isAdmin && <button className="btn sm" onClick={() => setEditing(u)}>Edit</button>}
                        {isAdmin && !isMe && <button className="btn sm danger" onClick={() => removeUser(u)}>Remove</button>}
                      </div>
                    </td>
                  </tr>
                )
              })}
              {filtered.length === 0 && (
                <tr><td colSpan={5}><div className="empty"><div className="empty-title">No matches</div>Try clearing the search.</div></td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div style={{ height: 16 }}/>

      <div className="card">
        <div className="card-head">
          <div>
            <div className="card-title">Roles</div>
            <div className="card-sub">In this prototype roles are labels; in production they'd gate which actions a user can perform.</div>
          </div>
        </div>
        <div className="card-body" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 10 }}>
          <RoleCard role="Admin"   note="Manage users, settings, and all data."/>
          <RoleCard role="Manager" note="All inventory actions; cannot manage users."/>
          <RoleCard role="Coach"   note="Distribute to athletes, view inventory."/>
          <RoleCard role="Armorer" note="Receive shipments, audits, inventory."/>
          <RoleCard role="Viewer"  note="Read-only access to dashboards."/>
        </div>
      </div>

      {editing && (
        <UserEditor
          user={editing === 'new' ? null : editing}
          onCancel={() => setEditing(null)}
          onSave={(u) => {
            if (editing === 'new') {
              dispatch({ type: 'user-add', user: u })
              toast({ title: 'Added ' + u.name })
            } else {
              dispatch({ type: 'user-update', user: u })
              toast({ title: 'Updated ' + u.name })
            }
            setEditing(null)
          }}
        />
      )}
    </div>
  )
}

export function UserSwitcher({ users, currentUser, onSwitch }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    const onClick = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    window.addEventListener('mousedown', onClick)
    return () => window.removeEventListener('mousedown', onClick)
  }, [])

  return (
    <div ref={ref} style={{ position: 'relative', flex: 1, minWidth: 0 }}>
      <div onClick={() => setOpen(o => !o)} style={{
        display: 'flex', alignItems: 'center', gap: 8,
        cursor: 'pointer', padding: '4px 6px', margin: '-4px -6px',
        borderRadius: 4,
      }}
      onMouseEnter={e => e.currentTarget.style.background = 'var(--surface)'}
      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
      >
        <Avatar user={currentUser}/>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 12, fontWeight: 500, color: 'var(--text)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{currentUser.name}</div>
          <div className="dim" style={{ fontSize: 11 }}>{currentUser.role}</div>
        </div>
        <span style={{ color: 'var(--text-3)', transform: open ? 'rotate(90deg)' : 'rotate(-90deg)', transition: 'transform 0.12s' }}>{icons.chevron}</span>
      </div>
      {open && (
        <div style={{
          position: 'absolute', bottom: 'calc(100% + 6px)', left: 0, right: 0,
          background: 'var(--bg-elev)',
          border: '1px solid var(--border)',
          borderRadius: 6,
          boxShadow: 'var(--shadow-lg)',
          padding: 4,
          zIndex: 50,
          maxHeight: 280,
          overflow: 'auto',
        }}>
          <div style={{ padding: '6px 10px 4px', fontSize: 10, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Sign in as</div>
          {users.filter(u => u.active !== false).map(u => (
            <div key={u.id} onClick={() => { onSwitch(u.id); setOpen(false) }} style={{
              display: 'flex', alignItems: 'center', gap: 8,
              padding: '6px 8px', borderRadius: 4,
              cursor: 'pointer',
              background: u.id === currentUser.id ? 'var(--accent-soft)' : 'transparent',
            }}
            onMouseEnter={e => { if (u.id !== currentUser.id) e.currentTarget.style.background = 'var(--surface-hi)' }}
            onMouseLeave={e => { if (u.id !== currentUser.id) e.currentTarget.style.background = 'transparent' }}
            >
              <Avatar user={u} size={20}/>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 12, fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{u.name}</div>
                <div className="dim" style={{ fontSize: 10 }}>{u.role}</div>
              </div>
              {u.id === currentUser.id && <span style={{ color: 'var(--accent-text)' }}>{icons.check}</span>}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
