import { useEffect, useMemo, useState } from 'react';
import Icon from '../../components/Icon.jsx';
import { api, euro } from '../../utils/api.js';
import './Loans.css';

const toCents = (text) => {
  const amount = Number(String(text).replace(/[€\s]/g, '').replace(',', '.'));
  return Number.isFinite(amount) ? Math.round(amount * 100) : NaN;
};

const day = (isoDate) => (isoDate ? isoDate.slice(0, 10).split('-').reverse().join('/') : '—');
const today = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};
const status = (loan) => (
  loan.status === 'CANCELLED'
    ? { label: 'Dette annulée', bg: '#f3e2b4', fg: '#6b4a0a' }
    : loan.repaid >= loan.initial
    ? { label: 'Remboursé', bg: '#dcebd5', fg: '#2a5a31' }
    : loan.repaid > 0
      ? { label: 'Partiel', bg: '#f3e2b4', fg: '#6b4a0a' }
      : { label: 'En cours', bg: '#dce6f1', fg: '#1f4a78' }
);
const money = (cents) => (
  <span className="amount" style={{ color: cents < 0 ? 'var(--neg)' : undefined }}>
    {cents < 0 ? '– ' : ''}{euro(Math.abs(cents))}
  </span>
);

function mapLoan(loan) {
  return {
    ...loan,
    lender: loan.lenderName,
    borrower: loan.borrowerName,
    date: loan.loanDate ?? loan.createdAt,
    initial: loan.initialCents,
    repaid: loan.repaidCents,
    paidOn: loan.closedAt,
  };
}

export default function Loans({ onExportPdf, onDataChange }) {
  const [loans, setLoans] = useState([]);
  const [history, setHistory] = useState([]);
  const [envelopes, setEnvelopes] = useState([]);
  const [balances, setBalances] = useState({});
  const [selectedId, setSelectedId] = useState(null);
  const [mode, setMode] = useState('partial');
  const [amountTxt, setAmountTxt] = useState('');
  const [newMode, setNewMode] = useState('loan');
  const [newOpen, setNewOpen] = useState(false);
  const [draft, setDraft] = useState({ fromId: '', toId: '', amount: '', date: today(), reason: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [cancelConfirm, setCancelConfirm] = useState(false);
  const [cancelReason, setCancelReason] = useState('');

  const fetchData = () => Promise.all([
    api('/api/loans'),
    api('/api/loans/history'),
    api('/api/envelopes'),
  ]);
  const applyData = ([activeLoans, completedLoans, activeEnvelopes]) => {
    const mappedActive = activeLoans.map(mapLoan);
    setLoans(mappedActive);
    setHistory(completedLoans.map(mapLoan));
    setEnvelopes(activeEnvelopes);
    setBalances(Object.fromEntries(activeEnvelopes.map((envelope) => [envelope.name, envelope.balanceCents])));
    setSelectedId((current) => mappedActive.some((loan) => loan.id === current) ? current : mappedActive[0]?.id ?? null);
  };

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const data = await fetchData();
        if (active) {
          applyData(data);
          setError('');
        }
      } catch (loadError) {
        if (active) setError(loadError.message);
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => { active = false; };
  }, []);

  const reload = async () => {
    try {
      applyData(await fetchData());
      setError('');
    } catch (loadError) {
      setError(loadError.message);
    }
  };

  const open = loans;
  const done = history;
  const selectedLoan = open.find((loan) => loan.id === selectedId) || null;
  const remaining = selectedLoan ? selectedLoan.initial - selectedLoan.repaid : 0;
  const amount = mode === 'total' ? remaining : toCents(amountTxt);
  const invalid = !selectedLoan || !(amount > 0) || amount > remaining;
  const eligibleEnvelopes = useMemo(() => envelopes.filter((envelope) => !envelope.isArchived), [envelopes]);
  const lenderEnvelope = selectedLoan
    ? eligibleEnvelopes.find((envelope) => envelope.name === selectedLoan.lender)
    : null;
  const lenderTargetCents = lenderEnvelope?.targetCents ?? 0;
  const lenderBalanceCents = selectedLoan ? (balances[selectedLoan.lender] ?? 0) : 0;
  const recommendCancellation = !!selectedLoan
    && lenderTargetCents > 0
    && lenderBalanceCents > lenderTargetCents;
  const amountError = selectedLoan && mode === 'partial' && amountTxt !== '' && invalid
    ? (Number.isNaN(amount)
      ? 'Montant invalide.'
      : amount <= 0
        ? 'Le montant doit être positif.'
        : `Maximum ${euro(remaining)}.`)
    : '';
  const transferAmountCents = toCents(draft.amount);
  const sourceEnvelope = eligibleEnvelopes.find((envelope) => envelope.id === Number(draft.fromId));
  const destinationEnvelope = eligibleEnvelopes.find((envelope) => envelope.id === Number(draft.toId));
  const hasMovementPreview = sourceEnvelope && destinationEnvelope
    && sourceEnvelope.id !== destinationEnvelope.id && transferAmountCents > 0;

  const pickLoan = (loan) => {
    setSelectedId(loan.id);
    setMode('partial');
    setCancelConfirm(false);
    setCancelReason('');
    setAmountTxt(((loan.initial - loan.repaid) / 100).toFixed(2).replace('.', ','));
  };

  const confirmCancellation = async () => {
    if (!selectedLoan) return;
    setError('');
    try {
      await api(`/api/loans/${selectedLoan.id}/cancel`, {
        method: 'POST',
        body: JSON.stringify({ reason: cancelReason.trim() }),
      });
      setCancelConfirm(false);
      setCancelReason('');
      await reload();
      await onDataChange?.();
    } catch (saveError) {
      setError(saveError.message);
    }
  };

  const confirmRepayment = async () => {
    if (invalid || !selectedLoan) return;
    setError('');
    try {
      await api(`/api/loans/${selectedLoan.id}/repay`, {
        method: 'POST',
        body: JSON.stringify({ amountCents: amount }),
      });
      await reload();
      await onDataChange?.();
      setAmountTxt('');
    } catch (saveError) {
      setError(saveError.message);
    }
  };

  const openCreateForm = (kind) => {
    setNewMode(kind);
    setDraft({
      fromId: eligibleEnvelopes[0]?.id ?? '',
      toId: eligibleEnvelopes[1]?.id ?? '',
      amount: '',
      date: today(),
      reason: '',
    });
    setError('');
    setNewOpen(true);
  };

  const createMovement = async (event) => {
    event.preventDefault();
    const amountCents = toCents(draft.amount);
    if (!draft.fromId || !draft.toId || draft.fromId === draft.toId || !(amountCents > 0)) {
      setError('Choisissez deux enveloppes différentes et un montant positif.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const body = {
        amountCents,
        opDate: draft.date,
        reason: draft.reason.trim(),
      };
      if (newMode === 'loan') {
        await api('/api/loans', {
          method: 'POST',
          body: JSON.stringify({
            ...body,
            lenderEnvelopeId: Number(draft.fromId),
            borrowerEnvelopeId: Number(draft.toId),
          }),
        });
      } else {
        await api('/api/transfers', {
          method: 'POST',
          body: JSON.stringify({
            ...body,
            fromEnvelopeId: Number(draft.fromId),
            toEnvelopeId: Number(draft.toId),
          }),
        });
      }
      setNewOpen(false);
      await reload();
      await onDataChange?.();
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <p role="status">Chargement des emprunts…</p>;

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
          <button className="btn" type="button" onClick={() => openCreateForm('transfer')} disabled={eligibleEnvelopes.length < 2}>
            <Icon name="swap" size={18} />Nouvelle permutation
          </button>
          <button className="btn primary" type="button" onClick={() => openCreateForm('loan')} disabled={eligibleEnvelopes.length < 2}>
            <Icon name="swap" size={18} />Nouvel emprunt
          </button>
        </div>
      </header>

      {error && !newOpen && <div className="app-error" role="alert">{error}</div>}

      <div className="loans-layout">
        <div className="loans-main">
          <section className="g loans-card">
            <h2>En cours <small>({open.length})</small></h2>
            <div className="table-scroll">
              <table className="tb loans-table">
                <thead>
                  <tr><th>Prêteuse → Emprunteuse</th><th>Initial</th><th>Remboursé</th><th>Restant</th><th>Statut</th><th /></tr>
                </thead>
                <tbody>
                  {open.map((loan) => {
                    const loanStatus = status(loan);
                    return (
                      <tr key={loan.id} className={loan.id === selectedId ? 'is-selected' : ''}>
                        <td><div className="loan-who">{loan.lender} → {loan.borrower}</div><div className="loan-date">{day(loan.date)}</div></td>
                        <td className="n">{euro(loan.initial)}</td>
                        <td className="n">{euro(loan.repaid)}</td>
                        <td className="n loan-remaining">{euro(loan.initial - loan.repaid)}</td>
                        <td><span className="badge" style={{ background: loanStatus.bg, color: loanStatus.fg }}>{loanStatus.label}</span></td>
                        <td><button className={'btn sm-h' + (loan.id === selectedId ? ' primary' : '')} type="button" onClick={() => pickLoan(loan)}>Rembourser</button></td>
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
              <table className="tb loans-table">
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
                          {loan.cancellationReason && <div className="loan-cancellation-reason">{loan.cancellationReason}</div>}
                        </td>
                        <td className="n">{euro(loan.initial)}</td>
                        <td className="n">{euro(loan.repaid)}</td>
                        <td className="n loan-remaining">{euro(0)}</td>
                        <td><span className="badge" style={{ background: loanStatus.bg, color: loanStatus.fg }}>{loanStatus.label}</span></td>
                        <td>{day(loan.paidOn)}</td>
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
            <p className="panel-empty">Aucun emprunt actif à rembourser.</p>
          ) : (
            <>
              <div className="loan-summary">
                <strong>{selectedLoan.lender} → {selectedLoan.borrower}</strong>
                <span>Restant dû : <span className="amount">{euro(remaining)}</span></span>
              </div>
              <div className="lbl">Type</div>
              <label className="radio"><input type="radio" name="type" checked={mode === 'total'} onChange={() => setMode('total')} />Remboursement total</label>
              <label className="radio"><input type="radio" name="type" checked={mode === 'partial'} onChange={() => setMode('partial')} />Remboursement partiel</label>
              <label className="field">
                <span className="lbl">Montant (max {euro(remaining)})</span>
                <input
                  className={'in' + (amountError ? ' is-invalid' : '')}
                  inputMode="decimal"
                  disabled={mode === 'total'}
                  value={mode === 'total' ? (remaining / 100).toFixed(2).replace('.', ',') : amountTxt}
                  onChange={(event) => setAmountTxt(event.target.value)}
                  aria-invalid={!!amountError}
                />
                {amountError && <span className="field-error" role="alert">{amountError}</span>}
              </label>
              {!invalid && (
                <div className="loan-preview">
                  {selectedLoan.borrower} : {money(balances[selectedLoan.borrower] ?? 0)} → {money((balances[selectedLoan.borrower] ?? 0) - amount)}<br />
                  {selectedLoan.lender} : {money(balances[selectedLoan.lender] ?? 0)} → {money((balances[selectedLoan.lender] ?? 0) + amount)}<br />
                  Reste dû : <b className="amount">{euro(remaining - amount)}</b>
                </div>
              )}
              {recommendCancellation && !invalid && (
                <div className="loan-target-recommendation" role="status">
                  <strong>Recommandation : annuler cette dette</strong>
                  <p>
                    {selectedLoan.lender} dépasse son budget cible
                    ({euro(lenderBalanceCents)} pour un cible de {euro(lenderTargetCents)}).
                    Rembourser pourrait déplacer inutilement les fonds déjà disponibles.
                  </p>
                  {!cancelConfirm ? (
                    <button className="btn loan-cancel-option" type="button" onClick={() => setCancelConfirm(true)}>
                      Annuler la dette sans remboursement
                    </button>
                  ) : (
                    <div className="loan-cancel-confirm">
                      <label className="field">
                        <span className="lbl">Motif de l’annulation</span>
                        <input
                          className="in"
                          value={cancelReason}
                          onChange={(event) => setCancelReason(event.target.value)}
                          placeholder="Exemple : budget cible dépassé"
                        />
                      </label>
                      <p>Cette action supprime la dette sans changer les soldes des enveloppes.</p>
                      <div className="loan-cancel-actions">
                        <button className="btn" type="button" onClick={() => setCancelConfirm(false)}>Revenir</button>
                        <button className="btn loan-cancel-confirm-btn" type="button" onClick={confirmCancellation}>OK, annuler la dette</button>
                      </div>
                    </div>
                  )}
                </div>
              )}
              <button className="btn primary full" type="button" disabled={invalid} onClick={confirmRepayment}>Confirmer le remboursement réel</button>
            </>
          )}
        </section>
      </div>

      {newOpen && (
        <div className="loan-modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && !saving && setNewOpen(false)}>
          <form className="g loan-create" role="dialog" aria-modal="true" aria-labelledby="loan-create-title" onSubmit={createMovement}>
            <header>
              <h2 id="loan-create-title">Permutation entre enveloppes</h2>
              <button className="om-close" type="button" aria-label="Fermer" onClick={() => setNewOpen(false)} disabled={saving}>×</button>
            </header>
            <div className="movement-modes" role="group" aria-label="Type de permutation">
              <button
                className={newMode === 'loan' ? 'is-active' : ''}
                type="button"
                aria-pressed={newMode === 'loan'}
                onClick={() => setNewMode('loan')}
              >
                Emprunt (avec dette)
              </button>
              <button
                className={newMode === 'transfer' ? 'is-active' : ''}
                type="button"
                aria-pressed={newMode === 'transfer'}
                onClick={() => setNewMode('transfer')}
              >
                Transfert définitif (sans dette)
              </button>
            </div>
            <div className="movement-pairs">
              <label className="field">
                <span className="lbl">{newMode === 'loan' ? 'Enveloppe prêteuse *' : 'Enveloppe source *'}</span>
                <select className="in" value={draft.fromId} onChange={(event) => setDraft((current) => ({ ...current, fromId: event.target.value }))}>
                  {eligibleEnvelopes.map((envelope) => <option key={envelope.id} value={envelope.id}>{envelope.name} · {euro(envelope.balanceCents)}</option>)}
                </select>
              </label>
              <span className="movement-arrow" aria-hidden="true">→</span>
              <label className="field">
                <span className="lbl">{newMode === 'loan' ? 'Enveloppe emprunteuse *' : 'Enveloppe destinataire *'}</span>
                <select className="in" value={draft.toId} onChange={(event) => setDraft((current) => ({ ...current, toId: event.target.value }))}>
                  {eligibleEnvelopes.map((envelope) => <option key={envelope.id} value={envelope.id}>{envelope.name} · {euro(envelope.balanceCents)}</option>)}
                </select>
              </label>
            </div>
            <div className="movement-fields">
              <label className="field">
                <span className="lbl">Montant *</span>
                <input className="in" inputMode="decimal" value={draft.amount} onChange={(event) => setDraft((current) => ({ ...current, amount: event.target.value }))} />
              </label>
              <label className="field">
                <span className="lbl">Date</span>
                <input className="in" type="date" value={draft.date} onChange={(event) => setDraft((current) => ({ ...current, date: event.target.value }))} />
              </label>
            </div>
            <label className="field">
              <span className="lbl">Motif</span>
              <input className="in" value={draft.reason} onChange={(event) => setDraft((current) => ({ ...current, reason: event.target.value }))} />
            </label>
            {newMode === 'loan' ? (
              <div className="movement-notice loan-notice" role="status">
                Une dette interne est créée : {destinationEnvelope?.name || 'L’enveloppe emprunteuse'} devra rembourser {draft.amount && transferAmountCents > 0 ? euro(transferAmountCents) : 'le montant'} à {sourceEnvelope?.name || 'l’enveloppe prêteuse'}. Le total du coffre ne change pas.
              </div>
            ) : (
              <div className="movement-notice transfer-notice" role="status">
                Le montant est transféré définitivement. Aucune dette ne sera créée et le total du coffre reste inchangé.
              </div>
            )}
            {hasMovementPreview && (
              <div className="movement-preview" aria-label="Aperçu des soldes après la permutation">
                <div><strong>{sourceEnvelope.name}</strong><span>{euro(sourceEnvelope.balanceCents)} → {euro(sourceEnvelope.balanceCents - transferAmountCents)}</span></div>
                <div><strong>{destinationEnvelope.name}</strong><span>{euro(destinationEnvelope.balanceCents)} → {euro(destinationEnvelope.balanceCents + transferAmountCents)}</span></div>
                <div><strong>Total du coffre</strong><span>Inchangé</span></div>
              </div>
            )}
            {error && <p className="loan-create-error" role="alert">{error}</p>}
            <div className="loan-create-actions">
              <button className="btn" type="button" onClick={() => setNewOpen(false)} disabled={saving}>Annuler</button>
              <button className="btn primary" type="submit" disabled={saving}>{saving ? 'Enregistrement…' : newMode === 'loan' ? 'Enregistrer l’emprunt' : 'Enregistrer le transfert'}</button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
