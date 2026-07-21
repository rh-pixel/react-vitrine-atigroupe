import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { fmtMoney, useApp } from '../../store/AppStore'
import { Card, Field, Steps } from '../../components/ui'
import { CONTRACT_TYPES, ENTITIES } from '../../types'
import type { ContractType, Template } from '../../types'

/**
 * Création de contrat en étapes (cf. maquettes Annexe B) :
 *  Client   : Étape 1 infos générales → Étape 2 éléments contractuels → Étape 3 vérification & soumission
 *  Juridique: Étape 1 modèle + infos → Étape 2 rédaction (variables du template) → Étape 3 aperçu & workflow
 */
export default function ContractWizard() {
  const { db, currentUser, addContract, submitToValidation, audit } = useApp()
  const navigate = useNavigate()
  const isLegal = currentUser!.role === 'juridique' || currentUser!.role === 'admin'
  const [step, setStep] = useState(0)

  // Étape 1 — informations générales
  const [templateId, setTemplateId] = useState<number | null>(null)
  const [title, setTitle] = useState('')
  const [type, setType] = useState<ContractType>(CONTRACT_TYPES[0])
  const [entity, setEntity] = useState<string>(currentUser!.entity)
  const [counterparty, setCounterparty] = useState('')
  const [amount, setAmount] = useState('')
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10))
  const [endDate, setEndDate] = useState('')

  // Étape 2 — éléments contractuels
  const [description, setDescription] = useState('')
  const [content, setContent] = useState('')
  const [vars, setVars] = useState<Record<string, string>>({})
  const [clausesSel, setClausesSel] = useState<number[]>([])

  // Étape 3 — validation
  const [workflowId, setWorkflowId] = useState<number | null>(null)
  const [error, setError] = useState('')

  const template: Template | null = useMemo(
    () => db.templates.find((t) => t.id === templateId) ?? null,
    [db.templates, templateId],
  )

  const pickTemplate = (t: Template | null) => {
    setTemplateId(t?.id ?? null)
    if (t) {
      setType(t.type)
      setContent(t.content)
      setVars(Object.fromEntries(t.variables.map((v) => [v, ''])))
    } else {
      setContent('')
      setVars({})
    }
  }

  const renderedContent = useMemo(() => {
    let text = content || description || ''
    Object.entries(vars).forEach(([k, val]) => {
      text = text.replaceAll(`{{${k}}}`, val || `[${k}]`)
    })
    const extra = db.clauses.filter((c) => clausesSel.includes(c.id))
    if (extra.length) text += '\n\nCLAUSES COMPLÉMENTAIRES\n' + extra.map((c) => `\n${c.title}\n${c.content}`).join('\n')
    return text
  }, [content, description, vars, clausesSel, db.clauses])

  const eligibleWorkflows = db.workflows.filter((w) =>
    w.active && (w.contractType === 'Tous' || w.contractType === type) &&
    (w.minAmount == null || Number(amount || 0) >= w.minAmount),
  )

  const stepValid = () => {
    if (step === 0) return title.trim() && counterparty.trim() && endDate
    if (step === 1) return isLegal ? renderedContent.trim().length > 0 : true
    return true
  }

  const submit = (asDraft: boolean) => {
    setError('')
    const c = addContract({
      title, type, entity, counterparty,
      description: description || `Demande de ${type.toLowerCase()} avec ${counterparty}`,
      amount: Number(amount) || 0, currency: 'EUR',
      startDate, endDate,
      status: asDraft ? 'brouillon' : isLegal ? 'en_redaction' : 'soumis',
      createdBy: currentUser!.id,
      assignedTo: isLegal ? currentUser!.id : null,
      templateId,
      versions: [{
        version: 1,
        content: renderedContent || `Demande de contrat « ${title} » — en attente de rédaction par le service juridique.`,
        createdBy: currentUser!.id, createdAt: new Date().toISOString(),
        note: asDraft ? 'Brouillon' : 'Version initiale',
      }],
      validationSteps: [],
    })
    if (!asDraft && isLegal && workflowId) {
      submitToValidation(c.id, workflowId)
    }
    audit(asDraft ? 'BROUILLON' : 'SOUMISSION', `${c.reference} — ${asDraft ? 'enregistré en brouillon' : 'soumis'}`, c.id)
    navigate(`/contrats/${c.id}`)
  }

  const labels = isLegal
    ? ['Modèle & informations', 'Rédaction des clauses', 'Aperçu & validation']
    : ['Informations générales', 'Éléments contractuels', 'Vérification & soumission']

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{isLegal ? 'Créer un contrat' : 'Demande de création de contrat'}</h1>
          <div className="sub">{isLegal ? 'Rédigez un contrat à partir d’un modèle de la bibliothèque.' : 'Votre demande sera transmise au service juridique après soumission.'}</div>
        </div>
      </div>
      <Steps labels={labels} current={step} />
      {error && <div className="alert error">{error}</div>}

      {step === 0 && (
        <Card title={`Étape 1 — ${labels[0]}`}>
          {isLegal && (
            <Field label="Modèle de contrat (bibliothèque)" hint="Le contenu et les variables du modèle seront pré-remplis à l'étape 2.">
              <select value={templateId ?? ''} onChange={(e) => pickTemplate(db.templates.find((t) => t.id === Number(e.target.value)) ?? null)}>
                <option value="">— Sans modèle (rédaction libre) —</option>
                {db.templates.filter((t) => t.status === 'publie').map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </Field>
          )}
          <div className="form-row">
            <Field label="Titre du contrat">
              <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex. Contrat de prestation informatique" />
            </Field>
            <Field label="Type de contrat">
              <select value={type} onChange={(e) => setType(e.target.value as ContractType)}>
                {CONTRACT_TYPES.map((t) => <option key={t}>{t}</option>)}
              </select>
            </Field>
          </div>
          <div className="form-row">
            <Field label="Entité du groupe">
              <select value={entity} onChange={(e) => setEntity(e.target.value)}>
                {ENTITIES.map((en) => <option key={en}>{en}</option>)}
              </select>
            </Field>
            <Field label="Partie co-contractante">
              <input value={counterparty} onChange={(e) => setCounterparty(e.target.value)} placeholder="Ex. Société XYZ SARL" />
            </Field>
          </div>
          <div className="form-row">
            <Field label="Montant estimé (€)" hint="Détermine le circuit de validation applicable.">
              <input type="number" min="0" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0" />
            </Field>
            <div className="form-row">
              <Field label="Date de début">
                <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
              </Field>
              <Field label="Date d'échéance">
                <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
              </Field>
            </div>
          </div>
        </Card>
      )}

      {step === 1 && (
        <Card title={`Étape 2 — ${labels[1]}`}>
          {!isLegal && (
            <Field label="Description du besoin / éléments contractuels" hint="Décrivez l'objet du contrat, les conditions souhaitées, les points d'attention…">
              <textarea rows={7} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Objet du contrat, livrables attendus, conditions financières, durée…" />
            </Field>
          )}
          {isLegal && (
            <>
              {template && template.variables.length > 0 && (
                <>
                  <h4 style={{ marginBottom: 10 }}>Variables dynamiques du modèle « {template.name} »</h4>
                  <div className="form-row">
                    {template.variables.map((v) => (
                      <Field key={v} label={v.replaceAll('_', ' ')}>
                        <input value={vars[v] ?? ''} onChange={(e) => setVars({ ...vars, [v]: e.target.value })} placeholder={`{{${v}}}`} />
                      </Field>
                    ))}
                  </div>
                </>
              )}
              <Field label="Corps du contrat" hint="Utilisez {{variable}} pour insérer des variables dynamiques.">
                <textarea rows={12} value={content} onChange={(e) => setContent(e.target.value)} style={{ fontFamily: 'Georgia, serif' }} />
              </Field>
            </>
          )}
          <h4 style={{ margin: '14px 0 8px' }}>Clauses réutilisables à intégrer</h4>
          <div className="chips" style={{ gap: 8 }}>
            {db.clauses.map((cl) => (
              <label key={cl.id} className="chip" style={{ cursor: 'pointer', display: 'inline-flex', gap: 6, alignItems: 'center' }} title={cl.content}>
                <input type="checkbox" checked={clausesSel.includes(cl.id)}
                  onChange={(e) => setClausesSel((s) => e.target.checked ? [...s, cl.id] : s.filter((x) => x !== cl.id))} />
                {cl.title}
              </label>
            ))}
          </div>
        </Card>
      )}

      {step === 2 && (
        <div className="grid cols-2">
          <Card title="Récapitulatif">
            <dl className="kv">
              <dt>Titre</dt><dd>{title || '—'}</dd>
              <dt>Type</dt><dd>{type}</dd>
              <dt>Entité</dt><dd>{entity}</dd>
              <dt>Partie</dt><dd>{counterparty || '—'}</dd>
              <dt>Montant</dt><dd>{fmtMoney(Number(amount) || 0)}</dd>
              <dt>Période</dt><dd>{startDate} → {endDate || '—'}</dd>
              <dt>Modèle</dt><dd>{template?.name ?? 'Rédaction libre'}</dd>
              <dt>Clauses ajoutées</dt><dd>{clausesSel.length}</dd>
            </dl>
            {isLegal && (
              <div style={{ marginTop: 16 }}>
                <Field label="Circuit de validation" hint={eligibleWorkflows.length ? 'Circuits compatibles avec le type et le montant du contrat.' : 'Aucun circuit compatible — le contrat restera en rédaction.'}>
                  <select value={workflowId ?? ''} onChange={(e) => setWorkflowId(e.target.value ? Number(e.target.value) : null)}>
                    <option value="">— Ne pas soumettre tout de suite —</option>
                    {eligibleWorkflows.map((w) => <option key={w.id} value={w.id}>{w.name} ({w.steps.length} étape(s))</option>)}
                  </select>
                </Field>
              </div>
            )}
            {!isLegal && (
              <div className="alert info" style={{ marginTop: 16 }}>
                En soumettant, votre demande sera transmise à l'équipe juridique qui prendra en charge la rédaction du contrat.
              </div>
            )}
          </Card>
          <Card title="Aperçu du document">
            <div className="doc-preview">{renderedContent || '(Le contenu sera rédigé par le service juridique à partir de votre demande.)'}</div>
          </Card>
        </div>
      )}

      <div className="wizard-actions">
        <button className="btn ghost" onClick={() => (step === 0 ? navigate(-1) : setStep(step - 1))}>← {step === 0 ? 'Annuler' : 'Précédent'}</button>
        <div className="btn-row">
          <button className="btn ghost" onClick={() => submit(true)} disabled={!title.trim()}>💾 Enregistrer en brouillon</button>
          {step < 2 ? (
            <button className="btn" onClick={() => { if (stepValid()) { setStep(step + 1); setError('') } else setError('Veuillez compléter les champs obligatoires (titre, partie, échéance).') }}>Suivant →</button>
          ) : (
            <button className="btn gold" onClick={() => submit(false)}>
              {isLegal ? (workflowId ? '✅ Enregistrer et soumettre à validation' : '✅ Enregistrer le contrat') : '📨 Soumettre la demande'}
            </button>
          )}
        </div>
      </div>
    </>
  )
}
