import { useState } from 'react';
import Icon from '../../components/Icon.jsx';
import './Loans.css';

/* Tous les montants sont en centimes (entiers) pour éviter les erreurs d'arrondi. */
const INITIAL_BALANCES = {
  'Aide sociale': 96000,
  Travaux: -15000,
  'Salaires imam': 184000,
  Jeunesse: 8500,
  Charges: 41200,
  Entretien: 21500,
};

const INITIAL_LOANS = [
  { id: 1, lender: 'Aide sociale', borrower: 'Travaux', date: '2026-12-13', initial: 30000, repaid: 0, paidOn: null },
  { id: 2, lender: 'Salaires imam', borrower: 'Jeunesse', date: '2026-11-22', initial: 15000, repaid: 5000, paidOn: null },
  { id: 3, lender: 'Charges', borrower: 'Entretien', date: '2026-10-02', initial: 12000, repaid: 12000, paidOn: '2026-11-03' },
  { id: 4, lender: 'Entretien', borrower: 'Jeunesse', date: '2026-09-05', initial: 8000, repaid: 8000, paidOn: '2026-10-18' },
];

const eur = (cents) => (cents / 100).toLocaleString('fr-FR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
}) + ' €';

const day = (isoDate) => isoDate.split('-').reverse().join('/');

const toCents = (text) => {
  const amount = Number(String(text).replace(/[€\s]/g, '').replace(',', '.'));
  return Number.isFinite(amount) ? Math.round(amount * 100) : NaN;
};

const status = (loan) => (
  loan.repaid >= loan.initial
    ? { label: 'Remboursé', bg: '#dcebd5', fg: '#2a5a31' }
    : loan.repaid > 0
      ? { label: 'Partiel', bg: '#f3e2b4', fg: '#6b4a0a' }
      : { label: 'En cours', bg: '#dce6f1', fg: '#1f4a78' }
);

const money = (cents) => (
  <span className="amount" style={{ color: cents < 0 ? 'var(--neg)' : undefined }}>
    {cents < 0 ? '– ' : ''}{eur(Math.abs(cents))}
  </span>
);

export default function Loans({ onNewLoan, onExportPdf }) {
  const [loans, setLoans] = useState(INITIAL_LOANS);
  const [balances, setBalances] = useState(INITIAL_BALANCES);
  const [selectedId, setSelectedId] = useState(1);
  const [mode, setMode] = useState('partial');
  const [amountTxt, setAmountTxt] = useState('100,00');

  const open = loans.filter((loan) => loan.repaid < loan.initial);
  const done = loans.filter((loan) => loan.repaid >= loan.initial);
  const selectedLoan = open.find((loan) => loan.id === selectedId) || null;
  const remaining = selectedLoan ? selectedLoan.initial - selectedLoan.repaid : 0;
  const amount = mode === 'total' ? remaining : toCents(amountTxt);
  const invalid = !selectedLoan || !(amount > 0) || amount > remaining;
  const error = selectedLoan && mode === 'partial' && amountTxt !== '' && invalid
    ? (Number.isNaN(amount)
      ? 'Montant invalide.'
      : amount <= 0
        ? 'Le montant doit être positif.'
        : `Maximum ${eur(remaining)}.`)
    : '';

  const pickLoan = (loan) => {
    setSelectedId(loan.id);
    setMode('partial');
    setAmountTxt(((loan.initial - loan.repaid) / 100).toFixed(2).replace('.', ','));
  };

  const confirmRepayment = () => {
    if (invalid) return;

    const today = new Date().toISOString().slice(0, 10);
    setBalances((current) => ({
      ...current,
      [selectedLoan.borrower]: current[selectedLoan.borrower] - amount,
      [selectedLoan.lender]: current[selectedLoan.lender] + amount,
    }));
    setLoans((current) => current.map((loan) => {
      if (loan.id !== selectedLoan.id) return loan;
      const repaid = loan.repaid + amount;
      return { ...loan, repaid, paidOn: repaid >= loan.initial ? today : null };
    }));

    const nextLoan = open.find((loan) => loan.id !== selectedLoan.id);
    if (nextLoan && amount === remaining) pickLoan(nextLoan);
    else setAmountTxt('');
  };

  return (
    <>
      <header className="page-head">
        <div>
          <h1>Emprunts entre enveloppes</h1>
          <p>Dettes internes : le total du coffre n’est jamais modifié par un emprunt.</p>
        </div>
        <div className="head-actions">
          <button className="btn" type="button" onClick={onExportPdf}>
            <Icon name="file" size={18} />État des emprunts (PDF)
          </button>
          <button className="btn primary" type="button" onClick={onNewLoan}>
            <Icon name="swap" size={18} />Nouvel emprunt
          </button>
        </div>
      </header>

      <div className="loans-layout">
        <div className="loans-main">
          <section className="g loans-card">
            <h2>En cours <small>({open.length})</small></h2>
            <div className="table-scroll">
              <table className="tb">
                <thead>
                  <tr><th>Prêteuse → Emprunteuse</th><th>Initial</th><th>Remboursé</th><th>Restant</th><th>Statut</th><th /></tr>
                </thead>
                <tbody>
                  {open.map((loan) => {
                    const loanStatus = status(loan);
                    return (
                      <tr key={loan.id} className={loan.id === selectedId ? 'is-selected' : ''}>
                        <td>
                          <div className="loan-who">{loan.lender} → {loan.borrower}</div>
                          <div className="loan-date">{day(loan.date)}</div>
                        </td>
                        <td className="n">{eur(loan.initial)}</td>
                        <td className="n">{eur(loan.repaid)}</td>
                        <td className="n" style={{ fontWeight: 800 }}>{eur(loan.initial - loan.repaid)}</td>
                        <td><span className="badge" style={{ background: loanStatus.bg, color: loanStatus.fg }}>{loanStatus.label}</span></td>
                        <td>
                          <button
                            className={'btn sm-h' + (loan.id === selectedId ? ' primary' : '')}
                            type="button"
                            onClick={() => pickLoan(loan)}
                          >
                            Rembourser
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {open.length === 0 && <tr><td colSpan={6} className="empty">Aucun emprunt en cours.</td></tr>}
                </tbody>
              </table>
            </div>
          </section>

          <section className="g loans-card">
            <h2>Historique <small>(emprunts terminés)</small></h2>
            <div className="table-scroll">
              <table className="tb">
                <thead>
                  <tr><th>Prêteuse → Emprunteuse</th><th>Initial</th><th>Remboursé</th><th>Restant</th><th>Statut</th><th>Soldé le</th></tr>
                </thead>
                <tbody>
                  {done.map((loan) => {
                    const loanStatus = status(loan);
                    return (
                      <tr key={loan.id}>
                        <td>
                          <div className="loan-who">{loan.lender} → {loan.borrower}</div>
                          <div className="loan-date">{day(loan.date)}</div>
                        </td>
                        <td className="n">{eur(loan.initial)}</td>
                        <td className="n">{eur(loan.repaid)}</td>
                        <td className="n" style={{ fontWeight: 800 }}>{eur(0)}</td>
                        <td><span className="badge" style={{ background: loanStatus.bg, color: loanStatus.fg }}>{loanStatus.label}</span></td>
                        <td>{loan.paidOn ? day(loan.paidOn) : '—'}</td>
                      </tr>
                    );
                  })}
                  {done.length === 0 && <tr><td colSpan={6} className="empty">Aucun emprunt terminé.</td></tr>}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        <section className="g loans-panel">
          <h2>Rembourser un emprunt</h2>
          {!selectedLoan ? (
            <p className="panel-empty">Choisissez un emprunt dans la liste (bouton « Rembourser »).</p>
          ) : (
            <>
              <div className="loan-summary">
                <strong>{selectedLoan.lender} → {selectedLoan.borrower}</strong>
                <span>Restant dû : <span className="amount">{eur(remaining)}</span></span>
              </div>

              <div className="lbl">Type</div>
              <label className="radio">
                <input type="radio" name="type" checked={mode === 'total'} onChange={() => setMode('total')} />
                Remboursement total
              </label>
              <label className="radio">
                <input type="radio" name="type" checked={mode === 'partial'} onChange={() => setMode('partial')} />
                Remboursement partiel
              </label>

              <label className="field">
                <span className="lbl">Montant (max {eur(remaining)})</span>
                <input
                  className={'in' + (error ? ' is-invalid' : '')}
                  inputMode="decimal"
                  disabled={mode === 'total'}
                  value={mode === 'total' ? (remaining / 100).toFixed(2).replace('.', ',') : amountTxt}
                  onChange={(event) => setAmountTxt(event.target.value)}
                  aria-invalid={!!error}
                />
                {error && <span className="field-error" role="alert">{error}</span>}
              </label>

              {!invalid && (
                <div className="loan-preview">
                  {selectedLoan.borrower} : {money(balances[selectedLoan.borrower])} → {money(balances[selectedLoan.borrower] - amount)}<br />
                  {selectedLoan.lender} : {money(balances[selectedLoan.lender])} → {money(balances[selectedLoan.lender] + amount)}<br />
                  Reste dû : <b className="amount">{eur(remaining - amount)}</b>
                </div>
              )}

              <button className="btn primary full" type="button" disabled={invalid} onClick={confirmRepayment}>
                Confirmer le remboursement
              </button>
            </>
          )}
        </section>
      </div>
    </>
  );
}
