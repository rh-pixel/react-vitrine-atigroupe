import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { fmtDate, fmtMoney, useApp, useUserName } from '../store/AppStore'
import { Card, Empty, StatusBadge } from '../components/ui'
import { CONTRACT_TYPES, ENTITIES, STATUS_LABELS } from '../types'
import type { ContractStatus } from '../types'

/** Moteur de recherche multicritères + recherche full-text (titre, parties, contenu du document). */
export default function Search() {
  const { db, currentUser } = useApp()
  const userName = useUserName()
  const [params] = useSearchParams()
  const [q, setQ] = useState(params.get('q') ?? '')
  const [type, setType] = useState('')
  const [entity, setEntity] = useState('')
  const [status, setStatus] = useState('')
  const [minAmount, setMinAmount] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [fullText, setFullText] = useState(true)

  const scoped = useMemo(() => {
    if (currentUser!.role === 'client') return db.contracts.filter((c) => c.createdBy === currentUser!.id)
    if (currentUser!.role === 'n1') {
      const team = db.users.filter((u) => u.managerId === currentUser!.id).map((u) => u.id)
      return db.contracts.filter((c) => team.includes(c.createdBy) || c.createdBy === currentUser!.id)
    }
    return db.contracts
  }, [db, currentUser])

  const results = scoped.filter((c) => {
    const hay = `${c.title} ${c.reference} ${c.counterparty} ${c.description}${fullText ? ' ' + c.versions.map((v) => v.content).join(' ') : ''}`.toLowerCase()
    return (
      (!q || hay.includes(q.toLowerCase())) &&
      (!type || c.type === type) &&
      (!entity || c.entity === entity) &&
      (!status || c.status === status) &&
      (!minAmount || c.amount >= Number(minAmount)) &&
      (!from || c.endDate >= from) &&
      (!to || c.endDate <= to)
    )
  })

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Recherche avancée</h1>
          <div className="sub">Recherche multicritères et full-text sur l'ensemble du référentiel accessible.</div>
        </div>
      </div>

      <Card>
        <div className="form-row">
          <div className="field">
            <label>Mots-clés</label>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Titre, référence, partie, contenu du contrat…" />
          </div>
          <div className="form-row">
            <div className="field">
              <label>Montant minimum (€)</label>
              <input type="number" value={minAmount} onChange={(e) => setMinAmount(e.target.value)} placeholder="0" />
            </div>
            <div className="field">
              <label>
                <input type="checkbox" checked={fullText} onChange={(e) => setFullText(e.target.checked)} style={{ width: 'auto', marginRight: 6 }} />
                Recherche full-text (contenu des documents)
              </label>
            </div>
          </div>
        </div>
        <div className="filters" style={{ marginBottom: 0 }}>
          <select value={type} onChange={(e) => setType(e.target.value)}>
            <option value="">Tous les types</option>
            {CONTRACT_TYPES.map((t) => <option key={t}>{t}</option>)}
          </select>
          <select value={entity} onChange={(e) => setEntity(e.target.value)}>
            <option value="">Toutes les entités</option>
            {ENTITIES.map((en) => <option key={en}>{en}</option>)}
          </select>
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">Tous les statuts</option>
            {(Object.keys(STATUS_LABELS) as ContractStatus[]).map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
          </select>
          <label style={{ fontSize: 13, color: 'var(--muted)' }}>Échéance du</label>
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          <label style={{ fontSize: 13, color: 'var(--muted)' }}>au</label>
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        </div>
      </Card>

      <div style={{ marginTop: 16 }}>
        <Card title={`${results.length} résultat(s)`}>
          {results.length === 0 ? (
            <Empty icon="🔍" text="Aucun contrat ne correspond à votre recherche." />
          ) : (
            <div className="table-wrap">
              <table className="tbl">
                <thead><tr><th>Référence</th><th>Contrat</th><th>Entité</th><th>Montant</th><th>Statut</th><th>Échéance</th><th></th></tr></thead>
                <tbody>
                  {results.map((c) => (
                    <tr key={c.id}>
                      <td>{c.reference}</td>
                      <td>
                        <div className="row-title">{c.title}</div>
                        <div className="row-sub">{c.type} · {c.counterparty} · {userName(c.createdBy)}</div>
                      </td>
                      <td>{c.entity}</td>
                      <td>{fmtMoney(c.amount, c.currency)}</td>
                      <td><StatusBadge status={c.status} /></td>
                      <td>{fmtDate(c.endDate)}</td>
                      <td><Link className="btn ghost sm" to={`/contrats/${c.id}`}>Ouvrir</Link></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </>
  )
}
