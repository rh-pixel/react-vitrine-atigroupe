import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../store/AppStore'
import { Card, Field } from '../components/ui'
import { CONTRACT_TYPES, ENTITIES } from '../types'
import type { ContractType } from '../types'

/**
 * Conversion d'un fichier image / scan en contrat modifiable.
 * Version front : lecture du fichier + zone d'édition du texte extrait.
 * (L'extraction OCR réelle sera assurée côté serveur — service Python/Tesseract.)
 */
export default function Scan() {
  const { addContract, currentUser } = useApp()
  const navigate = useNavigate()
  const [file, setFile] = useState<File | null>(null)
  const [imgUrl, setImgUrl] = useState('')
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [title, setTitle] = useState('')
  const [type, setType] = useState<ContractType>(CONTRACT_TYPES[0])
  const [entity, setEntity] = useState<string>(currentUser?.entity ?? ENTITIES[0])
  const [counterparty, setCounterparty] = useState('')
  const [drag, setDrag] = useState(false)

  const onFile = (f: File) => {
    setFile(f)
    setTitle(f.name.replace(/\.[^.]+$/, ''))
    if (f.type.startsWith('image/')) setImgUrl(URL.createObjectURL(f))
    else setImgUrl('')
    setBusy(true)
    // Simulation de l'appel au service OCR (sera remplacé par POST /api/ocr)
    setTimeout(() => {
      if (f.type.startsWith('text/') || f.name.endsWith('.txt')) {
        f.text().then((t) => { setText(t); setBusy(false) })
      } else {
        setText(
          `CONTRAT NUMÉRISÉ — ${f.name}\n\n[Texte extrait par OCR — à vérifier et corriger]\n\nEntre les soussignés :\n— Le Groupe BASAN, d'une part,\n— …, d'autre part.\n\nArticle 1 — Objet\n…\n\nArticle 2 — Durée\n…\n\nFait à …, le …`,
        )
        setBusy(false)
      }
    }, 900)
  }

  const save = () => {
    const c = addContract({
      title: title || 'Contrat numérisé',
      type, entity, counterparty: counterparty || '—',
      description: `Contrat numérisé depuis ${file?.name ?? 'un scan'}`,
      amount: 0, currency: 'EUR',
      startDate: new Date().toISOString().slice(0, 10),
      endDate: new Date().toISOString().slice(0, 10),
      status: 'en_redaction',
      createdBy: currentUser!.id,
      assignedTo: currentUser!.id,
      templateId: null,
      versions: [{ version: 1, content: text, createdBy: currentUser!.id, createdAt: new Date().toISOString(), note: 'Import par numérisation (OCR)' }],
      validationSteps: [],
      fileName: file?.name,
    })
    navigate(`/contrats/${c.id}`)
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Numériser un contrat (scan)</h1>
          <div className="sub">Importez un fichier image ou scan : la plateforme le convertit en document éditable.</div>
        </div>
      </div>
      <div className="grid cols-2">
        <Card title="1 — Fichier source">
          <label
            className={`upload-zone ${drag ? 'drag' : ''}`}
            style={{ display: 'block' }}
            onDragOver={(e) => { e.preventDefault(); setDrag(true) }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => { e.preventDefault(); setDrag(false); const f = e.dataTransfer.files[0]; if (f) onFile(f) }}
          >
            <div style={{ fontSize: 36 }}>📷</div>
            {file ? <b style={{ color: 'var(--navy)' }}>{file.name}</b> : (
              <>
                <b style={{ color: 'var(--navy)' }}>Glissez une image ou un scan ici</b>
                <div>PNG, JPG, PDF scanné, TXT — cliquez pour parcourir</div>
              </>
            )}
            <input type="file" hidden accept="image/*,.pdf,.txt" onChange={(e) => { const f = e.target.files?.[0]; if (f) onFile(f) }} />
          </label>
          {imgUrl && <img src={imgUrl} alt="Aperçu du scan" style={{ maxWidth: '100%', marginTop: 14, borderRadius: 8, border: '1px solid var(--border)' }} />}
          {busy && <div className="alert info" style={{ marginTop: 14 }}>⏳ Extraction du texte en cours…</div>}
        </Card>
        <Card title="2 — Texte extrait (modifiable)">
          <textarea
            rows={14}
            style={{ width: '100%', fontFamily: 'Georgia, serif', fontSize: 13.5, border: '1px solid var(--border)', borderRadius: 8, padding: 12 }}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Le texte extrait du document apparaîtra ici…"
          />
          <div className="form-row" style={{ marginTop: 12 }}>
            <Field label="Titre du contrat">
              <input value={title} onChange={(e) => setTitle(e.target.value)} />
            </Field>
            <Field label="Type">
              <select value={type} onChange={(e) => setType(e.target.value as ContractType)}>
                {CONTRACT_TYPES.map((t) => <option key={t}>{t}</option>)}
              </select>
            </Field>
          </div>
          <div className="form-row">
            <Field label="Entité">
              <select value={entity} onChange={(e) => setEntity(e.target.value)}>
                {ENTITIES.map((en) => <option key={en}>{en}</option>)}
              </select>
            </Field>
            <Field label="Partie co-contractante">
              <input value={counterparty} onChange={(e) => setCounterparty(e.target.value)} />
            </Field>
          </div>
          <button className="btn gold" disabled={!text.trim()} onClick={save}>💾 Créer le contrat modifiable</button>
        </Card>
      </div>
    </>
  )
}
