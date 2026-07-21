import { useState } from 'react'
import { useApp } from '../../store/AppStore'
import { Badge, Card, Empty, Field, Modal } from '../../components/ui'
import { CONTRACT_TYPES, ROLE_LABELS } from '../../types'
import type { Role, Workflow, WorkflowStep } from '../../types'

const empty: Omit<Workflow, 'id'> = { name: '', contractType: 'Tous', minAmount: null, steps: [{ order: 1, role: 'n1', label: 'Validation N+1' }], active: true }

/** Paramétrage visuel des circuits de validation (type de contrat + seuil de montant). */
export default function Workflows() {
  const { db, addWorkflow, saveWorkflow, deleteWorkflow } = useApp()
  const [edit, setEdit] = useState<(Omit<Workflow, 'id'> & { id?: number }) | null>(null)

  const setStep = (i: number, patch: Partial<WorkflowStep>) => {
    if (!edit) return
    const steps = edit.steps.map((s, j) => (j === i ? { ...s, ...patch } : s))
    setEdit({ ...edit, steps })
  }

  const save = () => {
    if (!edit || !edit.name.trim() || edit.steps.length === 0) return
    const normalized = { ...edit, steps: edit.steps.map((s, i) => ({ ...s, order: i + 1 })) }
    if (normalized.id) saveWorkflow(normalized as Workflow)
    else addWorkflow(normalized)
    setEdit(null)
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Workflows de validation</h1>
          <div className="sub">Circuits paramétrables selon le type de contrat et des critères conditionnels (montant).</div>
        </div>
        <button className="btn gold" onClick={() => setEdit({ ...empty, steps: [...empty.steps] })}>➕ Nouveau circuit</button>
      </div>

      <div className="grid cols-2">
        {db.workflows.map((w) => (
          <Card key={w.id} title={w.name}
            actions={w.active ? <Badge color="green">Actif</Badge> : <Badge color="gray">Inactif</Badge>}>
            <dl className="kv" style={{ marginBottom: 12 }}>
              <dt>Type de contrat</dt><dd>{w.contractType}</dd>
              <dt>Seuil de montant</dt><dd>{w.minAmount != null ? `≥ ${w.minAmount.toLocaleString('fr-FR')} €` : 'Tous montants'}</dd>
            </dl>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginBottom: 14 }}>
              {w.steps.map((s, i) => (
                <span key={s.order} style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                  <span className="chip" style={{ background: 'var(--gold-soft)', borderColor: 'var(--gold)' }}>
                    {s.order}. {s.label} <small>({ROLE_LABELS[s.role]})</small>
                  </span>
                  {i < w.steps.length - 1 && <span style={{ color: 'var(--muted)' }}>→</span>}
                </span>
              ))}
            </div>
            <div className="btn-row">
              <button className="btn ghost sm" onClick={() => setEdit({ ...w, steps: w.steps.map((s) => ({ ...s })) })}>✏️ Modifier</button>
              <button className="btn ghost sm" onClick={() => saveWorkflow({ ...w, active: !w.active })}>{w.active ? '⏸ Désactiver' : '▶ Activer'}</button>
              <button className="btn ghost sm" onClick={() => { if (confirm('Supprimer ce circuit ?')) deleteWorkflow(w.id) }}>🗑</button>
            </div>
          </Card>
        ))}
        {db.workflows.length === 0 && <Empty icon="🔀" text="Aucun circuit défini." />}
      </div>

      {edit && (
        <Modal large title={edit.id ? 'Modifier le circuit' : 'Nouveau circuit de validation'} onClose={() => setEdit(null)}
          footer={<><button className="btn ghost" onClick={() => setEdit(null)}>Annuler</button><button className="btn gold" onClick={save}>💾 Enregistrer</button></>}>
          <div className="form-row">
            <Field label="Nom du circuit">
              <input value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} placeholder="Ex. Circuit achats stratégiques" />
            </Field>
            <div className="form-row">
              <Field label="Type de contrat">
                <select value={edit.contractType} onChange={(e) => setEdit({ ...edit, contractType: e.target.value as Workflow['contractType'] })}>
                  <option value="Tous">Tous</option>
                  {CONTRACT_TYPES.map((t) => <option key={t}>{t}</option>)}
                </select>
              </Field>
              <Field label="Montant minimum (€)" hint="Vide = tous montants">
                <input type="number" value={edit.minAmount ?? ''} onChange={(e) => setEdit({ ...edit, minAmount: e.target.value ? Number(e.target.value) : null })} />
              </Field>
            </div>
          </div>
          <h4 style={{ margin: '10px 0' }}>Étapes du circuit (dans l'ordre)</h4>
          {edit.steps.map((s, i) => (
            <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 10 }}>
              <span className="badge gold">{i + 1}</span>
              <input style={{ flex: 1, padding: '8px 11px', border: '1px solid var(--border)', borderRadius: 8 }}
                value={s.label} onChange={(e) => setStep(i, { label: e.target.value })} placeholder="Libellé de l'étape" />
              <select style={{ padding: '8px 11px', border: '1px solid var(--border)', borderRadius: 8 }}
                value={s.role} onChange={(e) => setStep(i, { role: e.target.value as Role })}>
                {(Object.keys(ROLE_LABELS) as Role[]).map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
              </select>
              <button className="btn ghost sm" onClick={() => setEdit({ ...edit, steps: edit.steps.filter((_, j) => j !== i) })}>🗑</button>
            </div>
          ))}
          <button className="btn ghost sm" onClick={() => setEdit({ ...edit, steps: [...edit.steps, { order: edit.steps.length + 1, role: 'juridique', label: 'Validation juridique' }] })}>
            ➕ Ajouter une étape
          </button>
        </Modal>
      )}
    </>
  )
}
