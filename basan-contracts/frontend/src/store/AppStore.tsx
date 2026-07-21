import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import type {
  AppSettings, AuditLog, Clause, Contract, ContractStatus, Database,
  Notification, Role, Template, User, ValidationStep, Workflow, AlertSetting,
} from '../types'
import { buildSeed } from './seed'

// Couche de données simulée (localStorage). Chaque action est écrite pour être
// remplaçable 1:1 par un appel API REST (CodeIgniter 4) ultérieurement.

const DB_KEY = 'basan-contracts-db'
const SESSION_KEY = 'basan-contracts-session'

function loadDb(): Database {
  try {
    const raw = localStorage.getItem(DB_KEY)
    if (raw) return JSON.parse(raw) as Database
  } catch { /* seed */ }
  const db = buildSeed()
  localStorage.setItem(DB_KEY, JSON.stringify(db))
  return db
}

interface AppStore {
  db: Database
  currentUser: User | null
  login: (email: string, password: string) => { ok: boolean; error?: string }
  register: (fullName: string, email: string, password: string, entity: string) => { ok: boolean; error?: string }
  logout: () => void
  resetDemo: () => void

  nextId: () => number
  audit: (action: string, details: string, contractId?: number | null) => void
  notify: (userId: number, title: string, message: string, type?: Notification['type'], contractId?: number | null) => void
  markNotificationRead: (id: number) => void
  markAllNotificationsRead: () => void

  saveContract: (c: Contract) => void
  addContract: (c: Omit<Contract, 'id' | 'reference' | 'createdAt' | 'updatedAt'>) => Contract
  deleteContract: (id: number) => void
  actOnValidation: (contractId: number, decision: 'approved' | 'rejected' | 'changes_requested', comment: string) => void
  submitToValidation: (contractId: number, workflowId: number) => void

  saveTemplate: (t: Template) => void
  addTemplate: (t: Omit<Template, 'id' | 'createdAt' | 'updatedAt'>) => Template
  saveClause: (c: Clause) => void
  addClause: (c: Omit<Clause, 'id' | 'updatedAt'>) => void
  deleteClause: (id: number) => void

  saveUser: (u: User) => void
  saveWorkflow: (w: Workflow) => void
  addWorkflow: (w: Omit<Workflow, 'id'>) => void
  deleteWorkflow: (id: number) => void
  saveAlertSetting: (a: AlertSetting) => void
  saveSettings: (s: AppSettings) => void

  importContracts: (rows: Partial<Contract>[]) => number
}

const Ctx = createContext<AppStore | null>(null)

export function AppProvider({ children }: { children: ReactNode }) {
  const [db, setDb] = useState<Database>(loadDb)
  const [sessionUserId, setSessionUserId] = useState<number | null>(() => {
    const raw = sessionStorage.getItem(SESSION_KEY)
    return raw ? Number(raw) : null
  })

  const persist = useCallback((next: Database) => {
    setDb(next)
    localStorage.setItem(DB_KEY, JSON.stringify(next))
  }, [])

  const currentUser = useMemo(
    () => db.users.find((u) => u.id === sessionUserId) ?? null,
    [db.users, sessionUserId],
  )

  const store = useMemo<AppStore>(() => {
    const mutate = (fn: (draft: Database) => void) => {
      const draft: Database = JSON.parse(JSON.stringify(db))
      fn(draft)
      persist(draft)
    }

    const nextIdOf = (draft: Database) => ++draft.seq

    const pushAudit = (draft: Database, action: string, details: string, contractId: number | null = null, userId: number | null = sessionUserId) => {
      draft.auditLogs.unshift({ id: nextIdOf(draft), userId, contractId, action, details, createdAt: new Date().toISOString() })
    }

    const pushNotif = (draft: Database, userId: number, title: string, message: string, type: Notification['type'] = 'info', contractId: number | null = null) => {
      draft.notifications.unshift({ id: nextIdOf(draft), userId, contractId, type, title, message, read: false, createdAt: new Date().toISOString() })
    }

    const advanceValidation = (draft: Database, c: Contract) => {
      const pending = c.validationSteps.filter((s) => s.status === 'pending')
      if (pending.length === 0) {
        c.status = 'valide'
        pushNotif(draft, c.createdBy, 'Contrat validé', `Le contrat ${c.reference} a été validé par l'ensemble du circuit.`, 'validation', c.id)
        pushAudit(draft, 'VALIDATION_COMPLETE', `Circuit de validation terminé pour ${c.reference}`, c.id)
      }
    }

    return {
      db,
      currentUser,

      login(email, password) {
        const user = db.users.find((u) => u.email.toLowerCase() === email.toLowerCase().trim())
        if (!user || user.password !== password) return { ok: false, error: 'Identifiants invalides.' }
        if (user.status === 'pending') return { ok: false, error: 'Votre compte est en attente de validation par un administrateur.' }
        if (user.status === 'disabled') return { ok: false, error: 'Votre compte a été désactivé. Contactez un administrateur.' }
        setSessionUserId(user.id)
        sessionStorage.setItem(SESSION_KEY, String(user.id))
        mutate((d) => pushAudit(d, 'CONNEXION', `Connexion de ${user.fullName}`, null, user.id))
        return { ok: true }
      },

      register(fullName, email, password, entity) {
        if (db.users.some((u) => u.email.toLowerCase() === email.toLowerCase().trim()))
          return { ok: false, error: 'Un compte existe déjà avec cet email.' }
        mutate((d) => {
          const id = nextIdOf(d)
          d.users.push({ id, fullName, email: email.trim(), password, role: 'client', status: 'pending', entity, managerId: null, createdAt: new Date().toISOString() })
          pushAudit(d, 'INSCRIPTION', `Inscription de ${fullName} (${email}) — en attente de validation`, null, id)
          d.users.filter((u) => u.role === 'admin').forEach((a) => pushNotif(d, a.id, 'Nouveau compte à valider', `${fullName} attend la validation de son compte.`, 'compte'))
        })
        return { ok: true }
      },

      logout() {
        setSessionUserId(null)
        sessionStorage.removeItem(SESSION_KEY)
      },

      resetDemo() {
        const fresh = buildSeed()
        persist(fresh)
        setSessionUserId(null)
        sessionStorage.removeItem(SESSION_KEY)
      },

      nextId: () => {
        let id = 0
        mutate((d) => { id = nextIdOf(d) })
        return id
      },

      audit: (action, details, contractId = null) => mutate((d) => pushAudit(d, action, details, contractId)),
      notify: (userId, title, message, type = 'info', contractId = null) => mutate((d) => pushNotif(d, userId, title, message, type, contractId)),
      markNotificationRead: (id) => mutate((d) => { const n = d.notifications.find((x) => x.id === id); if (n) n.read = true }),
      markAllNotificationsRead: () => mutate((d) => { d.notifications.forEach((n) => { if (n.userId === sessionUserId) n.read = true }) }),

      saveContract: (c) => mutate((d) => {
        const i = d.contracts.findIndex((x) => x.id === c.id)
        if (i >= 0) { c.updatedAt = new Date().toISOString(); d.contracts[i] = c }
      }),

      addContract(c) {
        let created: Contract = null as unknown as Contract
        mutate((d) => {
          const id = nextIdOf(d)
          created = {
            ...c, id,
            reference: `CTR-${new Date().getFullYear()}-${String(id).padStart(4, '0')}`,
            createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
          }
          d.contracts.unshift(created)
          pushAudit(d, 'CREATION', `Création du contrat ${created.reference} — ${created.title}`, id)
          if (created.status === 'soumis')
            d.users.filter((u) => u.role === 'juridique').forEach((j) => pushNotif(d, j.id, 'Nouvelle demande entrante', `${created.reference} — ${created.title}`, 'info', id))
        })
        return created
      },

      deleteContract: (id) => mutate((d) => {
        const c = d.contracts.find((x) => x.id === id)
        d.contracts = d.contracts.filter((x) => x.id !== id)
        if (c) pushAudit(d, 'SUPPRESSION', `Suppression du contrat ${c.reference}`, id)
      }),

      submitToValidation: (contractId, workflowId) => mutate((d) => {
        const c = d.contracts.find((x) => x.id === contractId)
        const w = d.workflows.find((x) => x.id === workflowId)
        if (!c || !w) return
        const author = d.users.find((u) => u.id === c.createdBy)
        c.status = 'en_validation'
        c.validationSteps = w.steps.map<ValidationStep>((s) => ({
          order: s.order, role: s.role, label: s.label,
          validatorId: s.role === 'n1' ? author?.managerId ?? d.users.find((u) => u.role === 'n1')?.id ?? null
            : d.users.find((u) => u.role === s.role)?.id ?? null,
          status: 'pending',
        }))
        c.updatedAt = new Date().toISOString()
        pushAudit(d, 'SOUMISSION_VALIDATION', `${c.reference} envoyé dans le circuit « ${w.name} »`, c.id)
        c.validationSteps.forEach((s) => { if (s.validatorId) pushNotif(d, s.validatorId, 'Validation requise', `Le contrat ${c.reference} attend votre validation.`, 'validation', c.id) })
      }),

      actOnValidation: (contractId, decision, comment) => mutate((d) => {
        const c = d.contracts.find((x) => x.id === contractId)
        if (!c) return
        const step = [...c.validationSteps].sort((a, b) => a.order - b.order).find((s) => s.status === 'pending')
        if (!step) return
        step.status = decision
        step.comment = comment
        step.actedAt = new Date().toISOString()
        const labels = { approved: 'VALIDATION', rejected: 'REJET', changes_requested: 'DEMANDE_MODIFICATION' } as const
        pushAudit(d, labels[decision], `${step.label} — ${comment || 'sans commentaire'}`, c.id)
        if (decision === 'rejected') {
          c.status = 'rejete'
          pushNotif(d, c.createdBy, 'Contrat rejeté', `${c.reference} a été rejeté : ${comment || 'voir historique'}.`, 'validation', c.id)
        } else if (decision === 'changes_requested') {
          c.status = 'en_redaction'
          pushNotif(d, c.createdBy, 'Modifications demandées', `${c.reference} : ${comment || 'des modifications sont demandées'}.`, 'validation', c.id)
          if (c.assignedTo) pushNotif(d, c.assignedTo, 'Modifications demandées', `${c.reference} retourne en rédaction.`, 'validation', c.id)
        } else {
          advanceValidation(d, c)
        }
        c.updatedAt = new Date().toISOString()
      }),

      saveTemplate: (t) => mutate((d) => {
        const i = d.templates.findIndex((x) => x.id === t.id)
        if (i >= 0) { t.updatedAt = new Date().toISOString(); d.templates[i] = t; pushAudit(d, 'TEMPLATE_MAJ', `Mise à jour du modèle « ${t.name} »`) }
      }),
      addTemplate(t) {
        let created: Template = null as unknown as Template
        mutate((d) => {
          created = { ...t, id: nextIdOf(d), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }
          d.templates.unshift(created)
          pushAudit(d, 'TEMPLATE_CREATION', `Création du modèle « ${t.name} »`)
        })
        return created
      },
      saveClause: (c) => mutate((d) => {
        const i = d.clauses.findIndex((x) => x.id === c.id)
        if (i >= 0) { c.updatedAt = new Date().toISOString(); d.clauses[i] = c }
      }),
      addClause: (c) => mutate((d) => { d.clauses.unshift({ ...c, id: nextIdOf(d), updatedAt: new Date().toISOString() }) }),
      deleteClause: (id) => mutate((d) => { d.clauses = d.clauses.filter((x) => x.id !== id) }),

      saveUser: (u) => mutate((d) => {
        const i = d.users.findIndex((x) => x.id === u.id)
        const before = i >= 0 ? d.users[i] : null
        if (i >= 0) d.users[i] = u
        if (before && before.status === 'pending' && u.status === 'active') {
          pushAudit(d, 'COMPTE_ACTIVE', `Activation du compte de ${u.fullName}`)
          pushNotif(d, u.id, 'Compte activé', 'Votre compte a été validé par un administrateur. Bienvenue !', 'compte')
        }
      }),

      saveWorkflow: (w) => mutate((d) => {
        const i = d.workflows.findIndex((x) => x.id === w.id)
        if (i >= 0) d.workflows[i] = w
      }),
      addWorkflow: (w) => mutate((d) => { d.workflows.push({ ...w, id: nextIdOf(d) }); pushAudit(d, 'WORKFLOW_CREATION', `Création du circuit « ${w.name} »`) }),
      deleteWorkflow: (id) => mutate((d) => { d.workflows = d.workflows.filter((x) => x.id !== id) }),
      saveAlertSetting: (a) => mutate((d) => {
        const i = d.alertSettings.findIndex((x) => x.id === a.id)
        if (i >= 0) d.alertSettings[i] = a
      }),
      saveSettings: (s) => mutate((d) => { d.settings = s; pushAudit(d, 'CONFIG_MAJ', 'Mise à jour de la configuration système') }),

      importContracts(rows) {
        let count = 0
        mutate((d) => {
          rows.forEach((r) => {
            if (!r.title) return
            const id = nextIdOf(d)
            d.contracts.unshift({
              id,
              reference: r.reference || `CTR-IMP-${String(id).padStart(4, '0')}`,
              title: r.title,
              type: (r.type as Contract['type']) || 'Contrat fournisseur',
              entity: r.entity || 'BASAN Holding',
              counterparty: r.counterparty || '—',
              description: r.description || 'Importé en masse',
              amount: Number(r.amount) || 0,
              currency: r.currency || 'EUR',
              startDate: r.startDate || new Date().toISOString().slice(0, 10),
              endDate: r.endDate || new Date().toISOString().slice(0, 10),
              status: (r.status as ContractStatus) || 'actif',
              createdBy: sessionUserId ?? 1,
              assignedTo: null, templateId: null,
              versions: [{ version: 1, content: r.description || 'Contrat importé.', createdBy: sessionUserId ?? 1, createdAt: new Date().toISOString(), note: 'Import massif' }],
              validationSteps: [],
              createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
            })
            count++
          })
          pushAudit(d, 'IMPORT_MASSIF', `Import massif : ${count} contrat(s) importé(s)`)
        })
        return count
      },
    }
  }, [db, currentUser, persist, sessionUserId])

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>
}

export function useApp(): AppStore {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useApp doit être utilisé dans <AppProvider>')
  return ctx
}

// Sélecteurs utilitaires
export function useUserName() {
  const { db } = useApp()
  return (id: number | null | undefined) => db.users.find((u) => u.id === id)?.fullName ?? '—'
}

export function daysUntil(dateStr: string): number {
  const d = new Date(dateStr + 'T00:00:00')
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return Math.round((d.getTime() - today.getTime()) / 864e5)
}

export function fmtDate(s: string | undefined): string {
  if (!s) return '—'
  const d = new Date(s)
  return d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

export function fmtMoney(n: number, cur = 'EUR'): string {
  if (!n) return '—'
  return n.toLocaleString('fr-FR', { style: 'currency', currency: cur, maximumFractionDigits: 0 })
}
