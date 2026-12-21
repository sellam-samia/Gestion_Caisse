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


export default function App() {
  const [page, setPage] = useState('dash');

  return (
    <div className="app">
      <Sidebar active={page} onNavigate={setPage} />
      <main className="main">
        {page === 'dash' && <Dashboard />}
        {page === 'backup' && <Sauvegarde />}
        {page === 'journal' && <Journal />}
        {page === 'reports' && <Rapport />}
    
        {page === 'loans' && (
          <Loans
            onNewLoan={() => window.alert('Le formulaire de nouvel emprunt sera disponible prochainement.')}
            onExportPdf={() => window.alert('L’export PDF sera disponible prochainement.')}
          />
        )}
        {page === 'audit' && <Audit />}
        {page === 'guide' && <Guide onNavigate={setPage} />}
        {page === 'settings' && <Parametres />}


        {!['dash', 'journal', 'loans', 'backup', 'reports', 'audit','guide', 'settings'].includes(page) && (
          <div className="g placeholder">
            <h1>À venir</h1>
            <p>La page « {page} » n'est pas encore codée.</p>
          </div>
        )}
      </main>
    </div>
  );
}
