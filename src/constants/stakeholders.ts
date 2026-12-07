import type { OperatorModuleItem } from '@/types';

export const STAKEHOLDER_BOUNDARIES = {
  operator: {
    role: 'absence_manager' as const,
    title: 'Responsable des absences',
    summary:
      'Utilisateur opérationnel unique de l’établissement. Aucun compte enseignant ou parent requis.',
  },
  administrator: {
    role: 'app_administrator' as const,
    title: 'Administrateur de l’application',
    summary:
      'Génère les codes d’activation (LIFETIME / THREE_MONTHS) et assure la maintenance hors de cette application.',
  },
  parents: {
    role: 'parent' as const,
    title: 'Parents et tuteurs légaux',
    summary:
      'Enregistrés localement par le responsable. Reçoivent les messages WhatsApp préparés et envoyés manuellement.',
  },
} as const;

export const OPERATOR_MODULES: readonly OperatorModuleItem[] = [
  {
    id: 'attendance',
    title: 'Présences & Absences',
    description: 'Appel quotidien, demi-journée, séances ou entrée/sortie et retards.',
    statusLabel: 'À venir',
  },
  {
    id: 'students',
    title: 'Élèves',
    description: 'Fiches élèves, inscriptions par année scolaire et transferts de classe.',
    statusLabel: 'Disponible',
  },
  {
    id: 'parents',
    title: 'Parents',
    description: 'Contacts uniques par téléphone, liens multiples et contact principal.',
    statusLabel: 'Disponible',
  },
  {
    id: 'classes',
    title: 'Niveaux & Classes',
    description: 'Organisation des niveaux et classes propres à chaque année scolaire.',
    statusLabel: 'Disponible',
  },
  {
    id: 'academic_years',
    title: 'Années scolaires',
    description: 'Gestion de l’année courante et conservation de l’historique.',
    statusLabel: 'Disponible',
  },
  {
    id: 'justifications',
    title: 'Justificatifs',
    description: 'Suivi des motifs, pièces jointes et décisions en attente/accepté/refusé.',
    statusLabel: 'À venir',
  },
  {
    id: 'reports',
    title: 'Statistiques & Rapports',
    description: 'Synthèses d’assiduité et préparation manuelle des messages WhatsApp.',
    statusLabel: 'À venir',
  },
  {
    id: 'backups',
    title: 'Sauvegardes locales',
    description: 'Exportation et restauration de la base SQLite de l’établissement.',
    statusLabel: 'À venir',
  },
];

/**
 * Optional build-time support WhatsApp number for the App Administrator.
 * Leave empty if not configured for the distribution build.
 */
export const ADMIN_SUPPORT_WHATSAPP_PHONE = '';
export const ADMIN_SUPPORT_DEFAULT_MESSAGE =
  'Bonjour, je souhaite obtenir une assistance ou un code d’activation pour Hodouri.';
