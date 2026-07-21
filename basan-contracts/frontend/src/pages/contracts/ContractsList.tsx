import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { fmtDate, fmtMoney, useApp, useUserName } from '../../store/AppStore'
import { Card, Empty, StatusBadge } from '../../components/ui'
import { CONTRACT_TYPES, ENTITIES, STATUS_LABELS } from '../../types'
import type { ContractStatus } from '../../types'

function downloadFile(name: string, content: string, mime = 'text/plain') {
  const blob = new Blob(['﻿' + content], { type: `${mime};charset=utf-8` })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  a.click()
  URL.revokeObjectURL(a.href)
}

export default function ContractsList() {
  const { db, currentUser } = useApp()
  const userName = useUserName()
  const [params] = useSearchParams()
  const [status, setStatus] = useState<string>(params.get('statut') ?? '')
  const [type, setType] = useState('')
  const [entity, setEntity] = useState('')
  const [q, setQ] = useState('')

  const scoped = useMemo(() => {
    const all = db.contracts
    if (currentUser!.role === 'client') return all.filter((c) => c.createdBy === currentUser!.id)
    if (currentUser!.role === 'n1') {
      const team = db.users.filter((u) => u.managerId === currentUser!.id).map((u) => u.id)
      return all.filter((c) => team.includes(c.createdBy) || c.createdBy === currentUser!.id || c.validationSteps.some((s) => s.validatorId === currentUser!.id))
    }
    return all // juridique + admin : tous les contrats
  }, [db, currentUser])

  const rows = scoped.filter((c) =>
    (!status || c.status === status) &&
    (!type || c.type === type) &&
    (!entity || c.entity === entity) &&
    (!q || `${c.title} ${c.reference} ${c.counterparty}`.toLowerCase().includes(q.toLowerCase())),
  )

  const exportCsv = () => {
    const head = 'reference;titre;type;entite;partie;statut;montant;devise;debut;fin;demandeur'
    const lines = rows.map((c) =>
      [c.reference, c.title, c.type, c.entity, c.counterparty, STATUS_LABELS[c.status], c.amount, c.currency, c.startDate, c.endDate, userName(c.createdBy)].join(';'),
    )
    downloadFile(`contrats_basan_${new Date().toISOString().slice(0, 10)}.csv`, [head, ...lines].join('\n'), 'text/csv')
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{currentUser!.role === 'client' ? 'Mes contrats' : 'Liste des contrats'}</h1>
          <div className="sub">{rows.length} contrat(s) — filtrez par statut, type ou entité.</div>
        </div>
        <div className="btn-row">
          <button className="btn ghost" onClick={exportCsv}>⬇ Export CSV</button>
          <button className="btn ghost" onClick={() => downloadFile('contrats_basan.json', JSON.stringify(rows, null, 2), 'application/json')}>⬇ Export JSON</button>
          <Link className="btn gold" to="/contrats/nouveau">✏️ Nouveau contrat</Link>
        </div>
      </div>

      <div className="filters">
        <input placeholder="🔍 Filtrer (titre, référence, partie…)" value={q} onChange={(e) => setQ(e.target.value)} style={{ minWidth: 240 }} />
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">Tous les statuts</option>
          {(Object.keys(STATUS_LABELS) as ContractStatus[]).map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
        </select>
        <select value={type} onChange={(e) => setType(e.target.value)}>
          <option value="">Tous les types</option>
          {CONTRACT_TYPES.map((t) => <option key={t}>{t}</option>)}
        </select>
        <select value={entity} onChange={(e) => setEntity(e.target.value)}>
          <option value="">Toutes les entités</option>
          {ENTITIES.map((e2) => <option key={e2}>{e2}</option>)}
        </select>
      </div>

      <Card>
        {rows.length === 0 ? (
          <Empty text="Aucun contrat ne correspond à ces critères." />
        ) : (
          <div className="table-wrap">
            <table className="tbl">
              <thead>
                <tr>
                  <th>Référence</th><th>Contrat</th><th>Entité</th><th>Montant</th><th>Statut</th><th>Échéance</th><th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((c) => (
                  <tr key={c.id}>
                    <td>{c.reference}</td>
                    <td>
                      <div className="row-title">{c.title}</div>
                      <div className="row-sub">{c.type} · {c.counterparty} · créé le {fmtDate(c.createdAt)}</div>
                    </td>
                    <td>{c.entity}</td>
                    <td>{fmtMoney(c.amount, c.currency)}</td>
                    <td><StatusBadge status={c.status} /></td>
                    <td>{fmtDate(c.endDate)}</td>
                    <td><Link className="btn ghost sm" to={`/contrats/${c.id}`}>Consulter</Link></td>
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
