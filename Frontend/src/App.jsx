import { useState } from 'react';
import Sidebar from './components/Sidebar.jsx';
import Dashboard from './pages/dashboard/dashboard.jsx';
import Journal from './pages/journal/Journal.jsx';
import Loans from './pages/loans/Loans.jsx';
import Audit from './pages/audit/Audit.jsx';
import Pin from './pages/pin/pin.jsx';
import Sauvegarde from './pages/sauvegarde/sauvegarde.jsx';
import Rapport from './pages/rapport/rapport.jsx';

export default function App() {
  const [unlocked, setUnlocked] = useState(false);
  const [page, setPage] = useState('dash');

  if (!unlocked) {
    return <Pin onUnlock={() => setUnlocked(true)} />;
  }

  return (
    <div className="app">
      <Sidebar active={page} onNavigate={setPage} />
      <main className="main">
        {page === 'dash' && <Dashboard />}
        {page === 'journal' && <Journal />}
        {page === 'backup' && <Sauvegarde />}
        {page === 'reports' && <Rapport />}
        {page === 'loans' && (
          <Loans
            onNewLoan={() => window.alert('Le formulaire de nouvel emprunt sera disponible prochainement.')}
            onExportPdf={() => window.alert('L’export PDF sera disponible prochainement.')}
          />
        )}
        {page === 'audit' && <Audit />}
        {!['dash', 'journal', 'backup', 'reports', 'loans', 'audit'].includes(page) && (
          <div className="g placeholder">
            <h1>À venir</h1>
            <p>La page « {page} » n'est pas encore codée.</p>
          </div>
        )}
      </main>
    </div>
  );
}
