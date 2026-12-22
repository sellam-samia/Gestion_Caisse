import Icon from '../../components/Icon.jsx';
import './EnvelopeDetail.css';

const DETAILS = {
  Travaux: {
    description: 'Rénovation de la salle de prière et plomberie',
    initial: 0,
    alertBelow: 20000,
    movements: [
      { id: 1, date: '2026-12-13', type: 'emprunt_recu', reason: 'Emprunt à Aide sociale', ref: '—', amount: 30000 },
      { id: 2, date: '2026-12-12', type: 'sortie', reason: 'Matériaux plomberie', ref: 'REF-2041', amount: 42000 },
      { id: 3, date: '2026-12-10', type: 'entree', reason: 'Don dédié aux travaux', ref: '—', amount: 60000 },
      { id: 4, date: '2026-11-28', type: 'sortie', reason: 'Peinture salle de prière', ref: 'F-118', amount: 33000 },
      { id: 5, date: '2026-11-15', type: 'sortie', reason: 'Acompte maçonnerie', ref: 'F-097', amount: 110000 },
      { id: 6, date: '2026-11-02', type: 'entree', reason: 'Collecte travaux', ref: 'C-0388', amount: 80000 },
    ],
    loans: [{ dir: 'borrowed', other: 'Aide sociale', remaining: 30000, initial: 30000 }],
  },
};

const TYPES = {
  entree: { label: 'Entrée', bg: '#dcebd5', fg: '#2a5a31', sign: 1 },
  sortie: { label: 'Sortie', bg: '#f7d9d2', fg: '#8d2616', sign: -1 },
  emprunt_recu: { label: 'Emprunt reçu', bg: '#dce6f1', fg: '#1f4a78', sign: 1 },
  pret_emis: { label: 'Prêt émis', bg: '#f3e2b4', fg: '#6b4a0a', sign: -1 },
};

const eur = (cents) => (
  (Math.abs(cents) / 100).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €'
);
const signed = (cents) => (cents < 0 ? '– ' : cents > 0 ? '+ ' : '') + eur(cents);
const day = (isoDate) => isoDate.split('-').reverse().join('/');
const parseEuro = (value = '') => {
  const amount = Math.round(parseFloat(String(value).replace(/[^\d,]/g, '').replace(',', '.')) * 100);
  return Number.isFinite(amount) ? amount : 0;
};

export default function EnvelopeDetail({
  envelope,
  onBack,
  onEntry,
  onExit,
  onEdit,
  onArchive,
  onOpenJournal,
  onOpenLoans,
  onEditMovement,
}) {
  if (!envelope) return null;

  const { name, icon, color, target, pct } = envelope;
  const details = DETAILS[name] || {
    description: '',
    initial: parseEuro(envelope.balance),
    alertBelow: 10000,
    movements: [],
    loans: [],
  };
  const sum = (...types) => details.movements
    .filter((movement) => types.includes(movement.type))
    .reduce((total, movement) => total + movement.amount, 0);
  const entrees = sum('entree');
  const sorties = sum('sortie');
  const recues = sum('emprunt_recu');
  const emises = sum('pret_emis');
  const current = details.initial + entrees - sorties + recues - emises;
  const negative = current < 0;
  const rows = [...details.movements].sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
  const targetCents = parseEuro(target);
  const progress = Math.max(0, Math.min(100, Number(pct) || 0));

  return (
    <>
      <button type="button" className="ed-back" onClick={onBack}>
        <Icon name="cl" size={18} stroke={2.4} />Tableau de bord
      </button>

      <header className="ed-head">
        <div className="ed-title">
          <div className="ed-icon" style={{ background: `${color}24`, color, boxShadow: `inset 0 0 0 1px ${color}40` }}>
            <Icon name={icon} size={30} />
          </div>
          <div>
            <div className="ed-title-row">
              <h1>{name}</h1>
              {negative && <span className="badge ed-negative-badge">Solde négatif</span>}
            </div>
            {(envelope.description || details.description) && <p className="ed-desc">{envelope.description || details.description}</p>}
          </div>
        </div>
        <div className="ed-actions">
          <button type="button" className="btn primary" onClick={() => onEntry?.(envelope)}>
            <Icon name="plus" size={18} stroke={2.4} />Entrée
          </button>
          <button type="button" className="btn danger" onClick={() => onExit?.(envelope)}>
            <Icon name="minus" size={18} stroke={2.4} />Sortie
          </button>
          <button type="button" className="btn" onClick={() => onEdit?.(envelope)}>Modifier</button>
          <button type="button" className="btn" onClick={() => onArchive?.(envelope, details.movements.length)}>Archiver</button>
        </div>
      </header>

      <section className="ed-kpis" aria-label="Soldes de l’enveloppe">
        <div className="g ed-kpi"><div className="lbl">Solde initial</div><span className="amount">{eur(details.initial)}</span></div>
        <div className="g ed-kpi"><div className="lbl">Total des entrées</div><span className="amount pos">+ {eur(entrees)}</span></div>
        <div className="g ed-kpi"><div className="lbl">Total des sorties</div><span className="amount neg">– {eur(sorties)}</span></div>
        <div className={`g ed-kpi is-current${negative ? ' is-negative' : ''}`}>
          <div className="lbl">Solde actuel</div>
          <span className="amount">{signed(current)}</span>
        </div>
      </section>

      <p className="g ed-formula">
        <span className="amount">{eur(details.initial)}</span> (initial) + <span className="amount">{eur(entrees)}</span> (entrées) −{' '}
        <span className="amount">{eur(sorties)}</span> (sorties) + <span className="amount">{eur(recues)}</span> (permutations reçues) −{' '}
        <span className="amount">{eur(emises)}</span> (émises) ={' '}
        <b className={`amount${negative ? ' neg' : ' pos'}`}>{signed(current)}</b>
      </p>

      <div className="ed-cols">
        <section className="g ed-journal">
          <div className="ed-journal-head">
            <h2>Journal de l’enveloppe</h2>
            <button type="button" className="link" onClick={onOpenJournal}>Ouvrir le journal général</button>
          </div>
          <div className="table-scroll">
            <table className="tb">
              <thead>
                <tr><th>Date</th><th>Type</th><th>Motif</th><th>Référence</th><th>Montant</th><th><span className="visually-hidden">Actions</span></th></tr>
              </thead>
              <tbody>
                {rows.map((movement) => {
                  const type = TYPES[movement.type];
                  const linked = movement.type === 'emprunt_recu' || movement.type === 'pret_emis';
                  const value = type.sign * movement.amount;
                  return (
                    <tr key={movement.id}>
                      <td>{day(movement.date)}</td>
                      <td><span className="badge" style={{ background: type.bg, color: type.fg }}>{type.label}</span></td>
                      <td>{movement.reason}</td>
                      <td>{movement.ref}</td>
                      <td className="n" style={{ fontWeight: 800, color: value < 0 ? 'var(--neg)' : 'var(--pos)' }}>{signed(value)}</td>
                      <td>
                        {linked ? (
                          <button type="button" className="btn icon sm" aria-label="Voir l’emprunt" onClick={onOpenLoans}>
                            <Icon name="swap" size={18} />
                          </button>
                        ) : (
                          <button type="button" className="btn icon sm" aria-label={`Modifier ${movement.reason}`} onClick={() => onEditMovement?.(movement)}>
                            <Icon name="edit" size={18} />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {rows.length === 0 && <tr><td colSpan={6} className="empty">Aucune opération sur cette enveloppe.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>

        <div className="ed-side">
          <section className="g ed-card">
            <h2>Emprunts et prêts actifs</h2>
            {details.loans.length === 0 && <p className="ed-none">Aucun emprunt ni prêt actif.</p>}
            {details.loans.map((loan, index) => (
              <div key={`${loan.other}-${index}`} className={`ed-loan ${loan.dir === 'borrowed' ? 'is-borrowed' : 'is-lent'}`}>
                <strong>{loan.dir === 'borrowed' ? 'Emprunté à' : 'Prêté à'} {loan.other}</strong>
                <span>Reste dû : <span className="amount">{eur(loan.remaining)}</span> sur <span className="amount">{eur(loan.initial)}</span></span>
              </div>
            ))}
            <button type="button" className="btn full" onClick={onOpenLoans}>Voir et rembourser</button>
          </section>

          {targetCents > 0 && (
            <section className="g ed-card">
              <div className="lbl">Budget cible</div>
              <span className="amount ed-target">{eur(targetCents)}</span>
              <div className="ed-bar"><div style={{ width: `${progress}%`, background: negative ? 'var(--neg)' : color }} /></div>
              <p className="ed-note">Alerte sous {eur(envelope.alertBelow ?? details.alertBelow)} · désactivable dans Paramètres</p>
            </section>
          )}
        </div>
      </div>
    </>
  );
}
