import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { daysUntil, fmtDate, fmtMoney, useApp, useUserName } from '../../store/AppStore'
import { Badge, Card, Empty, Field, Modal, StatusBadge } from '../../components/ui'
import type { Contract } from '../../types'

function download(name: string, content: string) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  a.click()
  URL.revokeObjectURL(a.href)
}

/** Diff mot-à-mot simple entre deux versions (LCS naïf par lignes puis mots). */
function DiffView({ oldText, newText }: { oldText: string; newText: string }) {
  const oldW = oldText.split(/(\s+)/)
  const newW = newText.split(/(\s+)/)
  const oldSet = new Set(oldW.filter((w) => w.trim()))
  const newSet = new Set(newW.filter((w) => w.trim()))
  return (
    <div className="diff-cols">
      <div>
        <div className="hint" style={{ marginBottom: 6, color: 'var(--muted)', fontSize: 12 }}>Version précédente (suppressions en rouge)</div>
        <div className="doc-preview" style={{ fontSize: 13 }}>
          {oldW.map((w, i) => w.trim() && !newSet.has(w) ? <span key={i} className="diff-del">{w}</span> : <span key={i}>{w}</span>)}
        </div>
      </div>
      <div>
        <div className="hint" style={{ marginBottom: 6, color: 'var(--muted)', fontSize: 12 }}>Nouvelle version (ajouts en vert)</div>
        <div className="doc-preview" style={{ fontSize: 13 }}>
          {newW.map((w, i) => w.trim() && !oldSet.has(w) ? <span key={i} className="diff-add">{w}</span> : <span key={i}>{w}</span>)}
        </div>
      </div>
    </div>
  )
}

export default function ContractDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { db, currentUser, saveContract, actOnValidation, submitToValidation, audit, deleteContract } = useApp()
  const userName = useUserName()

  const contract = db.contracts.find((c) => c.id === Number(id))
  const [tab, setTab] = useState<'doc' | 'validation' | 'versions' | 'historique'>('doc')
  const [decision, setDecision] = useState<null | 'approved' | 'rejected' | 'changes_requested'>(null)
  const [comment, setComment] = useState('')
  const [editing, setEditing] = useState(false)
  const [editContent, setEditContent] = useState('')
  const [editNote, setEditNote] = useState('')
  const [compare, setCompare] = useState<[number, number] | null>(null)
  const [workflowPick, setWorkflowPick] = useState<number | ''>('')

  const history = useMemo(
    () => db.auditLogs.filter((l) => l.contractId === Number(id)),
    [db.auditLogs, id],
  )

  if (!contract) return <Empty icon="🔎" text="Contrat introuvable." />
  const c = contract
  const latest = c.versions[c.versions.length - 1]
  const isLegal = currentUser!.role === 'juridique' || currentUser!.role === 'admin'
  const dLeft = daysUntil(c.endDate)

  const pendingStep = [...c.validationSteps].sort((a, b) => a.order - b.order).find((s) => s.status === 'pending')
  const canValidate = c.status === 'en_validation' && pendingStep &&
    (pendingStep.validatorId === currentUser!.id || (pendingStep.role === currentUser!.role && !pendingStep.validatorId))

  const eligibleWorkflows = db.workflows.filter((w) =>
    w.active && (w.contractType === 'Tous' || w.contractType === c.type) && (w.minAmount == null || c.amount >= w.minAmount),
  )

  const setStatus = (status: Contract['status'], action: string, details: string) => {
    saveContract({ ...c, status })
    audit(action, details, c.id)
  }

  const saveNewVersion = () => {
    const next: Contract = {
      ...c,
      versions: [...c.versions, {
        version: latest.version + 1,
        content: editContent,
        createdBy: currentUser!.id,
        createdAt: new Date().toISOString(),
        note: editNote || `Version ${latest.version + 1}`,
      }],
    }
    saveContract(next)
    audit('NOUVELLE_VERSION', `Version ${latest.version + 1} enregistrée — ${editNote || 'modifications'}`, c.id)
    setEditing(false)
  }

  return (
    <>
      <div className="page-head">
        <div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <h1>{c.title}</h1>
            <StatusBadge status={c.status} />
            {dLeft >= 0 && dLeft <= 30 && ['actif', 'signe', 'valide'].includes(c.status) && <Badge color="red">⏰ J-{dLeft}</Badge>}
          </div>
          <div className="sub">{c.reference} · {c.type} · {c.entity} · demandé par {userName(c.createdBy)}</div>
        </div>
        <div className="btn-row">
          <button className="btn ghost" onClick={() => download(`${c.reference}.txt`, latest.content)}>⬇ Télécharger (TXT)</button>
          {isLegal && c.status === 'soumis' && (
            <button className="btn" onClick={() => { saveContract({ ...c, status: 'en_redaction', assignedTo: currentUser!.id }); audit('PRISE_EN_CHARGE', `Prise en charge par ${currentUser!.fullName}`, c.id) }}>
              ✍️ Prendre en charge
            </button>
          )}
          {isLegal && (c.status === 'en_redaction' || c.status === 'brouillon') && (
            <>
              <select className="btn ghost" style={{ padding: '8px 10px' }} value={workflowPick} onChange={(e) => setWorkflowPick(e.target.value ? Number(e.target.value) : '')}>
                <option value="">Choisir un circuit…</option>
                {eligibleWorkflows.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
              </select>
              <button className="btn gold" disabled={!workflowPick} onClick={() => workflowPick && submitToValidation(c.id, Number(workflowPick))}>
                🔀 Soumettre à validation
              </button>
            </>
          )}
          {canValidate && (
            <>
              <button className="btn success" onClick={() => { setDecision('approved'); setComment('') }}>✅ Approuver</button>
              <button className="btn ghost" onClick={() => { setDecision('changes_requested'); setComment('') }}>✏️ Demander des modifications</button>
              <button className="btn danger" onClick={() => { setDecision('rejected'); setComment('') }}>✕ Rejeter</button>
            </>
          )}
          {isLegal && c.status === 'valide' && (
            <button className="btn gold" onClick={() => setStatus('signe', 'SIGNATURE', `Contrat ${c.reference} marqué comme signé`)}>🖋 Marquer signé</button>
          )}
          {isLegal && c.status === 'signe' && (
            <button className="btn success" onClick={() => setStatus('actif', 'ACTIVATION', `Contrat ${c.reference} activé`)}>▶ Activer</button>
          )}
          {isLegal && ['actif', 'expire'].includes(c.status) && (
            <>
              <button className="btn ghost" onClick={() => setStatus('resilie', 'RESILIATION', `Contrat ${c.reference} résilié`)}>⏹ Résilier</button>
              <button className="btn ghost" onClick={() => setStatus('archive', 'ARCHIVAGE', `Contrat ${c.reference} archivé`)}>🗄 Archiver</button>
            </>
          )}
          {currentUser!.role === 'admin' && (
            <button className="btn danger" onClick={() => { if (confirm('Supprimer définitivement ce contrat ?')) { deleteContract(c.id); navigate('/contrats') } }}>🗑</button>
          )}
        </div>
      </div>

      <div className="grid" style={{ gridTemplateColumns: '300px 1fr', alignItems: 'start' }}>
        <Card title="Métadonnées">
          <dl className="kv" style={{ gridTemplateColumns: '110px 1fr' }}>
            <dt>Référence</dt><dd>{c.reference}</dd>
            <dt>Type</dt><dd>{c.type}</dd>
            <dt>Entité</dt><dd>{c.entity}</dd>
            <dt>Partie</dt><dd>{c.counterparty}</dd>
            <dt>Montant</dt><dd>{fmtMoney(c.amount, c.currency)}</dd>
            <dt>Début</dt><dd>{fmtDate(c.startDate)}</dd>
            <dt>Échéance</dt><dd>{fmtDate(c.endDate)}</dd>
            <dt>Demandeur</dt><dd>{userName(c.createdBy)}</dd>
            <dt>Juriste</dt><dd>{userName(c.assignedTo)}</dd>
            <dt>Version</dt><dd>v{latest.version}</dd>
            {c.fileName && (<><dt>Fichier</dt><dd>📎 {c.fileName}</dd></>)}
          </dl>
          {c.description && <p style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 0 }}>{c.description}</p>}
        </Card>

        <div>
          <div className="tabs" style={{ background: '#fff', borderRadius: '10px 10px 0 0', border: '1px solid var(--border)', borderBottom: 'none', paddingTop: 4 }}>
            {([['doc', '📄 Document'], ['validation', `✅ Validation (${c.validationSteps.length})`], ['versions', `🗂 Versions (${c.versions.length})`], ['historique', `🧾 Historique (${history.length})`]] as const).map(([k, l]) => (
              <button key={k} className={`tab ${tab === k ? 'active' : ''}`} onClick={() => setTab(k)}>{l}</button>
            ))}
          </div>
          <Card className="no-round-top">
            {tab === 'doc' && (
              <>
                <div className="btn-row" style={{ marginBottom: 12 }}>
                  {(isLegal || c.createdBy === currentUser!.id) && !editing && ['brouillon', 'en_redaction', 'soumis'].includes(c.status) && (
                    <button className="btn sm" onClick={() => { setEditing(true); setEditContent(latest.content); setEditNote('') }}>✏️ Modifier (nouvelle version)</button>
                  )}
                </div>
                {editing ? (
                  <>
                    <Field label="Contenu du contrat">
                      <textarea rows={16} value={editContent} onChange={(e) => setEditContent(e.target.value)} style={{ fontFamily: 'Georgia, serif' }} />
                    </Field>
                    <Field label="Note de version">
                      <input value={editNote} onChange={(e) => setEditNote(e.target.value)} placeholder="Ex. Ajout clause de confidentialité" />
                    </Field>
                    <div className="btn-row">
                      <button className="btn gold" onClick={saveNewVersion}>💾 Enregistrer la version {latest.version + 1}</button>
                      <button className="btn ghost" onClick={() => setEditing(false)}>Annuler</button>
                    </div>
                  </>
                ) : (
                  <div className="doc-preview">{latest.content}</div>
                )}
              </>
            )}

            {tab === 'validation' && (
              <>
                {c.validationSteps.length === 0 && <Empty icon="🔀" text="Ce contrat n'a pas encore été soumis à un circuit de validation." />}
                {c.validationSteps.length > 0 && (
                  <ul className="timeline">
                    {[...c.validationSteps].sort((a, b) => a.order - b.order).map((s) => (
                      <li key={s.order}>
                        <b>{s.label}</b> — {userName(s.validatorId)}{' '}
                        {s.status === 'pending' && <Badge color="orange">En attente</Badge>}
                        {s.status === 'approved' && <Badge color="green">Approuvé</Badge>}
                        {s.status === 'rejected' && <Badge color="red">Rejeté</Badge>}
                        {s.status === 'changes_requested' && <Badge color="violet">Modifications demandées</Badge>}
                        {s.comment && <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--muted)' }}>💬 {s.comment}</p>}
                        {s.actedAt && <div className="t-when">{new Date(s.actedAt).toLocaleString('fr-FR')}</div>}
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )}

            {tab === 'versions' && (
              <>
                {c.versions.length >= 2 && (
                  <div className="btn-row" style={{ marginBottom: 14 }}>
                    <button className="btn ghost sm" onClick={() => setCompare([c.versions.length - 2, c.versions.length - 1])}>
                      🔍 Comparer les deux dernières versions
                    </button>
                  </div>
                )}
                <div className="table-wrap">
                  <table className="tbl">
                    <thead><tr><th>Version</th><th>Auteur</th><th>Date</th><th>Note</th><th></th></tr></thead>
                    <tbody>
                      {[...c.versions].reverse().map((val, idx) => (
                        <tr key={val.version}>
                          <td><b>v{val.version}</b> {idx === 0 && <Badge color="gold">Courante</Badge>}</td>
                          <td>{userName(val.createdBy)}</td>
                          <td>{new Date(val.createdAt).toLocaleString('fr-FR')}</td>
                          <td>{val.note ?? '—'}</td>
                          <td><button className="btn ghost sm" onClick={() => download(`${c.reference}_v${val.version}.txt`, val.content)}>⬇</button></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {compare && (
                  <div style={{ marginTop: 16 }}>
                    <h4 style={{ marginBottom: 10 }}>Comparaison v{c.versions[compare[0]].version} → v{c.versions[compare[1]].version}</h4>
                    <DiffView oldText={c.versions[compare[0]].content} newText={c.versions[compare[1]].content} />
                  </div>
                )}
              </>
            )}

            {tab === 'historique' && (
              <>
                {history.length === 0 && <Empty icon="🧾" text="Aucune action tracée pour ce contrat." />}
                <ul className="timeline">
                  {history.map((l) => (
                    <li key={l.id}>
                      <b>{l.action.replaceAll('_', ' ')}</b> — {l.details}
                      <div className="t-when">{userName(l.userId)} · {new Date(l.createdAt).toLocaleString('fr-FR')}</div>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </Card>
        </div>
      </div>

      {decision && (
        <Modal
          title={decision === 'approved' ? 'Approuver le contrat' : decision === 'rejected' ? 'Rejeter le contrat' : 'Demander des modifications'}
          onClose={() => setDecision(null)}
          footer={
            <>
              <button className="btn ghost" onClick={() => setDecision(null)}>Annuler</button>
              <button
                className={`btn ${decision === 'approved' ? 'success' : decision === 'rejected' ? 'danger' : ''}`}
                onClick={() => { actOnValidation(c.id, decision, comment); setDecision(null) }}>
                Confirmer
              </button>
            </>
          }>
          <p style={{ marginTop: 0 }}>
            {c.reference} — <b>{c.title}</b> ({fmtMoney(c.amount, c.currency)})
          </p>
          <Field label="Commentaire" hint={decision === 'approved' ? 'Optionnel' : 'Recommandé : précisez la raison pour le demandeur.'}>
            <textarea rows={4} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Votre commentaire…" />
          </Field>
        </Modal>
      )}

      <p style={{ marginTop: 18 }}>
        <Link to="/contrats">← Retour à la liste des contrats</Link>
      </p>
    </>
  )
}
