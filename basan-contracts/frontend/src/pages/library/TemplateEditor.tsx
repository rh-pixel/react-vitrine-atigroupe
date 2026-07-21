import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useApp } from '../../store/AppStore'
import { Card, Field } from '../../components/ui'
import { CONTRACT_TYPES } from '../../types'
import type { ContractType } from '../../types'

/** Création / édition d'un modèle de contrat avec variables dynamiques {{variable}}. */
export default function TemplateEditor() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { db, currentUser, addTemplate, saveTemplate } = useApp()
  const existing = db.templates.find((t) => t.id === Number(id))

  const [name, setName] = useState(existing?.name ?? '')
  const [type, setType] = useState<ContractType>(existing?.type ?? CONTRACT_TYPES[0])
  const [description, setDescription] = useState(existing?.description ?? '')
  const [content, setContent] = useState(existing?.content ?? 'CONTRAT …\n\nEntre {{entite}} et {{partie}}.\n\nArticle 1 — Objet : {{objet}}\n')
  const [status, setStatus] = useState<'brouillon' | 'publie'>(existing?.status === 'publie' ? 'publie' : 'brouillon')

  const variables = useMemo(() => {
    const found = [...content.matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1])
    return [...new Set(found)]
  }, [content])

  const save = () => {
    if (!name.trim() || !content.trim()) return
    if (existing) {
      saveTemplate({ ...existing, name, type, description, content, variables, status })
    } else {
      addTemplate({ name, type, description, content, variables, status, createdBy: currentUser!.id })
    }
    navigate('/bibliotheque')
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{existing ? 'Modifier le modèle' : 'Créer un modèle de contrat'}</h1>
          <div className="sub">Définissez la structure, les clauses et les variables dynamiques, puis publiez le modèle dans la bibliothèque.</div>
        </div>
        <div className="btn-row">
          <button className="btn ghost" onClick={() => navigate('/bibliotheque')}>Annuler</button>
          <button className="btn gold" onClick={save} disabled={!name.trim()}>💾 Enregistrer</button>
        </div>
      </div>

      <div className="grid cols-2">
        <Card title="Paramètres du modèle">
          <Field label="Nom du modèle">
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex. Modèle — Contrat de prestation" />
          </Field>
          <div className="form-row">
            <Field label="Type de contrat">
              <select value={type} onChange={(e) => setType(e.target.value as ContractType)}>
                {CONTRACT_TYPES.map((t) => <option key={t}>{t}</option>)}
              </select>
            </Field>
            <Field label="Statut">
              <select value={status} onChange={(e) => setStatus(e.target.value as 'brouillon' | 'publie')}>
                <option value="brouillon">Brouillon</option>
                <option value="publie">Publié (visible de tous)</option>
              </select>
            </Field>
          </div>
          <Field label="Description">
            <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Quand utiliser ce modèle ?" />
          </Field>
          <Field label={`Variables dynamiques détectées (${variables.length})`} hint="Écrivez {{nom_variable}} dans le corps du modèle pour créer une variable.">
            <div className="chips">
              {variables.length === 0 && <span className="chip">aucune</span>}
              {variables.map((v) => <span className="chip" key={v}>{`{{${v}}}`}</span>)}
            </div>
          </Field>
        </Card>
        <Card title="Corps du modèle">
          <textarea
            rows={20}
            style={{ width: '100%', fontFamily: 'Georgia, serif', fontSize: 13.5, border: '1px solid var(--border)', borderRadius: 8, padding: 12 }}
            value={content}
            onChange={(e) => setContent(e.target.value)}
          />
        </Card>
      </div>
    </>
  )
}
