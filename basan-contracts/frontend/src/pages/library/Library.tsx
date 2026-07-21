import { useState } from 'react'
import { Link } from 'react-router-dom'
import { fmtDate, useApp } from '../../store/AppStore'
import { Badge, Card, Empty, Field, Modal } from '../../components/ui'
import type { Clause, Template } from '../../types'

/** Bibliothèque : modèles de contrats validés + clauses juridiques réutilisables. */
export default function Library() {
  const { db, currentUser, saveTemplate, addClause, saveClause, deleteClause } = useApp()
  const [tab, setTab] = useState<'templates' | 'clauses'>('templates')
  const [preview, setPreview] = useState<Template | null>(null)
  const [clauseEdit, setClauseEdit] = useState<Partial<Clause> | null>(null)
  const canEdit = currentUser!.role === 'juridique' || currentUser!.role === 'admin'

  const saveClauseForm = () => {
    if (!clauseEdit?.title || !clauseEdit.content) return
    if (clauseEdit.id) saveClause(clauseEdit as Clause)
    else addClause({ title: clauseEdit.title, category: clauseEdit.category || 'Généralités', content: clauseEdit.content })
    setClauseEdit(null)
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Bibliothèque juridique</h1>
          <div className="sub">Modèles de contrats validés et clauses réutilisables, gérés par l'équipe juridique.</div>
        </div>
        {canEdit && (
          <div className="btn-row">
            {tab === 'templates'
              ? <Link className="btn gold" to="/bibliotheque/nouveau-modele">➕ Nouveau modèle</Link>
              : <button className="btn gold" onClick={() => setClauseEdit({})}>➕ Nouvelle clause</button>}
          </div>
        )}
      </div>

      <div className="tabs" style={{ marginBottom: 18 }}>
        <button className={`tab ${tab === 'templates' ? 'active' : ''}`} onClick={() => setTab('templates')}>📚 Modèles de contrats ({db.templates.length})</button>
        <button className={`tab ${tab === 'clauses' ? 'active' : ''}`} onClick={() => setTab('clauses')}>§ Clauses juridiques ({db.clauses.length})</button>
      </div>

      {tab === 'templates' && (
        <div className="grid cols-3">
          {db.templates.map((t) => (
            <Card key={t.id} title={t.name}
              actions={t.status === 'publie' ? <Badge color="green">Publié</Badge> : t.status === 'archive' ? <Badge color="gray">Archivé</Badge> : <Badge color="orange">Brouillon</Badge>}>
              <div className="row-sub" style={{ marginBottom: 8 }}>{t.type} · mis à jour le {fmtDate(t.updatedAt)}</div>
              <p style={{ marginTop: 0, fontSize: 13 }}>{t.description}</p>
              {t.variables.length > 0 && (
                <div className="chips" style={{ marginBottom: 12 }}>
                  {t.variables.slice(0, 4).map((v) => <span className="chip" key={v}>{`{{${v}}}`}</span>)}
                  {t.variables.length > 4 && <span className="chip">+{t.variables.length - 4}</span>}
                </div>
              )}
              <div className="btn-row">
                <button className="btn ghost sm" onClick={() => setPreview(t)}>👁 Aperçu</button>
                {canEdit && <Link className="btn ghost sm" to={`/bibliotheque/modele/${t.id}`}>✏️ Modifier</Link>}
                {canEdit && t.status === 'publie' && (
                  <button className="btn ghost sm" onClick={() => saveTemplate({ ...t, status: 'archive' })}>🗄 Archiver</button>
                )}
                {canEdit && t.status !== 'publie' && (
                  <button className="btn sm" onClick={() => saveTemplate({ ...t, status: 'publie' })}>Publier</button>
                )}
              </div>
            </Card>
          ))}
          {db.templates.length === 0 && <Empty text="Aucun modèle dans la bibliothèque." />}
        </div>
      )}

      {tab === 'clauses' && (
        <Card>
          <div className="table-wrap">
            <table className="tbl">
              <thead><tr><th>Clause</th><th>Catégorie</th><th>Contenu</th><th>Mise à jour</th>{canEdit && <th></th>}</tr></thead>
              <tbody>
                {db.clauses.map((cl) => (
                  <tr key={cl.id}>
                    <td className="row-title">{cl.title}</td>
                    <td><Badge color="blue">{cl.category}</Badge></td>
                    <td style={{ maxWidth: 420, fontSize: 13, color: 'var(--muted)' }}>{cl.content}</td>
                    <td>{fmtDate(cl.updatedAt)}</td>
                    {canEdit && (
                      <td>
                        <div className="btn-row">
                          <button className="btn ghost sm" onClick={() => setClauseEdit(cl)}>✏️</button>
                          <button className="btn ghost sm" onClick={() => { if (confirm('Supprimer cette clause ?')) deleteClause(cl.id) }}>🗑</button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {preview && (
        <Modal large title={preview.name} onClose={() => setPreview(null)}>
          <div className="doc-preview">{preview.content}</div>
        </Modal>
      )}

      {clauseEdit && (
        <Modal title={clauseEdit.id ? 'Modifier la clause' : 'Nouvelle clause'} onClose={() => setClauseEdit(null)}
          footer={<><button className="btn ghost" onClick={() => setClauseEdit(null)}>Annuler</button><button className="btn gold" onClick={saveClauseForm}>Enregistrer</button></>}>
          <Field label="Titre">
            <input value={clauseEdit.title ?? ''} onChange={(e) => setClauseEdit({ ...clauseEdit, title: e.target.value })} />
          </Field>
          <Field label="Catégorie">
            <input value={clauseEdit.category ?? ''} onChange={(e) => setClauseEdit({ ...clauseEdit, category: e.target.value })} placeholder="Confidentialité, Résiliation…" />
          </Field>
          <Field label="Contenu de la clause">
            <textarea rows={5} value={clauseEdit.content ?? ''} onChange={(e) => setClauseEdit({ ...clauseEdit, content: e.target.value })} />
          </Field>
        </Modal>
      )}
    </>
  )
}
