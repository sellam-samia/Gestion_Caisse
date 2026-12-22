export const structure = {
  name: 'Mosquée Al-Nour',
  subtitle: 'Caisse · Enveloppes',
};

export const totals = {
  balance: '3 482,00 €',
  note: '7 enveloppes, dont 1 archivée (120,00 €)',
  in: { amount: '+ 4 250,00 €', count: '9 opérations' },
  out: { amount: '– 2 780,00 €', count: '14 opérations' },
};

export const envelopes = [
  {
    id: 1,
    name: 'Salaires imam',
    icon: 'user',
    color: '#7a5130',
    balance: '1 840,00 €',
    negative: false,
    target: '3 000,00 €',
    pct: 61,
    up: '1 500,00 €',
    down: '1 100,00 €',
  },
  {
    id: 2,
    name: 'Charges (eau, électricité)',
    icon: 'bolt',
    color: '#2f5d8a',
    balance: '412,00 €',
    negative: false,
    target: '600,00 €',
    pct: 69,
    up: '700,00 €',
    down: '520,00 €',
  },
  {
    id: 3,
    name: 'Travaux',
    icon: 'hammer',
    color: '#b5562f',
    balance: '– 150,00 €',
    negative: true,
    target: '2 500,00 €',
    pct: 3,
    up: '600,00 €',
    down: '750,00 €',
    badge: { text: 'Solde négatif', kind: 'neg' },
    extra: 'emprunt 300,00 €',
  },
  {
    id: 4,
    name: 'Activités jeunesse',
    icon: 'star',
    color: '#7b4a6b',
    balance: '85,00 €',
    negative: false,
    target: '500,00 €',
    pct: 17,
    up: '450,00 €',
    down: '380,00 €',
    badge: { text: 'Seuil bas', kind: 'low' },
    extra: 'alerte sous 100,00 €',
  },
  {
    id: 5,
    name: 'Aide sociale',
    icon: 'heart',
    color: '#a8325e',
    balance: '960,00 €',
    negative: false,
    target: '1 200,00 €',
    pct: 80,
    up: '800,00 €',
    down: '0,00 €',
    badge: { text: 'Prêt en cours', kind: 'loan' },
    extra: 'prêté 300,00 €',
  },
  {
    id: 6,
    name: 'Entretien',
    icon: 'home',
    color: '#2f6f6a',
    balance: '215,00 €',
    negative: false,
    target: '400,00 €',
    pct: 54,
    up: '200,00 €',
    down: '30,00 €',
  },
];

export const journalEntries = [
  { id: 1, date: '2026-12-15', type: 'sortie', envelope: 'Entretien', reason: 'Produits de nettoyage', ref: 'F-2210', amount: 35 },
  { id: 2, date: '2026-12-14', type: 'entree', envelope: 'Salaires imam', reason: 'Collecte du vendredi', ref: 'C-0412', amount: 500 },
  { id: 3, date: '2026-12-13', type: 'permutation', envelope: 'Aide sociale → Travaux', reason: 'Emprunt travaux', ref: '—', amount: 300 },
  { id: 4, date: '2026-12-12', type: 'sortie', envelope: 'Travaux', reason: 'Matériaux plomberie', ref: 'REF-2041', amount: 420 },
  { id: 5, date: '2026-12-10', type: 'entree', envelope: 'Travaux', reason: 'Don dédié aux travaux', ref: '—', amount: 600 },
  { id: 6, date: '2026-12-08', type: 'sortie', envelope: 'Charges (eau, élec.)', reason: 'Facture d’électricité', ref: 'EDF-1187', amount: 212 },
  { id: 7, date: '2026-12-05', type: 'remboursement', envelope: 'Jeunesse → Salaires imam', reason: 'Remboursement partiel', ref: '—', amount: 50 },
  { id: 8, date: '2026-12-01', type: 'entree', envelope: 'Aide sociale', reason: 'Zakat reçue', ref: 'Z-014', amount: 800 },
];

export const journalTypes = {
  entree: { label: 'Entrée', bg: '#dcebd5', fg: '#2a5a31', sign: '+ ', color: '#2f6b3a' },
  sortie: { label: 'Sortie', bg: '#f7d9d2', fg: '#8d2616', sign: '– ', color: '#a3301f' },
  permutation: { label: 'Permutation', bg: '#dce6f1', fg: '#1f4a78', sign: '', color: '#2b1a0f' },
  remboursement: { label: 'Remboursement', bg: '#f3e2b4', fg: '#6b4a0a', sign: '', color: '#2b1a0f' },
};

export const initialArchived = [
  {
    id: 900,
    name: 'RAMADAN 2025',
    icon: 'star',
    color: '#b8862e',
    balance: '120,00 €',
    negative: false,
    target: '0,00 €',
    pct: 0,
    up: '0,00 €',
    down: '0,00 €',
    archivedOn: '2025-04-02',
    ops: 23,
  },
];

export const journalPeriods = [
  { value: '2026-12', label: 'Décembre 2026' },
  { value: '2026-11', label: 'Novembre 2026' },
];

export const fmtEuro = (amount) =>
  amount.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';

export const fmtDate = (isoDate) => isoDate.split('-').reverse().join('/');
