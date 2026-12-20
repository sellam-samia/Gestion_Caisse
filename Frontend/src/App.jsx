import { useState } from 'react';
import Sidebar from './components/Sidebar.jsx';
import Dashboard from './pages/dashboard/dashboard.jsx';
import Journal from './pages/journal/Journal.jsx';
import Sauvegarde from './pages/sauvegarde/sauvegarde.jsx';
import Rapport from './pages/rapport/rapport.jsx';

export default function App() {
  const [page, setPage] = useState('dash');

  return (
    <div className="app">
      <Sidebar active={page} onNavigate={setPage} />
      <main className="main">
        {page === 'dash' && <Dashboard />}
        {page === 'backup' && <Sauvegarde />}
        {page === 'journal' && <Journal />}
        {page === 'rapport' && <Rapport />}
        {!['dash', 'journal', 'backup', 'rapport'].includes(page) && (
          <div className="g placeholder">
            <h1>À venir</h1>
            <p>La page « {page} » n'est pas encore codée.</p>
          </div>
        )}
      </main>
    </div>
  );
}
