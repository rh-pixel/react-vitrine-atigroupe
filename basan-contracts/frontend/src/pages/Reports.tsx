import { useApp, useUserName } from '../store/AppStore'
import { BarRow, Card, Donut, StatCard } from '../components/ui'
import { CONTRACT_TYPES, ENTITIES, STATUS_LABELS } from '../types'

function downloadReport(name: string, content: string) {
  const blob = new Blob(['﻿' + content], { type: 'text/plain;charset=utf-8' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  a.click()
  URL.revokeObjectURL(a.href)
}

/** Rapports et pilotage : indicateurs clés, répartitions, export. */
export default function Reports() {
  const { db } = useApp()
  const userName = useUserName()
  const cs = db.contracts

  const totalAmount = cs.filter((c) => ['actif', 'signe', 'valide'].includes(c.status)).reduce((s, c) => s + c.amount, 0)
  const validated = cs.filter((c) => c.validationSteps.length > 0)
  const approved = validated.filter((c) => c.validationSteps.every((s) => s.status === 'approved') || ['valide', 'signe', 'actif'].includes(c.status))
  const tauxValidation = validated.length ? Math.round((approved.length / validated.length) * 100) : 0

  const byEntity = ENTITIES.map((e) => ({ label: e, value: cs.filter((c) => c.entity === e).length })).filter((x) => x.value > 0)
  const byType = CONTRACT_TYPES.map((t) => ({ label: t.replace('Contrat ', '').replace('Convention ', 'Conv. '), value: cs.filter((c) => c.type === t).length })).filter((x) => x.value > 0)
  const maxE = Math.max(...byEntity.map((b) => b.value), 1)
  const maxT = Math.max(...byType.map((b) => b.value), 1)

  const statusData = [
    { label: 'Actifs / signés', value: cs.filter((c) => ['actif', 'signe'].includes(c.status)).length, color: '#15803d' },
    { label: 'En cours de traitement', value: cs.filter((c) => ['soumis', 'en_redaction', 'en_validation', 'brouillon', 'valide'].includes(c.status)).length, color: '#c2410c' },
    { label: 'Terminés / rejetés', value: cs.filter((c) => ['expire', 'rejete', 'resilie', 'archive'].includes(c.status)).length, color: '#64748b' },
  ].filter((d) => d.value > 0)

  const exportTxt = () => {
    const lines = [
      `RAPPORT CONTRACTUEL — ${db.settings.organisation}`,
      `Généré le ${new Date().toLocaleString('fr-FR')}`,
      ''.padEnd(60, '─'),
      `Contrats au référentiel : ${cs.length}`,
      `Montant engagé (contrats actifs) : ${totalAmount.toLocaleString('fr-FR')} €`,
      `Taux de validation : ${tauxValidation} %`,
      '',
      'RÉPARTITION PAR STATUT',
      ...Object.entries(STATUS_LABELS).map(([k, l]) => `  ${l} : ${cs.filter((c) => c.status === k).length}`),
      '',
      'RÉPARTITION PAR ENTITÉ',
      ...byEntity.map((b) => `  ${b.label} : ${b.value}`),
      '',
      'DÉTAIL DES CONTRATS',
      ...cs.map((c) => `  ${c.reference} | ${c.title} | ${STATUS_LABELS[c.status]} | ${c.amount.toLocaleString('fr-FR')} € | échéance ${c.endDate} | ${userName(c.createdBy)}`),
    ]
    downloadReport(`rapport_contrats_${new Date().toISOString().slice(0, 10)}.txt`, lines.join('\n'))
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Rapports & statistiques</h1>
          <div className="sub">Indicateurs clés de performance du référentiel contractuel.</div>
        </div>
        <div className="btn-row">
          <button className="btn ghost" onClick={exportTxt}>⬇ Export rapport (TXT)</button>
          <button className="btn ghost" onClick={() => window.print()}>🖨 Imprimer / PDF</button>
        </div>
      </div>

      <div className="grid cols-4">
        <StatCard icon="📁" value={cs.length} label="Contrats au référentiel" tint="var(--blue-bg)" />
        <StatCard icon="💶" value={`${Math.round(totalAmount / 1000)} k€`} label="Montant engagé (actifs)" tint="var(--gold-soft)" />
        <StatCard icon="✅" value={`${tauxValidation} %`} label="Taux de validation" tint="var(--green-bg)" />
        <StatCard icon="⏱" value={cs.filter((c) => c.status === 'en_validation').length} label="En cours de validation" tint="var(--orange-bg)" />
      </div>

      <div className="grid cols-2" style={{ marginTop: 16 }}>
        <Card title="Répartition globale">
          <Donut data={statusData} />
        </Card>
        <Card title="Volume par entité">
          {byEntity.map((b) => <BarRow key={b.label} label={b.label} value={b.value} max={maxE} color="#24466e" />)}
        </Card>
      </div>

      <div className="grid cols-2" style={{ marginTop: 16 }}>
        <Card title="Volume par type de contrat">
          {byType.map((b) => <BarRow key={b.label} label={b.label} value={b.value} max={maxT} color="#c9a227" />)}
        </Card>
        <Card title="Activité de validation">
          <BarRow label="Circuits lancés" value={validated.length} max={Math.max(validated.length, 1)} />
          <BarRow label="Approuvés" value={approved.length} max={Math.max(validated.length, 1)} color="#15803d" />
          <BarRow label="Rejetés" value={cs.filter((c) => c.status === 'rejete').length} max={Math.max(validated.length, 1)} color="#b91c1c" />
          <BarRow label="En attente" value={cs.filter((c) => c.status === 'en_validation').length} max={Math.max(validated.length, 1)} color="#c2410c" />
        </Card>
      </div>
    </>
  )
}
