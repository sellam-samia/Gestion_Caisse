import { useState } from 'react';
import Sidebar from './components/Sidebar.jsx';
import Dashboard from './pages/dashboard/dashboard.jsx';
import Journal from './pages/journal/Journal.jsx';
import Pin from './pages/pin/pin.jsx';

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
        {!['dash', 'journal'].includes(page) && (
          <div className="g placeholder">
            <h1>À venir</h1>
            <p>La page « {page} » n'est pas encore codée.</p>
          </div>
        )}
      </main>
    </div>
  );
}