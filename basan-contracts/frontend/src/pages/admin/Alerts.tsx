import { daysUntil, useApp } from '../../store/AppStore'
import { Badge, Card } from '../../components/ui'
import { Link } from 'react-router-dom'

/** Paramétrage des alertes automatiques d'échéance (J-90 → J-7) + aperçu des contrats concernés. */
export default function Alerts() {
  const { db, saveAlertSetting } = useApp()

  const watched = db.contracts
    .filter((c) => ['actif', 'signe', 'valide'].includes(c.status))
    .map((c) => ({ c, d: daysUntil(c.endDate) }))
    .filter((x) => x.d <= 90)
    .sort((a, b) => a.d - b.d)

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Alertes automatiques</h1>
          <div className="sub">Notifications proactives sur les échéances contractuelles (renouvellement, résiliation, obligations).</div>
        </div>
      </div>

      <div className="grid cols-2">
        <Card title="Paliers d'alerte">
          <div className="table-wrap">
            <table className="tbl">
              <thead><tr><th>Alerte</th><th>Délai</th><th>Canal</th><th>État</th><th></th></tr></thead>
              <tbody>
                {db.alertSettings.map((a) => (
                  <tr key={a.id}>
                    <td className="row-title">{a.name}</td>
                    <td><Badge color="blue">J-{a.daysBefore}</Badge></td>
                    <td>
                      <select
                        value={a.channel}
                        onChange={(e) => saveAlertSetting({ ...a, channel: e.target.value as typeof a.channel })}
                        style={{ padding: '5px 8px', border: '1px solid var(--border)', borderRadius: 6 }}>
                        <option value="email">Email</option>
                        <option value="inapp">In-app</option>
                        <option value="both">Email + in-app</option>
                      </select>
                    </td>
                    <td>{a.active ? <Badge color="green">Active</Badge> : <Badge color="gray">Inactive</Badge>}</td>
                    <td>
                      <button className="btn ghost sm" onClick={() => saveAlertSetting({ ...a, active: !a.active })}>
                        {a.active ? '⏸ Désactiver' : '▶ Activer'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="alert info" style={{ marginTop: 14, marginBottom: 0 }}>
            📧 Les emails sont envoyés depuis <b>{db.settings.emailExpediteur}</b> par le planificateur serveur (tâche quotidienne).
          </div>
        </Card>

        <Card title={`Contrats sous surveillance (${watched.length})`}>
          {watched.map(({ c, d }) => (
            <div key={c.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
              <div>
                <Link to={`/contrats/${c.id}`} style={{ fontWeight: 600 }}>{c.title}</Link>
                <div className="row-sub">{c.reference} · échéance {c.endDate}</div>
              </div>
              <Badge color={d < 0 ? 'red' : d <= 15 ? 'red' : d <= 30 ? 'orange' : 'blue'}>
                {d < 0 ? `Dépassée (${-d} j)` : `J-${d}`}
              </Badge>
            </div>
          ))}
          {watched.length === 0 && <div className="empty">Aucune échéance sous 90 jours.</div>}
        </Card>
      </div>
    </>
  )
}
