import { useState } from 'react';
import Icon from '../../components/Icon.jsx';
import './Audit.css';

/* Montants en centimes (entiers). Remplacer par le solde réel calculé depuis SQLite. */
const THEORETICAL = 348200;
const DENOMS = [20000, 10000, 5000, 2000, 1000, 500, 200, 100, 50];
const INITIAL_COUNTS = {
  20000: 0,
  10000: 20,
  5000: 14,
  2000: 30,
  1000: 12,
  500: 4,
  200: 11,
  100: 0,
  50: 0,
};
const INITIAL_HISTORY = [
  { id: 4, date: '2026-12-01', theo: 312000, phys: 312000 },
  { id: 3, date: '2026-11-01', theo: 294000, phys: 295500 },
  { id: 2, date: '2026-10-01', theo: 270000, phys: 268000 },
  { id: 1, date: '2026-09-01', theo: 241000, phys: 241000 },
];

const eur = (cents) => (cents < 0 ? '– ' : '')
  + (Math.abs(cents) / 100).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  + ' €';
const signed = (cents) => (cents > 0 ? '+ ' : '') + eur(cents);
const day = (isoDate) => isoDate.split('-').reverse().join('/');
const label = (denomination) => (
  denomination >= 500
    ? `Billet de ${denomination / 100} €`
    : `Pièce de ${(denomination / 100).toLocaleString('fr-FR')} €`
);

const verdict = (gap) => (
  gap === 0
    ? { text: 'Écart nul', bg: '#dcebd5', fg: '#2a5a31', msg: 'Écart nul : le coffre correspond au solde théorique' }
    : gap > 0
      ? { text: 'Excédent', bg: '#dce6f1', fg: '#1f4a78', msg: 'Excédent dans le coffre' }
      : { text: 'Manquant', bg: '#f7d9d2', fg: '#8d2616', msg: 'Montant manquant dans le coffre' }
);

export default function Audit({ theoretical = THEORETICAL }) {
  const [counts, setCounts] = useState(INITIAL_COUNTS);
  const [comment, setComment] = useState('');
  const [history, setHistory] = useState(INITIAL_HISTORY);
  const [saved, setSaved] = useState(false);

  const total = DENOMS.reduce((sum, denomination) => sum + denomination * counts[denomination], 0);
  const gap = total - theoretical;
  const currentVerdict = verdict(gap);

  const setCount = (denomination, count) => {
    setSaved(false);
    setCounts((current) => ({
      ...current,
      [denomination]: Math.max(0, Math.min(9999, Number.isFinite(count) ? Math.floor(count) : 0)),
    }));
  };

  const save = () => {
    const today = new Date().toISOString().slice(0, 10);
    setHistory((current) => [
      { id: Date.now(), date: today, theo: theoretical, phys: total, comment: comment.trim() },
      ...current,
    ]);
    setComment('');
    setSaved(true);
  };

  return (
    <>
      <header className="page-head">
        <div>
          <h1>Inventaire du coffre</h1>
          <p>Comparez l’argent réellement présent avec le solde théorique calculé par l’application.</p>
        </div>
      </header>

      <div className="audit-layout">
        <section className="g audit-form">
          <div>
            <div className="lbl">Solde théorique</div>
            <div className="amount audit-theory">{eur(theoretical)}</div>
          </div>

          <div>
            <div className="lbl">Calculatrice de billets et pièces</div>
            <div className="denoms">
              {DENOMS.map((denomination) => (
                <div className="denom" key={denomination}>
                  <span className="denom-name">{label(denomination)}</span>
                  <button
                    className="btn icon"
                    type="button"
                    aria-label={`Retirer un ${label(denomination)}`}
                    onClick={() => setCount(denomination, counts[denomination] - 1)}
                  >
                    <Icon name="minus" size={18} stroke={2.4} />
                  </button>
                  <input
                    className="denom-count"
                    type="number"
                    min="0"
                    inputMode="numeric"
                    aria-label={`Nombre : ${label(denomination)}`}
                    value={counts[denomination]}
                    onChange={(event) => setCount(denomination, event.target.valueAsNumber)}
                  />
                  <button
                    className="btn icon"
                    type="button"
                    aria-label={`Ajouter un ${label(denomination)}`}
                    onClick={() => setCount(denomination, counts[denomination] + 1)}
                  >
                    <Icon name="plus" size={18} stroke={2.4} />
                  </button>
                  <span className="amount denom-sub">{eur(denomination * counts[denomination])}</span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <div className="lbl">Montant physique compté</div>
            <span className="amount audit-total">{eur(total)}</span>
          </div>

          <div className="audit-gap" style={{ background: currentVerdict.bg, color: currentVerdict.fg }} role="status">
            <div className="lbl">Écart (physique – théorique)</div>
            <div className="amount audit-gap-value">{signed(gap)}</div>
            <div className="audit-gap-msg">{currentVerdict.msg}</div>
          </div>

          <label className="field">
            <span className="lbl">Commentaire (facultatif)</span>
            <input
              className="in"
              placeholder="Ex. Comptage après la prière du vendredi"
              value={comment}
              onChange={(event) => setComment(event.target.value)}
            />
          </label>

          <button className="btn primary tall" type="button" onClick={save}>Enregistrer dans l’historique</button>
          {saved && <div className="audit-saved" role="status">Vérification enregistrée.</div>}
        </section>

        <section className="g audit-history">
          <h2>Historique des vérifications</h2>
          <div className="table-scroll">
            <table className="tb">
              <thead>
                <tr><th>Date</th><th>Théorique</th><th>Physique</th><th>Écart</th><th>Résultat</th></tr>
              </thead>
              <tbody>
                {history.map((entry) => {
                  const entryGap = entry.phys - entry.theo;
                  const entryVerdict = verdict(entryGap);
                  return (
                    <tr key={entry.id} title={entry.comment || undefined}>
                      <td>{day(entry.date)}</td>
                      <td className="n">{eur(entry.theo)}</td>
                      <td className="n">{eur(entry.phys)}</td>
                      <td className="n" style={{ fontWeight: 800, color: entryGap < 0 ? 'var(--neg)' : undefined }}>
                        {signed(entryGap)}
                      </td>
                      <td>
                        <span className="badge" style={{ background: entryVerdict.bg, color: entryVerdict.fg }}>
                          {entryVerdict.text}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </>
  );
}
