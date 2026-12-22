import { useEffect, useState } from 'react';
import Icon from '../../components/Icon.jsx';
import { api, euro } from '../../utils/api.js';
import './Audit.css';

const DENOMS = [20000, 10000, 5000, 2000, 1000, 500, 200, 100, 50];
const EMPTY_COUNTS = Object.fromEntries(DENOMS.map((denomination) => [denomination, 0]));

const signed = (cents) => (cents > 0 ? '+ ' : cents < 0 ? '– ' : '') + euro(Math.abs(cents));
const day = (value) => (value ? value.slice(0, 10).split('-').reverse().join('/') : '—');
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

function mapHistory(row) {
  return {
    id: row.id,
    date: row.counted_at,
    theo: row.theoretical_cents,
    phys: row.physical_cents,
    gap: row.gap_cents,
    comment: row.comment,
  };
}

export default function Audit() {
  const [counts, setCounts] = useState(EMPTY_COUNTS);
  const [theoretical, setTheoretical] = useState(null);
  const [comment, setComment] = useState('');
  const [history, setHistory] = useState([]);
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const [preview, rows] = await Promise.all([
          api('/api/inventory/preview', {
            method: 'POST',
            body: JSON.stringify({ physicalCents: 0 }),
          }),
          api('/api/inventory'),
        ]);
        if (active) {
          setTheoretical(preview.theoretical_cents);
          setHistory(rows.map(mapHistory));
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

  const total = DENOMS.reduce((sum, denomination) => sum + denomination * counts[denomination], 0);
  const gap = theoretical === null ? 0 : total - theoretical;
  const currentVerdict = verdict(gap);

  const setCount = (denomination, count) => {
    setSaved(false);
    setCounts((current) => ({
      ...current,
      [denomination]: Math.max(0, Math.min(9999, Number.isFinite(count) ? Math.floor(count) : 0)),
    }));
  };

  const save = async () => {
    if (saving || theoretical === null) return;
    setSaving(true);
    setError('');
    try {
      const entry = await api('/api/inventory', {
        method: 'POST',
        body: JSON.stringify({ physicalCents: total, comment: comment.trim() }),
      });
      setTheoretical(entry.theoretical_cents);
      setHistory((current) => [mapHistory(entry), ...current]);
      setComment('');
      setSaved(true);
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <header className="page-head">
        <div>
          <h1>Inventaire du coffre</h1>
          <p>Comparez l’argent réellement présent avec le solde théorique calculé par l’application.</p>
        </div>
      </header>

      {error && <div className="app-error" role="alert">{error}</div>}
      {loading && <p role="status">Chargement du solde et de l’historique…</p>}

      {!loading && theoretical !== null && (
        <div className="audit-layout">
          <section className="g audit-form">
            <div>
              <div className="lbl">Solde théorique</div>
              <div className="amount audit-theory">{euro(theoretical)}</div>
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
                      max="9999"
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
                    <span className="amount denom-sub">{euro(denomination * counts[denomination])}</span>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <div className="lbl">Montant physique compté</div>
              <span className="amount audit-total">{euro(total)}</span>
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
                maxLength="500"
                placeholder="Ex. Comptage après la prière du vendredi"
                value={comment}
                onChange={(event) => { setComment(event.target.value); setSaved(false); }}
              />
            </label>

            <button className="btn primary tall" type="button" onClick={save} disabled={saving}>
              {saving ? 'Enregistrement…' : 'Enregistrer dans l’historique'}
            </button>
            {saved && <div className="audit-saved" role="status">Vérification enregistrée dans la base.</div>}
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
                    const entryGap = entry.gap ?? entry.phys - entry.theo;
                    const entryVerdict = verdict(entryGap);
                    return (
                      <tr key={entry.id} title={entry.comment || undefined}>
                        <td>{day(entry.date)}</td>
                        <td className="n">{euro(entry.theo)}</td>
                        <td className="n">{euro(entry.phys)}</td>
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
                  {history.length === 0 && <tr><td colSpan={5} className="empty">Aucune vérification enregistrée.</td></tr>}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
