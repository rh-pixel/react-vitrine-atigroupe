// ─── Modèle de données de la plateforme BASAN ────────────────────────────────

export type Role = 'client' | 'n1' | 'juridique' | 'admin'

export type UserStatus = 'pending' | 'active' | 'disabled'

export interface User {
  id: number
  fullName: string
  email: string
  password: string // démo uniquement — remplacé par un hash côté API réelle
  role: Role
  status: UserStatus
  entity: string
  managerId: number | null // rattachement N+1
  createdAt: string
}

export const CONTRACT_TYPES = [
  'Contrat fournisseur',
  'Contrat client',
  'Contrat de vente',
  'Contrat de travail',
  'Contrat partenaire',
  'Convention d’avenant',
  'Convention spécifique',
  'Contrat interne',
] as const
export type ContractType = (typeof CONTRACT_TYPES)[number]

export const ENTITIES = [
  'BASAN Holding',
  'BASAN Distribution',
  'BASAN Immobilier',
  'BASAN Services',
  'BASAN Tech',
] as const

export type ContractStatus =
  | 'brouillon'
  | 'soumis' // demande envoyée au juridique
  | 'en_redaction' // pris en charge par le juridique
  | 'en_validation' // circuit de validation (N+1 …)
  | 'valide'
  | 'rejete'
  | 'signe'
  | 'actif'
  | 'expire'
  | 'resilie'
  | 'archive'

export const STATUS_LABELS: Record<ContractStatus, string> = {
  brouillon: 'Brouillon',
  soumis: 'Soumis',
  en_redaction: 'En rédaction',
  en_validation: 'En validation',
  valide: 'Validé',
  rejete: 'Rejeté',
  signe: 'Signé',
  actif: 'Actif',
  expire: 'Expiré',
  resilie: 'Résilié',
  archive: 'Archivé',
}

export interface ContractVersion {
  version: number
  content: string
  createdBy: number
  createdAt: string
  note?: string
}

export interface ValidationStep {
  order: number
  role: Role
  label: string
  validatorId: number | null
  status: 'pending' | 'approved' | 'rejected' | 'changes_requested'
  comment?: string
  actedAt?: string
}

export interface Contract {
  id: number
  reference: string
  title: string
  type: ContractType
  entity: string
  counterparty: string // parties au contrat
  description: string
  amount: number
  currency: string
  startDate: string
  endDate: string
  status: ContractStatus
  createdBy: number
  assignedTo: number | null // juriste en charge
  templateId: number | null
  versions: ContractVersion[]
  validationSteps: ValidationStep[]
  fileName?: string // dépôt d'un contrat déjà rempli
  createdAt: string
  updatedAt: string
}

export interface Template {
  id: number
  name: string
  type: ContractType
  description: string
  content: string // avec variables {{variable}}
  variables: string[]
  status: 'brouillon' | 'publie' | 'archive'
  createdBy: number
  createdAt: string
  updatedAt: string
}

export interface Clause {
  id: number
  title: string
  category: string
  content: string
  updatedAt: string
}

export interface WorkflowStep {
  order: number
  role: Role
  label: string
}

export interface Workflow {
  id: number
  name: string
  contractType: ContractType | 'Tous'
  minAmount: number | null // circuit conditionnel selon montant
  steps: WorkflowStep[]
  active: boolean
}

export interface AlertSetting {
  id: number
  name: string
  daysBefore: number // J-90, J-60, J-30, J-15, J-7
  channel: 'email' | 'inapp' | 'both'
  active: boolean
}

export interface Notification {
  id: number
  userId: number
  contractId: number | null
  type: 'echeance' | 'validation' | 'compte' | 'info'
  title: string
  message: string
  read: boolean
  createdAt: string
}

export interface AuditLog {
  id: number
  userId: number | null
  contractId: number | null
  action: string
  details: string
  createdAt: string
}

export interface AppSettings {
  organisation: string
  emailExpediteur: string
  retentionJours: number
  frequenceSauvegarde: 'quotidienne' | 'hebdomadaire'
  format2FA: boolean
}

export interface Database {
  users: User[]
  contracts: Contract[]
  templates: Template[]
  clauses: Clause[]
  workflows: Workflow[]
  alertSettings: AlertSetting[]
  notifications: Notification[]
  auditLogs: AuditLog[]
  settings: AppSettings
  seq: number
}

export const ROLE_LABELS: Record<Role, string> = {
  client: 'Simple utilisateur',
  n1: 'Supérieur hiérarchique (N+1)',
  juridique: 'Équipe juridique',
  admin: 'Administrateur',
}
