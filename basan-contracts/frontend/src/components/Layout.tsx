import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useApp } from '../store/AppStore'
import { ROLE_LABELS } from '../types'

interface NavItem { to: string; icon: string; label: string }

function navFor(role: string): { title: string; items: NavItem[] }[] {
  const common: NavItem[] = [
    { to: '/', icon: '📊', label: 'Tableau de bord' },
    { to: '/contrats', icon: '📁', label: 'Mes contrats' },
  ]
  const groups: { title: string; items: NavItem[] }[] = []

  if (role === 'client') {
    groups.push({
      title: 'Général',
      items: [
        ...common,
        { to: '/contrats/nouveau', icon: '✏️', label: 'Créer un contrat' },
        { to: '/contrats/depot', icon: '📤', label: 'Déposer un contrat' },
        { to: '/recherche', icon: '🔍', label: 'Recherche avancée' },
      ],
    })
  }
  if (role === 'n1') {
    groups.push({
      title: 'Général',
      items: [
        ...common,
        { to: '/validations', icon: '✅', label: 'Validations' },
        { to: '/recherche', icon: '🔍', label: 'Recherche avancée' },
        { to: '/rapports', icon: '📈', label: 'Rapports & statistiques' },
      ],
    })
  }
  if (role === 'juridique') {
    groups.push({
      title: 'Général',
      items: [
        ...common,
        { to: '/contrats/nouveau', icon: '✏️', label: 'Créer un contrat' },
        { to: '/scan', icon: '📷', label: 'Numériser (scan)' },
        { to: '/recherche', icon: '🔍', label: 'Recherche avancée' },
      ],
    })
    groups.push({
      title: 'Juridique',
      items: [
        { to: '/bibliotheque', icon: '📚', label: 'Bibliothèque' },
        { to: '/calendrier', icon: '📅', label: 'Calendrier des échéances' },
        { to: '/validations', icon: '✅', label: 'Validations' },
        { to: '/rapports', icon: '📈', label: 'Rapports & statistiques' },
      ],
    })
  }
  if (role === 'admin') {
    groups.push({
      title: 'Général',
      items: [
        ...common,
        { to: '/recherche', icon: '🔍', label: 'Recherche avancée' },
        { to: '/rapports', icon: '📈', label: 'Rapports & statistiques' },
        { to: '/calendrier', icon: '📅', label: 'Calendrier des échéances' },
        { to: '/bibliotheque', icon: '📚', label: 'Bibliothèque' },
      ],
    })
    groups.push({
      title: 'Administration',
      items: [
        { to: '/admin/utilisateurs', icon: '👥', label: 'Utilisateurs' },
        { to: '/admin/workflows', icon: '🔀', label: 'Workflows de validation' },
        { to: '/admin/alertes', icon: '🔔', label: 'Alertes automatiques' },
        { to: '/admin/import-export', icon: '🔁', label: 'Import / Export' },
        { to: '/admin/audit', icon: '🧾', label: 'Logs & audit' },
        { to: '/admin/configuration', icon: '⚙️', label: 'Configuration' },
      ],
    })
  }
  return groups
}

export default function Layout() {
  const { currentUser, db, logout, markNotificationRead, markAllNotificationsRead } = useApp()
  const navigate = useNavigate()
  const [notifOpen, setNotifOpen] = useState(false)
  const [query, setQuery] = useState('')

  if (!currentUser) return null
  const myNotifs = db.notifications.filter((n) => n.userId === currentUser.id)
  const unread = myNotifs.filter((n) => !n.read).length
  const initials = currentUser.fullName.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase()

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-logo">B</div>
          <div>
            <b>Groupe BASAN</b>
            <small>Contrats juridiques</small>
          </div>
        </div>
        {navFor(currentUser.role).map((g) => (
          <nav className="nav-group" key={g.title}>
            <div className="nav-title">{g.title}</div>
            {g.items.map((it) => (
              <NavLink key={it.to} to={it.to} end={it.to === '/' || it.to === '/contrats'}
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                <span className="ico">{it.icon}</span> {it.label}
              </NavLink>
            ))}
          </nav>
        ))}
        <div className="sidebar-footer">
          Connecté en tant que<br />
          <b style={{ color: '#e2e8f0' }}>{ROLE_LABELS[currentUser.role]}</b>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <div className="search-box">
            <span className="ico">🔍</span>
            <input
              placeholder="Rechercher un contrat, une partie, une référence…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && query.trim()) {
                  navigate(`/recherche?q=${encodeURIComponent(query.trim())}`)
                  setQuery('')
                }
              }}
            />
          </div>
          <div className="spacer" />
          <div style={{ position: 'relative' }}>
            <button className="bell" onClick={() => setNotifOpen((o) => !o)} aria-label="Notifications">
              🔔{unread > 0 && <span className="dot">{unread}</span>}
            </button>
            {notifOpen && (
              <div className="card" style={{ position: 'absolute', right: 0, top: 46, width: 360, zIndex: 50, maxHeight: 420, overflowY: 'auto' }}>
                <div className="card-head">
                  <h3>Notifications</h3>
                  <button className="btn ghost sm" onClick={markAllNotificationsRead}>Tout marquer lu</button>
                </div>
                {myNotifs.length === 0 && <div className="empty" style={{ padding: 24 }}>Aucune notification</div>}
                {myNotifs.slice(0, 12).map((n) => (
                  <div key={n.id} className={`notif-item ${n.read ? '' : 'unread'}`}
                    onClick={() => {
                      markNotificationRead(n.id)
                      setNotifOpen(false)
                      if (n.contractId) navigate(`/contrats/${n.contractId}`)
                    }}>
                    <div className="n-ico">{{ echeance: '⏰', validation: '✅', compte: '👤', info: 'ℹ️' }[n.type]}</div>
                    <div>
                      <b>{n.title}</b>
                      <p>{n.message}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="user-chip" onClick={() => { logout(); navigate('/login') }} title="Se déconnecter">
            <div className="avatar">{initials}</div>
            <div className="who">
              <b>{currentUser.fullName}</b>
              <small>{currentUser.entity} · Déconnexion ↩</small>
            </div>
          </div>
        </header>
        <main className="content" onClick={() => notifOpen && setNotifOpen(false)}>
          <Outlet />
        </main>
      </div>
    </div>
  )
}
