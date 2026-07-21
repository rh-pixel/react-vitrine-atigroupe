import { useState } from 'react'
import { Link } from 'react-router-dom'
import { fmtDate, fmtMoney, useApp, useUserName } from '../store/AppStore'
import { Card, Empty, StatusBadge } from '../components/ui'
import { CONTRACT_TYPES } from '../types'

/** File de validation (N+1 / juridique / direction) avec filtres avancés. */
export default function Validations() {
  const { db, currentUser } = useApp()
  const userName = useUserName()
  const [who, setWho] = useState('')
  const [type, setType] = useState('')
  const [period, setPeriod] = useState('')

  const pendingFor = db.contracts.filter((c) => {
    if (c.status !== 'en_validation') return false
    const step = [...c.validationSteps].sort((a, b) => a.order - b.order).find((s) => s.status === 'pending')
    if (!step) return false
    return step.validatorId === currentUser!.id || (step.role === currentUser!.role && !step.validatorId) || currentUser!.role === 'admin'
  })

  const history = db.contracts.filter((c) => c.validationSteps.some((s) => s.validatorId === currentUser!.id && s.status !== 'pending'))

  const rows = pendingFor.filter((c) =>
    (!who || c.createdBy === Number(who)) &&
    (!type || c.type === type) &&
    (!period || new Date(c.updatedAt) >= new Date(Date.now() - Number(period) * 864e5)),
  )

  const collaborators = [...new Set(pendingFor.map((c) => c.createdBy))].map((id2) => db.users.find((u) => u.id === id2)!).filter(Boolean)

  return (
    <>
      <div className="page-head">
        <div>
          <h1>File de validation</h1>
          <div className="sub">{rows.length} contrat(s) en attente de votre décision.</div>
        </div>
      </div>

      <div className="filters">
        <select value={who} onChange={(e) => setWho(e.target.value)}>
          <option value="">Tous les collaborateurs</option>
          {collaborators.map((u) => <option key={u.id} value={u.id}>{u.fullName}</option>)}
        </select>
        <select value={type} onChange={(e) => setType(e.target.value)}>
          <option value="">Tous les types</option>
          {CONTRACT_TYPES.map((t) => <option key={t}>{t}</option>)}
        </select>
        <select value={period} onChange={(e) => setPeriod(e.target.value)}>
          <option value="">Toute période</option>
          <option value="7">7 derniers jours</option>
          <option value="30">30 derniers jours</option>
          <option value="90">90 derniers jours</option>
        </select>
      </div>

      <Card title="En attente de validation">
        {rows.length === 0 ? (
          <Empty icon="🎉" text="Aucune validation en attente — tout est à jour." />
        ) : (
          <div className="table-wrap">
            <table className="tbl">
              <thead><tr><th>Référence</th><th>Contrat</th><th>Demandeur</th><th>Montant</th><th>Échéance</th><th>Étape en cours</th><th></th></tr></thead>
              <tbody>
                {rows.map((c) => {
                  const step = [...c.validationSteps].sort((a, b) => a.order - b.order).find((s) => s.status === 'pending')
                  return (
                    <tr key={c.id}>
                      <td>{c.reference}</td>
                      <td>
                        <div className="row-title">{c.title}</div>
                        <div className="row-sub">{c.type} · {c.entity}</div>
                      </td>
                      <td>{userName(c.createdBy)}</td>
                      <td>{fmtMoney(c.amount, c.currency)}</td>
                      <td>{fmtDate(c.endDate)}</td>
                      <td><span className="badge orange">{step?.label}</span></td>
                      <td><Link className="btn sm" to={`/contrats/${c.id}`}>Examiner →</Link></td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {history.length > 0 && (
        <div style={{ marginTop: 16 }}>
          <Card title="Mes décisions passées">
            <div className="table-wrap">
              <table className="tbl">
                <thead><tr><th>Référence</th><th>Contrat</th><th>Ma décision</th><th>Statut actuel</th><th></th></tr></thead>
                <tbody>
                  {history.slice(0, 10).map((c) => {
                    const mine = c.validationSteps.find((s) => s.validatorId === currentUser!.id && s.status !== 'pending')
                    return (
                      <tr key={c.id}>
                        <td>{c.reference}</td>
                        <td className="row-title">{c.title}</td>
                        <td>
                          {mine?.status === 'approved' && <span className="badge green">Approuvé</span>}
                          {mine?.status === 'rejected' && <span className="badge red">Rejeté</span>}
                          {mine?.status === 'changes_requested' && <span className="badge violet">Modifications demandées</span>}
                        </td>
                        <td><StatusBadge status={c.status} /></td>
                        <td><Link className="btn ghost sm" to={`/contrats/${c.id}`}>Voir</Link></td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}
    </>
  )
}
