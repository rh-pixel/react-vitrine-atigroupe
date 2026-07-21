import { useState } from 'react'
import { useApp, useUserName } from '../../store/AppStore'
import { Card } from '../../components/ui'
import { STATUS_LABELS } from '../../types'
import type { Contract } from '../../types'

function download(name: string, content: string, mime = 'text/plain') {
  const blob = new Blob(['﻿' + content], { type: `${mime};charset=utf-8` })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  a.click()
  URL.revokeObjectURL(a.href)
}

/** Parse CSV séparé par ; (colonnes : reference;titre;type;entite;partie;statut;montant;devise;debut;fin) */
function parseCsv(text: string): Partial<Contract>[] {
  const lines = text.replace(/^﻿/, '').split(/\r?\n/).filter((l) => l.trim())
  if (lines.length < 2) return []
  const sep = lines[0].includes(';') ? ';' : ','
  const head = lines[0].split(sep).map((h) => h.trim().toLowerCase())
  const col = (row: string[], ...names: string[]) => {
    for (const n of names) {
      const i = head.indexOf(n)
      if (i >= 0) return row[i]?.trim()
    }
    return undefined
  }
  return lines.slice(1).map((l) => {
    const row = l.split(sep)
    return {
      reference: col(row, 'reference', 'référence', 'ref'),
      title: col(row, 'titre', 'title', 'nom'),
      type: col(row, 'type') as Contract['type'],
      entity: col(row, 'entite', 'entité', 'entity'),
      counterparty: col(row, 'partie', 'contrepartie', 'counterparty'),
      status: col(row, 'statut', 'status') as Contract['status'],
      amount: Number(col(row, 'montant', 'amount') ?? 0),
      currency: col(row, 'devise', 'currency') ?? 'EUR',
      startDate: col(row, 'debut', 'début', 'startdate'),
      endDate: col(row, 'fin', 'echeance', 'échéance', 'enddate'),
      description: col(row, 'description'),
    }
  })
}

/** Import/Export massifs des contrats — migrations, audits, synchronisation avec des systèmes externes. */
export default function ImportExport() {
  const { db, importContracts } = useApp()
  const userName = useUserName()
  const [report, setReport] = useState<{ ok: number; ko: number } | null>(null)
  const [preview, setPreview] = useState<Partial<Contract>[]>([])
  const [drag, setDrag] = useState(false)

  const onFile = async (f: File) => {
    const text = await f.text()
    const rows = parseCsv(text)
    setPreview(rows)
    setReport(null)
  }

  const doImport = () => {
    const valid = preview.filter((r) => r.title)
    const n = importContracts(valid)
    setReport({ ok: n, ko: preview.length - valid.length })
    setPreview([])
  }

  const exportCsv = () => {
    const head = 'reference;titre;type;entite;partie;statut;montant;devise;debut;fin;demandeur'
    const lines = db.contracts.map((c) =>
      [c.reference, c.title, c.type, c.entity, c.counterparty, STATUS_LABELS[c.status], c.amount, c.currency, c.startDate, c.endDate, userName(c.createdBy)].join(';'),
    )
    download(`export_contrats_${new Date().toISOString().slice(0, 10)}.csv`, [head, ...lines].join('\n'), 'text/csv')
  }

  const modelCsv = () =>
    download('modele_import_contrats.csv',
      'reference;titre;type;entite;partie;statut;montant;devise;debut;fin;description\n' +
      ';Contrat exemple;Contrat fournisseur;BASAN Holding;Société XYZ;actif;15000;EUR;2026-01-01;2027-01-01;Exemple de ligne',
      'text/csv')

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Import / Export massifs</h1>
          <div className="sub">Migrations de données, audits périodiques et synchronisation avec des systèmes externes.</div>
        </div>
      </div>

      {report && (
        <div className={`alert ${report.ko ? 'warn' : 'success'}`}>
          ✅ Import terminé : {report.ok} contrat(s) importé(s){report.ko > 0 && ` — ${report.ko} ligne(s) ignorée(s) (titre manquant)`}.
        </div>
      )}

      <div className="grid cols-2">
        <Card title="⬆ Import massif (CSV)">
          <label
            className={`upload-zone ${drag ? 'drag' : ''}`} style={{ display: 'block' }}
            onDragOver={(e) => { e.preventDefault(); setDrag(true) }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => { e.preventDefault(); setDrag(false); const f = e.dataTransfer.files[0]; if (f) onFile(f) }}>
            <div style={{ fontSize: 36 }}>📥</div>
            <b style={{ color: 'var(--navy)' }}>Déposez un fichier CSV</b>
            <div>Colonnes : reference;titre;type;entite;partie;statut;montant;devise;debut;fin</div>
            <input type="file" hidden accept=".csv,.txt" onChange={(e) => { const f = e.target.files?.[0]; if (f) onFile(f) }} />
          </label>
          <div className="btn-row" style={{ marginTop: 12 }}>
            <button className="btn ghost sm" onClick={modelCsv}>⬇ Télécharger le modèle CSV</button>
          </div>
          {preview.length > 0 && (
            <>
              <h4 style={{ margin: '14px 0 8px' }}>Aperçu — {preview.length} ligne(s) détectée(s)</h4>
              <div className="table-wrap" style={{ maxHeight: 220, overflowY: 'auto' }}>
                <table className="tbl">
                  <thead><tr><th>Titre</th><th>Type</th><th>Partie</th><th>Fin</th><th>Valide</th></tr></thead>
                  <tbody>
                    {preview.slice(0, 20).map((r, i) => (
                      <tr key={i}>
                        <td>{r.title || <i style={{ color: 'var(--red)' }}>manquant</i>}</td>
                        <td>{r.type ?? '—'}</td>
                        <td>{r.counterparty ?? '—'}</td>
                        <td>{r.endDate ?? '—'}</td>
                        <td>{r.title ? '✅' : '❌'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <button className="btn gold" style={{ marginTop: 12 }} onClick={doImport}>
                📥 Importer {preview.filter((r) => r.title).length} contrat(s)
              </button>
            </>
          )}
        </Card>

        <Card title="⬇ Export massif">
          <p style={{ marginTop: 0, color: 'var(--muted)' }}>
            Exportez l'intégralité du référentiel ({db.contracts.length} contrats) pour reporting, audit ou sauvegarde.
          </p>
          <div className="btn-row">
            <button className="btn" onClick={exportCsv}>⬇ Export CSV</button>
            <button className="btn ghost" onClick={() => download('export_contrats.json', JSON.stringify(db.contracts, null, 2), 'application/json')}>⬇ Export JSON</button>
            <button className="btn ghost" onClick={() => download('export_referentiel_complet.json', JSON.stringify(db, null, 2), 'application/json')}>⬇ Sauvegarde complète</button>
          </div>
          <div className="alert info" style={{ marginTop: 16 }}>
            💡 Les exports PDF / DOCX / EXCEL seront générés côté serveur (service d'export) dans la version connectée à l'API.
          </div>
        </Card>
      </div>
    </>
  )
}
