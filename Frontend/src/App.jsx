import { useState } from 'react';
import Sidebar from './components/Sidebar.jsx';
import Dashboard from './pages/dashboard/dashboard.jsx';
import Journal from './pages/journal/Journal.jsx';
import Sauvegarde from './pages/sauvegarde/sauvegarde.jsx';
import Rapport from './pages/rapport/rapport.jsx';
import Loans from './pages/loans/Loans.jsx';
import Audit from './pages/audit/Audit.jsx';
import Guide from './pages/guide/guide.jsx';
import Parametres from './pages/parametres/parametres.jsx';
import OperationModal from './components/OperationModal.jsx';
import { envelopes, totals } from './data.js';

const PAGES = ['dash', 'journal', 'loans', 'backup', 'reports', 'audit', 'guide', 'settings'];

// Transforme du texte comme "1 840,00 €" ou "– 150,00 €" en vrai nombre (1840 ou -150)
const toNumber = (v) => {
  if (typeof v === 'number') return v;
  const clean = String(v ?? '')
    .replace(/[−–—]/g, '-')
    .replace(/[^\d,.\-]/g, '')
    .replace(',', '.');
  return parseFloat(clean) || 0;
};

export default function App() {
  const [page, setPage] = useState('dash');
  const [modal, setModal] = useState({ open: false, type: 'entree' });

  const openOperation = (type = 'entree') => setModal({ open: true, type });

  const envelopeOptions = envelopes.map((e) => ({
    id: e.id,
    name: e.name,
    balance: toNumber(e.balance),   // <- c'est cette ligne qui supprime les NaN
  }));
  const totalBalance = toNumber(totals.balance);

  return (
    <div className="app">
      <Sidebar active={page} onNavigate={setPage} />

      <main className="main">
        {page === 'dash' && (
          <Dashboard
            onEntry={() => openOperation('entree')}
            onExit={() => openOperation('sortie')}
          />
        )}
        {page === 'journal' && <Journal onOperation={openOperation} />}
        {page === 'loans' && (
          <Loans
            onNewLoan={() => window.alert('Le formulaire de nouvel emprunt sera disponible prochainement.')}
            onExportPdf={() => window.alert('L’export PDF sera disponible prochainement.')}
          />
        )}
        {page === 'audit' && <Audit />}
        {page === 'reports' && <Rapport />}
        {page === 'backup' && <Sauvegarde />}
        {page === 'guide' && <Guide onNavigate={setPage} />}
        {page === 'settings' && <Parametres onLock={() => {}} />}

        {!PAGES.includes(page) && (
          <div className="g placeholder">
            <h1>À venir</h1>
            <p>La page « {page} » n'est pas encore codée.</p>
          </div>
        )}
      </main>

      <OperationModal
        open={modal.open}
        type={modal.type}
        onClose={() => setModal((m) => ({ ...m, open: false }))}
        onSave={(operation) => console.log('Opération :', operation)}
        envelopes={envelopeOptions}
        totalBalance={totalBalance}
      />
    </div>
  );
}