import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../../store/AppStore'
import { Card, Field } from '../../components/ui'
import { CONTRACT_TYPES, ENTITIES } from '../../types'
import type { ContractType } from '../../types'

/** Dépôt d'un contrat déjà rempli (fichier externe) pour archivage et traitement. */
export default function Deposit() {
  const { addContract, currentUser } = useApp()
  const navigate = useNavigate()
  const [file, setFile] = useState<File | null>(null)
  const [fileText, setFileText] = useState('')
  const [title, setTitle] = useState('')
  const [type, setType] = useState<ContractType>(CONTRACT_TYPES[0])
  const [entity, setEntity] = useState<string>(currentUser?.entity ?? ENTITIES[0])
  const [counterparty, setCounterparty] = useState('')
  const [endDate, setEndDate] = useState('')
  const [drag, setDrag] = useState(false)

  const onFile = (f: File) => {
    setFile(f)
    if (!title) setTitle(f.name.replace(/\.[^.]+$/, ''))
    if (f.type.startsWith('text/') || f.name.endsWith('.txt') || f.name.endsWith('.md')) {
      f.text().then(setFileText).catch(() => setFileText(''))
    } else {
      setFileText('')
    }
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!file) return
    const c = addContract({
      title, type, entity, counterparty,
      description: `Contrat déposé (fichier : ${file.name})`,
      amount: 0, currency: 'EUR',
      startDate: new Date().toISOString().slice(0, 10),
      endDate: endDate || new Date().toISOString().slice(0, 10),
      status: 'soumis',
      createdBy: currentUser!.id,
      assignedTo: null, templateId: null,
      versions: [{ version: 1, content: fileText || `[Document déposé : ${file.name} — ${(file.size / 1024).toFixed(1)} Ko]`, createdBy: currentUser!.id, createdAt: new Date().toISOString(), note: 'Dépôt initial' }],
      validationSteps: [],
      fileName: file.name,
    })
    navigate(`/contrats/${c.id}`)
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Déposer un contrat rempli</h1>
          <div className="sub">Déposez un contrat déjà complété (fichier externe) pour archivage et traitement par le service juridique.</div>
        </div>
      </div>
      <div className="grid cols-2">
        <Card title="1 — Fichier du contrat">
          <label
            className={`upload-zone ${drag ? 'drag' : ''}`}
            onDragOver={(e) => { e.preventDefault(); setDrag(true) }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => { e.preventDefault(); setDrag(false); const f = e.dataTransfer.files[0]; if (f) onFile(f) }}
            style={{ display: 'block' }}
          >
            <div style={{ fontSize: 36 }}>📤</div>
            {file ? (
              <>
                <b style={{ color: 'var(--navy)' }}>{file.name}</b>
                <div>{(file.size / 1024).toFixed(1)} Ko — cliquez pour remplacer</div>
              </>
            ) : (
              <>
                <b style={{ color: 'var(--navy)' }}>Glissez-déposez votre fichier ici</b>
                <div>ou cliquez pour parcourir (PDF, DOCX, TXT — max 20 Mo)</div>
              </>
            )}
            <input type="file" hidden accept=".pdf,.doc,.docx,.txt,.md,.png,.jpg" onChange={(e) => { const f = e.target.files?.[0]; if (f) onFile(f) }} />
          </label>
          {fileText && (
            <div style={{ marginTop: 14 }}>
              <div className="hint" style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 6 }}>Aperçu du contenu extrait :</div>
              <div className="doc-preview" style={{ maxHeight: 180, fontSize: 12.5 }}>{fileText.slice(0, 1200)}</div>
            </div>
          )}
        </Card>
        <Card title="2 — Métadonnées du contrat">
          <form onSubmit={submit}>
            <Field label="Titre du contrat">
              <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex. Contrat de maintenance 2026" />
            </Field>
            <div className="form-row">
              <Field label="Type de contrat">
                <select value={type} onChange={(e) => setType(e.target.value as ContractType)}>
                  {CONTRACT_TYPES.map((t) => <option key={t}>{t}</option>)}
                </select>
              </Field>
              <Field label="Entité concernée">
                <select value={entity} onChange={(e) => setEntity(e.target.value)}>
                  {ENTITIES.map((en) => <option key={en}>{en}</option>)}
                </select>
              </Field>
            </div>
            <div className="form-row">
              <Field label="Partie co-contractante">
                <input required value={counterparty} onChange={(e) => setCounterparty(e.target.value)} placeholder="Ex. Société XYZ" />
              </Field>
              <Field label="Date d'échéance">
                <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
              </Field>
            </div>
            <button className="btn gold" type="submit" disabled={!file}>📤 Déposer et transmettre au juridique</button>
          </form>
        </Card>
      </div>
    </>
  )
}
