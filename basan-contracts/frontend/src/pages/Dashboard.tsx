import { Link } from 'react-router-dom'
import { daysUntil, fmtDate, fmtMoney, useApp, useUserName } from '../store/AppStore'
import { BarRow, Card, Donut, Empty, StatCard, StatusBadge } from '../components/ui'
import type { Contract } from '../types'
import { CONTRACT_TYPES, STATUS_LABELS } from '../types'

function ContractsMiniTable({ rows, emptyText }: { rows: Contract[]; emptyText: string }) {
  const userName = useUserName()
  if (rows.length === 0) return <Empty text={emptyText} />
  return (
    <div className="table-wrap">
      <table className="tbl">
        <thead>
          <tr><th>Référence</th><th>Contrat</th><th>Statut</th><th>Échéance</th><th></th></tr>
        </thead>
        <tbody>
          {rows.map((c) => (
            <tr key={c.id}>
              <td>{c.reference}</td>
              <td>
                <div className="row-title">{c.title}</div>
                <div className="row-sub">{c.type} · {userName(c.createdBy)}</div>
              </td>
              <td><StatusBadge status={c.status} /></td>
              <td>{fmtDate(c.endDate)}</td>
              <td><Link className="btn ghost sm" to={`/contrats/${c.id}`}>Ouvrir</Link></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function EcheancesCard({ contracts }: { contracts: Contract[] }) {
  const soon = contracts
    .filter((c) => ['actif', 'signe', 'valide'].includes(c.status))
    .map((c) => ({ c, d: daysUntil(c.endDate) }))
    .filter((x) => x.d <= 90)
    .sort((a, b) => a.d - b.d)
    .slice(0, 6)
  return (
    <Card title="Échéances à venir" actions={<Link className="btn ghost sm" to="/calendrier">Calendrier</Link>}>
      {soon.length === 0 && <Empty icon="⏰" text="Aucune échéance dans les 90 prochains jours" />}
      {soon.map(({ c, d }) => (
        <div key={c.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
          <div>
            <Link to={`/contrats/${c.id}`} style={{ fontWeight: 600 }}>{c.title}</Link>
            <div className="row-sub">{c.reference} · {fmtDate(c.endDate)}</div>
          </div>
          <span className={`badge ${d < 0 ? 'red' : d <= 15 ? 'red' : d <= 30 ? 'orange' : 'blue'}`}>
            {d < 0 ? `Dépassée de ${-d} j` : `J-${d}`}
          </span>
        </div>
      ))}
    </Card>
  )
}

// ─── Client ───
function ClientDashboard() {
  const { db, currentUser } = useApp()
  const mine = db.contracts.filter((c) => c.createdBy === currentUser!.id)
  const enCours = mine.filter((c) => !['archive', 'expire', 'resilie', 'rejete'].includes(c.status))
  const actions = mine.filter((c) => ['brouillon', 'rejete'].includes(c.status))
  return (
    <>
      <div className="page-head">
        <div>
          <h1>Bonjour, {currentUser!.fullName.split(' ')[0]} 👋</h1>
          <div className="sub">Voici l'état de vos contrats et les actions qui vous attendent.</div>
        </div>
        <Link className="btn gold" to="/contrats/nouveau">✏️ Créer une demande de contrat</Link>
      </div>
      <div className="grid cols-4">
        <StatCard icon="📁" value={mine.length} label="Mes contrats" tint="var(--blue-bg)" />
        <StatCard icon="🔄" value={enCours.length} label="En cours" tint="var(--violet-bg)" />
        <StatCard icon="⚠️" value={actions.length} label="Actions requises" tint="var(--orange-bg)" />
        <StatCard icon="⏰" value={mine.filter((c) => daysUntil(c.endDate) >= 0 && daysUntil(c.endDate) <= 30 && ['actif', 'signe'].includes(c.status)).length} label="Échéances < 30 j" tint="var(--red-bg)" />
      </div>
      <div className="grid cols-2" style={{ marginTop: 16 }}>
        <Card title="Mes derniers contrats" actions={<Link className="btn ghost sm" to="/contrats">Tout voir</Link>}>
          <ContractsMiniTable rows={mine.slice(0, 5)} emptyText="Vous n'avez pas encore de contrat. Créez votre première demande !" />
        </Card>
        <EcheancesCard contracts={mine} />
      </div>
    </>
  )
}

// ─── Juridique ───
function LegalDashboard() {
  const { db, currentUser } = useApp()
  const cs = db.contracts
  const entrantes = cs.filter((c) => c.status === 'soumis')
  const redaction = cs.filter((c) => c.status === 'en_redaction')
  const validation = cs.filter((c) => c.status === 'en_validation')
  const attente = validation.filter((c) => c.validationSteps.some((s) => s.status === 'pending' && s.role === 'juridique'))
  return (
    <>
      <div className="page-head">
        <div>
          <h1>Espace juridique</h1>
          <div className="sub">Pilotage des demandes, rédactions et validations en cours.</div>
        </div>
        <div className="btn-row">
          <Link className="btn ghost" to="/bibliotheque">📚 Bibliothèque</Link>
          <Link className="btn gold" to="/contrats/nouveau">✏️ Créer un contrat</Link>
        </div>
      </div>
      <div className="grid cols-4">
        <StatCard icon="📥" value={entrantes.length} label="Demandes entrantes" tint="var(--blue-bg)" />
        <StatCard icon="✍️" value={redaction.length} label="En rédaction" tint="var(--violet-bg)" />
        <StatCard icon="🔀" value={validation.length} label="En circuit de validation" tint="var(--orange-bg)" />
        <StatCard icon="✅" value={attente.length} label="À valider (juridique)" tint="var(--green-bg)" />
      </div>
      <div className="grid cols-2" style={{ marginTop: 16 }}>
        <Card title="Demandes entrantes à traiter" actions={<Link className="btn ghost sm" to="/contrats?statut=soumis">Tout voir</Link>}>
          <ContractsMiniTable rows={entrantes.slice(0, 5)} emptyText="Aucune demande entrante — tout est à jour ✨" />
        </Card>
        <Card title="Dossiers en rédaction" actions={<Link className="btn ghost sm" to="/contrats?statut=en_redaction">Tout voir</Link>}>
          <ContractsMiniTable rows={redaction.slice(0, 5)} emptyText="Aucun dossier en cours de rédaction" />
        </Card>
      </div>
      <div style={{ marginTop: 16 }}>
        <EcheancesCard contracts={cs.filter((c) => c.assignedTo === currentUser!.id || true)} />
      </div>
    </>
  )
}

// ─── N+1 ───
function N1Dashboard() {
  const { db, currentUser } = useApp()
  const userName = useUserName()
  const teamIds = db.users.filter((u) => u.managerId === currentUser!.id).map((u) => u.id)
  const teamContracts = db.contracts.filter((c) => teamIds.includes(c.createdBy))
  const toValidate = db.contracts.filter((c) =>
    c.status === 'en_validation' &&
    [...c.validationSteps].sort((a, b) => a.order - b.order).find((s) => s.status === 'pending')?.validatorId === currentUser!.id,
  )
  return (
    <>
      <div className="page-head">
        <div>
          <h1>Pilotage des validations d'équipe</h1>
          <div className="sub">Vous êtes le premier niveau de contrôle du circuit de validation.</div>
        </div>
        <Link className="btn gold" to="/validations">✅ File de validation ({toValidate.length})</Link>
      </div>
      <div className="grid cols-4">
        <StatCard icon="👥" value={teamIds.length} label="Collaborateurs rattachés" tint="var(--blue-bg)" />
        <StatCard icon="📁" value={teamContracts.length} label="Contrats de l'équipe" tint="var(--violet-bg)" />
        <StatCard icon="🕐" value={toValidate.length} label="En attente de ma validation" tint="var(--orange-bg)" />
        <StatCard icon="✅" value={db.contracts.filter((c) => c.validationSteps.some((s) => s.validatorId === currentUser!.id && s.status === 'approved')).length} label="Validés par moi" tint="var(--green-bg)" />
      </div>
      <div className="grid cols-2" style={{ marginTop: 16 }}>
        <Card title="Contrats en attente de validation">
          {toValidate.length === 0 && <Empty icon="🎉" text="Aucune validation en attente" />}
          {toValidate.map((c) => (
            <div key={c.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
              <div>
                <div className="row-title">{c.title}</div>
                <div className="row-sub">{c.reference} · {c.type} · demandé par {userName(c.createdBy)} · {fmtMoney(c.amount, c.currency)}</div>
              </div>
              <Link className="btn sm" to={`/contrats/${c.id}`}>Examiner</Link>
            </div>
          ))}
        </Card>
        <Card title="Contrats de mon équipe" actions={<Link className="btn ghost sm" to="/contrats">Tout voir</Link>}>
          <ContractsMiniTable rows={teamContracts.slice(0, 5)} emptyText="Aucun contrat pour vos collaborateurs" />
        </Card>
      </div>
    </>
  )
}

// ─── Admin ───
function AdminDashboard() {
  const { db } = useApp()
  const cs = db.contracts
  const actifs = cs.filter((c) => ['actif', 'signe'].includes(c.status))
  const byType = CONTRACT_TYPES.map((t) => ({ label: t.replace('Contrat ', '').replace('Convention ', 'Conv. '), value: cs.filter((c) => c.type === t).length }))
    .filter((x) => x.value > 0)
    .sort((a, b) => b.value - a.value)
  const maxType = Math.max(...byType.map((b) => b.value), 1)
  const statusData = [
    { label: 'Actifs / signés', value: actifs.length, color: '#15803d' },
    { label: 'En validation', value: cs.filter((c) => c.status === 'en_validation').length, color: '#c2410c' },
    { label: 'En rédaction / soumis', value: cs.filter((c) => ['soumis', 'en_redaction', 'brouillon'].includes(c.status)).length, color: '#6d28d9' },
    { label: 'Expirés / rejetés', value: cs.filter((c) => ['expire', 'rejete', 'resilie'].includes(c.status)).length, color: '#b91c1c' },
    { label: 'Archivés', value: cs.filter((c) => c.status === 'archive').length, color: '#64748b' },
  ].filter((d) => d.value > 0)
  const pendingUsers = db.users.filter((u) => u.status === 'pending')

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Dashboard administrateur</h1>
          <div className="sub">Vue d'ensemble de la santé du système contractuel du Groupe.</div>
        </div>
        <Link className="btn gold" to="/admin/utilisateurs">👥 Gérer les utilisateurs</Link>
      </div>
      {pendingUsers.length > 0 && (
        <div className="alert warn">
          👤 {pendingUsers.length} compte(s) en attente de validation — <Link to="/admin/utilisateurs" style={{ fontWeight: 700 }}>traiter maintenant</Link>
        </div>
      )}
      <div className="grid cols-4">
        <StatCard icon="👥" value={db.users.filter((u) => u.status === 'active').length} label="Utilisateurs actifs" tint="var(--blue-bg)" />
        <StatCard icon="📁" value={cs.length} label="Contrats au référentiel" tint="var(--violet-bg)" />
        <StatCard icon="📚" value={db.templates.filter((t) => t.status === 'publie').length} label="Modèles publiés" tint="var(--gold-soft)" />
        <StatCard icon="✅" value={actifs.length} label="Contrats actifs" tint="var(--green-bg)" />
      </div>
      <div className="grid cols-2" style={{ marginTop: 16 }}>
        <Card title="Répartition par statut">
          <Donut data={statusData} />
        </Card>
        <Card title="Volume par type de contrat">
          {byType.map((b) => <BarRow key={b.label} label={b.label} value={b.value} max={maxType} />)}
        </Card>
      </div>
      <div className="grid cols-2" style={{ marginTop: 16 }}>
        <EcheancesCard contracts={cs} />
        <Card title="Dernières activités" actions={<Link className="btn ghost sm" to="/admin/audit">Journal complet</Link>}>
          <ul className="timeline">
            {db.auditLogs.slice(0, 6).map((l) => (
              <li key={l.id}>
                <b>{l.action.replaceAll('_', ' ')}</b> — {l.details}
                <div className="t-when">{new Date(l.createdAt).toLocaleString('fr-FR')}</div>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  )
}

export default function Dashboard() {
  const { currentUser } = useApp()
  switch (currentUser?.role) {
    case 'admin': return <AdminDashboard />
    case 'juridique': return <LegalDashboard />
    case 'n1': return <N1Dashboard />
    default: return <ClientDashboard />
  }
}
