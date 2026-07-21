import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useApp, useUserName } from '../../store/AppStore'
import { Badge, Card, Empty } from '../../components/ui'

function download(name: string, content: string) {
  const blob = new Blob(['﻿' + content], { type: 'text/csv;charset=utf-8' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  a.click()
  URL.revokeObjectURL(a.href)
}

const ACTION_COLOR = (a: string) =>
  a.includes('REJET') || a.includes('SUPPRESSION') ? 'red'
    : a.includes('VALIDATION') || a.includes('ACTIVE') ? 'green'
      : a.includes('CONNEXION') || a.includes('INSCRIPTION') ? 'blue'
        : a.includes('CONFIG') || a.includes('WORKFLOW') ? 'violet'
          : 'gray'

/** Journal d'activité : traçabilité juridique et réglementaire + logs techniques. */
export default function Audit() {
  const { db } = useApp()
  const userName = useUserName()
  const [q, setQ] = useState('')
  const [action, setAction] = useState('')

  const actions = [...new Set(db.auditLogs.map((l) => l.action))].sort()
  const rows = db.auditLogs.filter((l) =>
    (!action || l.action === action) &&
    (!q || `${l.details} ${userName(l.userId)}`.toLowerCase().includes(q.toLowerCase())),
  )

  const exportCsv = () => {
    const head = 'date;utilisateur;action;details;contrat'
    const lines = rows.map((l) => [new Date(l.createdAt).toLocaleString('fr-FR'), userName(l.userId), l.action, `"${l.details.replaceAll('"', "'")}"`, l.contractId ?? ''].join(';'))
    download(`journal_audit_${new Date().toISOString().slice(0, 10)}.csv`, [head, ...lines].join('\n'))
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Logs & audit</h1>
          <div className="sub">Journal complet des actions : connexions, modifications, validations, exports. Conservation légale.</div>
        </div>
        <button className="btn ghost" onClick={exportCsv}>⬇ Exporter le journal (CSV)</button>
      </div>

      <div className="filters">
        <input placeholder="🔍 Détails, utilisateur…" value={q} onChange={(e) => setQ(e.target.value)} style={{ minWidth: 240 }} />
        <select value={action} onChange={(e) => setAction(e.target.value)}>
          <option value="">Toutes les actions</option>
          {actions.map((a) => <option key={a}>{a}</option>)}
        </select>
      </div>

      <Card>
        {rows.length === 0 ? (
          <Empty icon="🧾" text="Aucune entrée dans le journal." />
        ) : (
          <div className="table-wrap">
            <table className="tbl">
              <thead><tr><th>Horodatage</th><th>Utilisateur</th><th>Action</th><th>Détails</th><th>Contrat</th></tr></thead>
              <tbody>
                {rows.slice(0, 100).map((l) => (
                  <tr key={l.id}>
                    <td style={{ whiteSpace: 'nowrap' }}>{new Date(l.createdAt).toLocaleString('fr-FR')}</td>
                    <td>{userName(l.userId)}</td>
                    <td><Badge color={ACTION_COLOR(l.action)}>{l.action.replaceAll('_', ' ')}</Badge></td>
                    <td style={{ maxWidth: 440 }}>{l.details}</td>
                    <td>{l.contractId ? <Link to={`/contrats/${l.contractId}`}>#{l.contractId}</Link> : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  )
}
