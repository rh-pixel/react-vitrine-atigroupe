import { useNavigate } from 'react-router-dom'
import { useApp } from '../store/AppStore'
import { Card, Empty } from '../components/ui'

/** Centre de notifications in-app. */
export default function Notifications() {
  const { db, currentUser, markNotificationRead, markAllNotificationsRead } = useApp()
  const navigate = useNavigate()
  const mine = db.notifications.filter((n) => n.userId === currentUser!.id)

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Centre de notifications</h1>
          <div className="sub">{mine.filter((n) => !n.read).length} notification(s) non lue(s).</div>
        </div>
        <button className="btn ghost" onClick={markAllNotificationsRead}>Tout marquer comme lu</button>
      </div>
      <Card>
        {mine.length === 0 && <Empty icon="🔔" text="Aucune notification." />}
        {mine.map((n) => (
          <div key={n.id} className={`notif-item ${n.read ? '' : 'unread'}`}
            onClick={() => { markNotificationRead(n.id); if (n.contractId) navigate(`/contrats/${n.contractId}`) }}>
            <div className="n-ico">{{ echeance: '⏰', validation: '✅', compte: '👤', info: 'ℹ️' }[n.type]}</div>
            <div style={{ flex: 1 }}>
              <b>{n.title}</b>
              <p>{n.message}</p>
            </div>
            <small style={{ color: 'var(--muted)' }}>{new Date(n.createdAt).toLocaleString('fr-FR')}</small>
          </div>
        ))}
      </Card>
    </>
  )
}
