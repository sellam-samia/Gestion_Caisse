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
import EnvelopeDetail from './pages/envelope/EnvelopeDetail.jsx';
import EnvelopeForm from './components/EnvelopeForm.jsx';
import Archived from './components/Archived.jsx';
import OperationModal from './components/OperationModal.jsx';
import { toCard } from './utils/envelope.js';
import { envelopes as initialEnvelopes, initialArchived, totals } from './data.js';

const PAGES = ['dash', 'journal', 'loans', 'backup', 'reports', 'audit', 'guide', 'settings', 'envelope', 'archived'];

// Transforme du texte comme "1 840,00 €" ou "– 150,00 €" en vrai nombre (1840 ou -150)
const toNumber = (v) => {
  if (typeof v === 'number') return v;
  const clean = String(v ?? '')
    .replace(/[−–—]/g, '-')
    .replace(/[^\d,.-]/g, '')
    .replace(',', '.');
  return parseFloat(clean) || 0;
};

export default function App() {
  const [page, setPage] = useState('dash');
  const [envelopes, setEnvelopes] = useState(initialEnvelopes);
  const [archived, setArchived] = useState(initialArchived);
  const [selectedEnvelope, setSelectedEnvelope] = useState(null);
  const [envelopeForm, setEnvelopeForm] = useState({ open: false, envelope: null });
  const [modal, setModal] = useState({ open: false, type: 'entree' });
  const [operationEnvelopeId, setOperationEnvelopeId] = useState(null);

  const openOperation = (type = 'entree', envelope = null) => {
    setOperationEnvelopeId(envelope?.id ?? envelopes[0]?.id ?? '');
    setModal({ open: true, type });
  };
  const openEnvelope = (envelope) => {
    setSelectedEnvelope(envelope);
    setPage('envelope');
  };
  const openEnvelopeForm = (envelope = null) => setEnvelopeForm({ open: true, envelope });
  const saveEnvelope = (form) => {
    if (envelopeForm.envelope) {
      const updated = toCard(form, envelopeForm.envelope);
      setEnvelopes((current) => current.map((item) => item.id === updated.id ? updated : item));
      setSelectedEnvelope((current) => current?.id === updated.id ? updated : current);
    } else {
      setEnvelopes((current) => [...current, toCard(form)]);
    }
    setEnvelopeForm({ open: false, envelope: null });
  };
  const archiveEnvelope = (envelope, ops = 0) => {
    if (!window.confirm(`Archiver « ${envelope.name} » ?\nElle sera masquée du tableau de bord, son historique et son solde seront conservés.`)) return;
    setEnvelopes((current) => current.filter((item) => item.id !== envelope.id));
    setArchived((current) => [
      { ...envelope, archivedOn: new Date().toISOString().slice(0, 10), ops },
      ...current,
    ]);
    setSelectedEnvelope(null);
    setPage('archived');
  };
  const reactivateEnvelope = (envelope) => {
    const activeEnvelope = { ...envelope };
    delete activeEnvelope.archivedOn;
    delete activeEnvelope.ops;
    setArchived((current) => current.filter((item) => item.id !== envelope.id));
    setEnvelopes((current) => [...current, activeEnvelope]);
  };

  const envelopeOptions = envelopes.map((e) => ({
    id: e.id,
    name: e.name,
    balance: toNumber(e.balance),   // <- c'est cette ligne qui supprime les NaN
  }));
  const totalBalance = toNumber(totals.balance);

  return (
    <div className="app">
      <Sidebar active={['envelope', 'archived'].includes(page) ? 'dash' : page} onNavigate={setPage} />

      <main className="main">
        {page === 'dash' && (
          <Dashboard
            envelopes={envelopes}
            archivedCount={archived.length}
            onEntry={() => openOperation('entree')}
            onExit={() => openOperation('sortie')}
            onNewEnvelope={() => openEnvelopeForm()}
            onOpenEnvelope={openEnvelope}
            onArchived={() => setPage('archived')}
          />
        )}
        {page === 'envelope' && selectedEnvelope && (
          <EnvelopeDetail
            envelope={selectedEnvelope}
            onBack={() => setPage('dash')}
            onEntry={(envelope) => openOperation('entree', envelope)}
            onExit={(envelope) => openOperation('sortie', envelope)}
            onEdit={openEnvelopeForm}
            onArchive={archiveEnvelope}
            onOpenJournal={() => setPage('journal')}
            onOpenLoans={() => setPage('loans')}
            onEditMovement={() => window.alert('La modification d’une opération sera disponible prochainement.')}
          />
        )}
        {page === 'archived' && (
          <Archived
            archived={archived}
            totalBalance={totals.balance}
            onBack={() => setPage('dash')}
            onReactivate={reactivateEnvelope}
            onOpenHistory={() => setPage('journal')}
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
        key={`${modal.open}-${modal.type}-${operationEnvelopeId}`}
        open={modal.open}
        type={modal.type}
        initialEnvelopeId={operationEnvelopeId}
        onClose={() => setModal((m) => ({ ...m, open: false }))}
        onSave={(operation) => console.log('Opération :', operation)}
        envelopes={envelopeOptions}
        totalBalance={totalBalance}
      />
      {envelopeForm.open && (
        <EnvelopeForm
          envelope={envelopeForm.envelope}
          onClose={() => setEnvelopeForm({ open: false, envelope: null })}
          onSave={saveEnvelope}
        />
      )}
    </div>
  );
}