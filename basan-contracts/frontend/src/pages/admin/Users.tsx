import { useState } from 'react'
import { fmtDate, useApp, useUserName } from '../../store/AppStore'
import { Badge, Card, Field, Modal } from '../../components/ui'
import { ENTITIES, ROLE_LABELS } from '../../types'
import type { Role, User } from '../../types'

/** Gestion des utilisateurs : validation des inscriptions, rôles, rattachement N+1, désactivation. */
export default function Users() {
  const { db, saveUser } = useApp()
  const userName = useUserName()
  const [edit, setEdit] = useState<User | null>(null)
  const [filter, setFilter] = useState('')

  const managers = db.users.filter((u) => u.role === 'n1' && u.status === 'active')
  const rows = db.users.filter((u) =>
    !filter || u.status === filter || (`${u.fullName} ${u.email}`.toLowerCase().includes(filter.toLowerCase())),
  )

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Gestion des utilisateurs</h1>
          <div className="sub">Validez les inscriptions, attribuez les rôles et définissez les rattachements hiérarchiques.</div>
        </div>
      </div>

      <div className="filters">
        <input placeholder="🔍 Nom ou email…" value={filter.startsWith('pending') || filter.startsWith('active') || filter.startsWith('disabled') ? '' : filter} onChange={(e) => setFilter(e.target.value)} />
        <select value={['pending', 'active', 'disabled'].includes(filter) ? filter : ''} onChange={(e) => setFilter(e.target.value)}>
          <option value="">Tous les statuts</option>
          <option value="active">Actifs</option>
          <option value="pending">En attente</option>
          <option value="disabled">Désactivés</option>
        </select>
      </div>

      <Card>
        <div className="table-wrap">
          <table className="tbl">
            <thead><tr><th>Utilisateur</th><th>Rôle</th><th>Entité</th><th>N+1</th><th>Statut</th><th>Inscrit le</th><th>Actions</th></tr></thead>
            <tbody>
              {rows.map((u) => (
                <tr key={u.id}>
                  <td>
                    <div className="row-title">{u.fullName}</div>
                    <div className="row-sub">{u.email}</div>
                  </td>
                  <td><Badge color={{ admin: 'gold', juridique: 'violet', n1: 'blue', client: 'gray' }[u.role]}>{ROLE_LABELS[u.role]}</Badge></td>
                  <td>{u.entity}</td>
                  <td>{userName(u.managerId)}</td>
                  <td>
                    {u.status === 'active' && <Badge color="green">Actif</Badge>}
                    {u.status === 'pending' && <Badge color="orange">En attente</Badge>}
                    {u.status === 'disabled' && <Badge color="red">Désactivé</Badge>}
                  </td>
                  <td>{fmtDate(u.createdAt)}</td>
                  <td>
                    <div className="btn-row">
                      {u.status === 'pending' && (
                        <button className="btn success sm" onClick={() => saveUser({ ...u, status: 'active' })}>✓ Valider</button>
                      )}
                      <button className="btn ghost sm" onClick={() => setEdit({ ...u })}>✏️</button>
                      {u.status !== 'disabled' ? (
                        <button className="btn ghost sm" onClick={() => saveUser({ ...u, status: 'disabled' })}>⏸ Désactiver</button>
                      ) : (
                        <button className="btn ghost sm" onClick={() => saveUser({ ...u, status: 'active' })}>▶ Réactiver</button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {edit && (
        <Modal title={`Modifier — ${edit.fullName}`} onClose={() => setEdit(null)}
          footer={<><button className="btn ghost" onClick={() => setEdit(null)}>Annuler</button><button className="btn gold" onClick={() => { saveUser(edit); setEdit(null) }}>Enregistrer</button></>}>
          <Field label="Nom complet">
            <input value={edit.fullName} onChange={(e) => setEdit({ ...edit, fullName: e.target.value })} />
          </Field>
          <div className="form-row">
            <Field label="Rôle / profil">
              <select value={edit.role} onChange={(e) => setEdit({ ...edit, role: e.target.value as Role })}>
                {(Object.keys(ROLE_LABELS) as Role[]).map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
              </select>
            </Field>
            <Field label="Entité">
              <select value={edit.entity} onChange={(e) => setEdit({ ...edit, entity: e.target.value })}>
                {ENTITIES.map((en) => <option key={en}>{en}</option>)}
              </select>
            </Field>
          </div>
          <Field label="Supérieur hiérarchique (N+1)" hint="Rattachement utilisé par le circuit de validation.">
            <select value={edit.managerId ?? ''} onChange={(e) => setEdit({ ...edit, managerId: e.target.value ? Number(e.target.value) : null })}>
              <option value="">— Aucun —</option>
              {managers.filter((m) => m.id !== edit.id).map((m) => <option key={m.id} value={m.id}>{m.fullName}</option>)}
            </select>
          </Field>
        </Modal>
      )}
    </>
  )
}
