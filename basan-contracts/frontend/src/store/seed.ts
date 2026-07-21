import type { Database, Contract, ContractVersion } from '../types'

const now = new Date()
const iso = (d: Date) => d.toISOString()
const daysFromNow = (n: number) => {
  const d = new Date(now)
  d.setDate(d.getDate() + n)
  return d.toISOString().slice(0, 10)
}

const v = (content: string, by: number, note?: string): ContractVersion => ({
  version: 1,
  content,
  createdBy: by,
  createdAt: iso(new Date(now.getTime() - 30 * 864e5)),
  note,
})

const contract = (
  id: number,
  partial: Partial<Contract> & Pick<Contract, 'title' | 'type' | 'entity' | 'counterparty' | 'status' | 'createdBy' | 'endDate'>,
): Contract => ({
  id,
  reference: `CTR-2026-${String(id).padStart(4, '0')}`,
  description: '',
  amount: 0,
  currency: 'EUR',
  startDate: daysFromNow(-180),
  assignedTo: null,
  templateId: null,
  versions: [v(`Contrat « ${partial.title} » conclu entre le Groupe BASAN et ${partial.counterparty}.\n\nArticle 1 — Objet\nLe présent contrat a pour objet de définir les conditions de collaboration entre les parties.\n\nArticle 2 — Durée\nLe contrat prend effet à sa date de signature.\n\nArticle 3 — Conditions financières\nSelon annexe tarifaire.\n\nArticle 4 — Confidentialité\nChaque partie s'engage à préserver la confidentialité des informations échangées.`, partial.createdBy)],
  validationSteps: [],
  createdAt: iso(new Date(now.getTime() - 60 * 864e5)),
  updatedAt: iso(new Date(now.getTime() - 5 * 864e5)),
  ...partial,
})

export function buildSeed(): Database {
  return {
    seq: 1000,
    users: [
      { id: 1, fullName: 'Awa Ndiaye', email: 'admin@basan.com', password: 'demo123', role: 'admin', status: 'active', entity: 'BASAN Holding', managerId: null, createdAt: iso(new Date(now.getTime() - 300 * 864e5)) },
      { id: 2, fullName: 'Me Karim Sow', email: 'juridique@basan.com', password: 'demo123', role: 'juridique', status: 'active', entity: 'BASAN Holding', managerId: null, createdAt: iso(new Date(now.getTime() - 280 * 864e5)) },
      { id: 3, fullName: 'Claire Martin', email: 'n1@basan.com', password: 'demo123', role: 'n1', status: 'active', entity: 'BASAN Distribution', managerId: null, createdAt: iso(new Date(now.getTime() - 250 * 864e5)) },
      { id: 4, fullName: 'Jean Dupont', email: 'client@basan.com', password: 'demo123', role: 'client', status: 'active', entity: 'BASAN Distribution', managerId: 3, createdAt: iso(new Date(now.getTime() - 200 * 864e5)) },
      { id: 5, fullName: 'Fatou Diallo', email: 'f.diallo@basan.com', password: 'demo123', role: 'client', status: 'active', entity: 'BASAN Tech', managerId: 3, createdAt: iso(new Date(now.getTime() - 150 * 864e5)) },
      { id: 6, fullName: 'Marc Leroy', email: 'm.leroy@basan.com', password: 'demo123', role: 'client', status: 'pending', entity: 'BASAN Services', managerId: null, createdAt: iso(new Date(now.getTime() - 2 * 864e5)) },
    ],
    contracts: [
      contract(1, { title: 'Fourniture de matériel informatique', type: 'Contrat fournisseur', entity: 'BASAN Tech', counterparty: 'TechDistrib SARL', status: 'actif', createdBy: 4, assignedTo: 2, amount: 85000, endDate: daysFromNow(12) }),
      contract(2, { title: 'Prestation de nettoyage des locaux', type: 'Contrat fournisseur', entity: 'BASAN Holding', counterparty: 'CleanPro SA', status: 'actif', createdBy: 5, assignedTo: 2, amount: 24000, endDate: daysFromNow(28) }),
      contract(3, { title: 'Partenariat logistique régional', type: 'Contrat partenaire', entity: 'BASAN Distribution', counterparty: 'TransAfrica Logistics', status: 'actif', createdBy: 4, assignedTo: 2, amount: 150000, endDate: daysFromNow(55) }),
      contract(4, {
        title: 'Contrat cadre de distribution', type: 'Contrat client', entity: 'BASAN Distribution', counterparty: 'SuperMarchés du Sud', status: 'en_validation', createdBy: 4, assignedTo: 2, amount: 320000, endDate: daysFromNow(365),
        validationSteps: [
          { order: 1, role: 'n1', label: 'Validation N+1', validatorId: 3, status: 'pending' },
          { order: 2, role: 'juridique', label: 'Validation juridique', validatorId: 2, status: 'pending' },
        ],
      }),
      contract(5, {
        title: 'Avenant n°2 — bail commercial', type: 'Convention d’avenant', entity: 'BASAN Immobilier', counterparty: 'SCI Les Palmiers', status: 'en_validation', createdBy: 5, assignedTo: 2, amount: 18000, endDate: daysFromNow(200),
        validationSteps: [
          { order: 1, role: 'n1', label: 'Validation N+1', validatorId: 3, status: 'pending' },
        ],
      }),
      contract(6, { title: 'Contrat de travail — Développeur senior', type: 'Contrat de travail', entity: 'BASAN Tech', counterparty: 'M. Ibrahima Fall', status: 'soumis', createdBy: 5, amount: 0, endDate: daysFromNow(730) }),
      contract(7, { title: 'Vente d’équipements frigorifiques', type: 'Contrat de vente', entity: 'BASAN Distribution', counterparty: 'FroidService SARL', status: 'en_redaction', createdBy: 4, assignedTo: 2, amount: 62000, endDate: daysFromNow(400) }),
      contract(8, { title: 'Convention de mise à disposition', type: 'Convention spécifique', entity: 'BASAN Services', counterparty: 'Mairie de Dakar', status: 'valide', createdBy: 5, assignedTo: 2, amount: 0, endDate: daysFromNow(300) }),
      contract(9, { title: 'Maintenance des ascenseurs', type: 'Contrat fournisseur', entity: 'BASAN Immobilier', counterparty: 'ElevaTech', status: 'signe', createdBy: 4, assignedTo: 2, amount: 36000, endDate: daysFromNow(85) }),
      contract(10, { title: 'Accord de confidentialité fusion', type: 'Contrat interne', entity: 'BASAN Holding', counterparty: 'BASAN Tech', status: 'actif', createdBy: 2, assignedTo: 2, amount: 0, endDate: daysFromNow(5) }),
      contract(11, { title: 'Licence logicielle ERP', type: 'Contrat fournisseur', entity: 'BASAN Holding', counterparty: 'SoftLine Europe', status: 'expire', createdBy: 2, assignedTo: 2, amount: 95000, endDate: daysFromNow(-10) }),
      contract(12, { title: 'Prestation d’audit comptable', type: 'Contrat fournisseur', entity: 'BASAN Holding', counterparty: 'Cabinet Audexis', status: 'rejete', createdBy: 4, assignedTo: 2, amount: 45000, endDate: daysFromNow(180) }),
      contract(13, { title: 'Brouillon — sponsoring sportif', type: 'Contrat partenaire', entity: 'BASAN Distribution', counterparty: 'AS Douanes', status: 'brouillon', createdBy: 4, amount: 12000, endDate: daysFromNow(250) }),
      contract(14, { title: 'Archivage — contrat flotte 2023', type: 'Contrat fournisseur', entity: 'BASAN Services', counterparty: 'AutoLoc SA', status: 'archive', createdBy: 2, assignedTo: 2, amount: 58000, endDate: daysFromNow(-300) }),
    ],
    templates: [
      { id: 1, name: 'Modèle — Contrat fournisseur standard', type: 'Contrat fournisseur', description: 'Modèle validé pour tout achat de biens ou services.', content: 'CONTRAT DE FOURNITURE\n\nEntre {{entite}} et {{fournisseur}}.\n\nArticle 1 — Objet : {{objet}}\nArticle 2 — Montant : {{montant}} {{devise}}\nArticle 3 — Durée : du {{date_debut}} au {{date_fin}}\nArticle 4 — Confidentialité\nArticle 5 — Résiliation : préavis de 60 jours.', variables: ['entite', 'fournisseur', 'objet', 'montant', 'devise', 'date_debut', 'date_fin'], status: 'publie', createdBy: 2, createdAt: iso(new Date(now.getTime() - 120 * 864e5)), updatedAt: iso(new Date(now.getTime() - 20 * 864e5)) },
      { id: 2, name: 'Modèle — Contrat de travail CDI', type: 'Contrat de travail', description: 'CDI cadre / non-cadre avec période d’essai.', content: 'CONTRAT DE TRAVAIL À DURÉE INDÉTERMINÉE\n\nEntre {{entite}} et {{salarie}}.\n\nPoste : {{poste}}\nRémunération : {{salaire}} par an.\nPrise d’effet : {{date_debut}}.\nPériode d’essai : {{periode_essai}} mois.', variables: ['entite', 'salarie', 'poste', 'salaire', 'date_debut', 'periode_essai'], status: 'publie', createdBy: 2, createdAt: iso(new Date(now.getTime() - 110 * 864e5)), updatedAt: iso(new Date(now.getTime() - 40 * 864e5)) },
      { id: 3, name: 'Modèle — NDA / Confidentialité', type: 'Convention spécifique', description: 'Accord de non-divulgation bilatéral.', content: 'ACCORD DE CONFIDENTIALITÉ\n\nEntre {{partie_1}} et {{partie_2}}.\n\nDurée de confidentialité : {{duree}} ans.\nJuridiction compétente : {{juridiction}}.', variables: ['partie_1', 'partie_2', 'duree', 'juridiction'], status: 'publie', createdBy: 2, createdAt: iso(new Date(now.getTime() - 90 * 864e5)), updatedAt: iso(new Date(now.getTime() - 15 * 864e5)) },
      { id: 4, name: 'Modèle — Contrat de vente', type: 'Contrat de vente', description: 'Vente de biens avec clause de réserve de propriété.', content: 'CONTRAT DE VENTE\n\nVendeur : {{vendeur}} — Acheteur : {{acheteur}}\nBiens : {{designation}}\nPrix : {{prix}} {{devise}}\nLivraison : {{date_livraison}}', variables: ['vendeur', 'acheteur', 'designation', 'prix', 'devise', 'date_livraison'], status: 'publie', createdBy: 2, createdAt: iso(new Date(now.getTime() - 80 * 864e5)), updatedAt: iso(new Date(now.getTime() - 10 * 864e5)) },
      { id: 5, name: 'Modèle — Bail commercial (obsolète)', type: 'Convention spécifique', description: 'Ancienne version, remplacée en 2025.', content: 'BAIL COMMERCIAL…', variables: [], status: 'archive', createdBy: 2, createdAt: iso(new Date(now.getTime() - 400 * 864e5)), updatedAt: iso(new Date(now.getTime() - 200 * 864e5)) },
    ],
    clauses: [
      { id: 1, title: 'Clause de confidentialité renforcée', category: 'Confidentialité', content: 'Chaque partie s’engage à ne divulguer aucune information confidentielle pendant la durée du contrat et 5 ans après son terme.', updatedAt: iso(new Date(now.getTime() - 30 * 864e5)) },
      { id: 2, title: 'Clause de résiliation anticipée', category: 'Résiliation', content: 'Chaque partie peut résilier le contrat moyennant un préavis écrit de 60 jours, sans indemnité.', updatedAt: iso(new Date(now.getTime() - 45 * 864e5)) },
      { id: 3, title: 'Clause RGPD — protection des données', category: 'Données personnelles', content: 'Les parties s’engagent à respecter la réglementation applicable en matière de protection des données personnelles.', updatedAt: iso(new Date(now.getTime() - 12 * 864e5)) },
      { id: 4, title: 'Clause de force majeure', category: 'Généralités', content: 'Aucune partie ne pourra être tenue responsable d’un manquement dû à un cas de force majeure tel que défini par la jurisprudence.', updatedAt: iso(new Date(now.getTime() - 60 * 864e5)) },
      { id: 5, title: 'Clause attributive de juridiction', category: 'Litiges', content: 'Tout litige relatif au présent contrat sera soumis aux tribunaux compétents du siège du Groupe BASAN.', updatedAt: iso(new Date(now.getTime() - 90 * 864e5)) },
    ],
    workflows: [
      { id: 1, name: 'Circuit standard', contractType: 'Tous', minAmount: null, steps: [{ order: 1, role: 'n1', label: 'Validation N+1' }, { order: 2, role: 'juridique', label: 'Validation juridique' }], active: true },
      { id: 2, name: 'Circuit achats > 100 k€', contractType: 'Contrat fournisseur', minAmount: 100000, steps: [{ order: 1, role: 'n1', label: 'Validation N+1' }, { order: 2, role: 'juridique', label: 'Validation juridique' }, { order: 3, role: 'admin', label: 'Validation direction' }], active: true },
      { id: 3, name: 'Circuit RH', contractType: 'Contrat de travail', minAmount: null, steps: [{ order: 1, role: 'juridique', label: 'Validation juridique' }], active: true },
    ],
    alertSettings: [
      { id: 1, name: 'Alerte J-90', daysBefore: 90, channel: 'email', active: true },
      { id: 2, name: 'Alerte J-60', daysBefore: 60, channel: 'both', active: true },
      { id: 3, name: 'Alerte J-30', daysBefore: 30, channel: 'both', active: true },
      { id: 4, name: 'Alerte J-15', daysBefore: 15, channel: 'both', active: true },
      { id: 5, name: 'Alerte J-7', daysBefore: 7, channel: 'both', active: true },
    ],
    notifications: [
      { id: 1, userId: 3, contractId: 4, type: 'validation', title: 'Validation requise', message: 'Le contrat CTR-2026-0004 attend votre validation.', read: false, createdAt: iso(new Date(now.getTime() - 2 * 864e5)) },
      { id: 2, userId: 2, contractId: 10, type: 'echeance', title: 'Échéance J-7', message: 'L’accord de confidentialité CTR-2026-0010 expire dans moins de 7 jours.', read: false, createdAt: iso(new Date(now.getTime() - 1 * 864e5)) },
      { id: 3, userId: 1, contractId: null, type: 'compte', title: 'Compte en attente', message: 'Marc Leroy a créé un compte et attend votre validation.', read: false, createdAt: iso(new Date(now.getTime() - 2 * 864e5)) },
      { id: 4, userId: 4, contractId: 12, type: 'info', title: 'Contrat rejeté', message: 'Votre demande CTR-2026-0012 a été rejetée par le service juridique.', read: true, createdAt: iso(new Date(now.getTime() - 8 * 864e5)) },
    ],
    auditLogs: [
      { id: 1, userId: 4, contractId: 4, action: 'CREATION', details: 'Création de la demande de contrat CTR-2026-0004', createdAt: iso(new Date(now.getTime() - 10 * 864e5)) },
      { id: 2, userId: 2, contractId: 4, action: 'REDACTION', details: 'Prise en charge et rédaction du contrat', createdAt: iso(new Date(now.getTime() - 6 * 864e5)) },
      { id: 3, userId: 2, contractId: 4, action: 'SOUMISSION_VALIDATION', details: 'Envoi dans le circuit de validation « Circuit achats > 100 k€ »', createdAt: iso(new Date(now.getTime() - 3 * 864e5)) },
      { id: 4, userId: 2, contractId: 12, action: 'REJET', details: 'Rejet : budget non conforme à la politique achats', createdAt: iso(new Date(now.getTime() - 8 * 864e5)) },
      { id: 5, userId: 1, contractId: null, action: 'CONNEXION', details: 'Connexion administrateur', createdAt: iso(new Date(now.getTime() - 1 * 864e5)) },
    ],
    settings: {
      organisation: 'Groupe BASAN',
      emailExpediteur: 'no-reply@basan.com',
      retentionJours: 30,
      frequenceSauvegarde: 'quotidienne',
      format2FA: false,
    },
  }
}
