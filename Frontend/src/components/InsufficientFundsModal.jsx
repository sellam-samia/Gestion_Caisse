import { useEffect, useMemo, useState } from 'react';
import { euro } from '../utils/api.js';
import './InsufficientFundsModal.css';

const parseCents = (text) => {
  const amount = Number(String(text).replace(/[€\s]/g, '').replace(',', '.'));
  return Number.isFinite(amount) ? Math.round(amount * 100) : NaN;
};
const inputAmount = (cents) => (cents / 100).toFixed(2).replace('.', ',');

function suggestParts(expense, envelopes) {
  let remaining = expense.amountCents;
  const ordered = [...envelopes].sort((a, b) => {
    if (a.id === expense.envelopeId) return -1;
    if (b.id === expense.envelopeId) return 1;
    return b.balanceCents - a.balanceCents;
  });
  const parts = [];
  for (const envelope of ordered) {
    const cents = Math.min(Math.max(0, envelope.balanceCents), remaining);
    if (cents > 0) {
      parts.push({ envelopeId: String(envelope.id), amount: inputAmount(cents) });
      remaining -= cents;
    }
    if (remaining === 0) break;
  }
  if (parts.length === 1) {
    const other = ordered.find((envelope) => envelope.id !== Number(parts[0].envelopeId) && envelope.balanceCents > 0);
    if (other && parseCents(parts[0].amount) > 1) {
      parts[0].amount = inputAmount(parseCents(parts[0].amount) - 1);
      parts.push({ envelopeId: String(other.id), amount: '0,01' });
    }
  }
  return parts;
}

export default function InsufficientFundsModal({
  expense,
  check,
  envelopes,
  totalBalanceCents,
  error,
  busy,
  onCancel,
  onConfirm,
}) {
  const [choice, setChoice] = useState(check.allowNegative ? 'negative' : 'loan');
  const [lenderId, setLenderId] = useState(String(check.possibleLenders[0]?.envelopeId ?? ''));
  const [parts, setParts] = useState(() => suggestParts(expense, envelopes));
  const [partsTouched, setPartsTouched] = useState(false);

  useEffect(() => {
    const onKey = (event) => event.key === 'Escape' && !busy && onCancel();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [busy, onCancel]);

  const missingCents = check.missingCents;
  const selectedIds = parts.map((part) => part.envelopeId);
  const partTotal = parts.reduce((sum, part) => sum + (parseCents(part.amount) || 0), 0);
  const splitValid = parts.length >= 2
    && new Set(selectedIds).size === parts.length
    && parts.every((part) => {
      const cents = parseCents(part.amount);
      const envelope = envelopes.find((item) => String(item.id) === part.envelopeId);
      return cents > 0 && envelope && cents <= envelope.balanceCents && !envelope.isArchived;
    })
    && partTotal === expense.amountCents;
  const selectedLender = check.possibleLenders.find((item) => String(item.envelopeId) === lenderId);
  const choiceUnavailable = (choice === 'negative' && !check.allowNegative)
    || (choice === 'loan' && !selectedLender)
    || (choice === 'split' && !splitValid);

  const preview = useMemo(() => {
    if (choice === 'negative') {
      return `${expense.envelopeName} : ${euro(check.balanceCents)} → ${euro(check.balanceCents - expense.amountCents)}`;
    }
    if (choice === 'loan' && selectedLender) {
      return `${selectedLender.name} : ${euro(selectedLender.balanceCents)} → ${euro(selectedLender.balanceCents - missingCents)} · ${expense.envelopeName} : ${euro(check.balanceCents)} → ${euro(check.balanceCents + missingCents - expense.amountCents)}`;
    }
    if (choice === 'split') {
      return parts.map((part) => {
        const envelope = envelopes.find((item) => String(item.id) === part.envelopeId);
        const cents = parseCents(part.amount) || 0;
        return envelope ? `${envelope.name} : ${euro(envelope.balanceCents)} → ${euro(envelope.balanceCents - cents)}` : '';
      }).filter(Boolean).join(' · ');
    }
    return '';
  }, [choice, expense, check, selectedLender, missingCents, parts, envelopes]);

  const updatePart = (index, key, value) => {
    setPartsTouched(true);
    setParts((current) => current.map((part, i) => i === index ? { ...part, [key]: value } : part));
  };
  const removePart = (index) => {
    setPartsTouched(true);
    setParts((current) => current.filter((_, i) => i !== index));
  };
  const addPart = () => {
    const used = new Set(selectedIds);
    const available = envelopes.find((item) => !item.isArchived && !used.has(String(item.id)) && item.balanceCents > 0);
    if (available) {
      setPartsTouched(true);
      setParts((current) => [...current, { envelopeId: String(available.id), amount: '' }]);
    }
  };
  const resetParts = () => {
    setParts(suggestParts(expense, envelopes));
    setPartsTouched(false);
  };

  return (
    <div className="if-overlay" onMouseDown={(event) => event.target === event.currentTarget && !busy && onCancel()}>
      <section className="if-card" role="dialog" aria-modal="true" aria-labelledby="if-title">
        <header className="if-heading">
          <span className="if-alert" aria-hidden="true">⚠</span>
          <div>
            <h2 id="if-title">{check.sufficient ? 'Solde actualisé' : `Solde insuffisant dans « ${expense.envelopeName} »`}</h2>
            <p>
              {check.sufficient
                ? 'Le solde de cette enveloppe suffit maintenant. Vous pouvez enregistrer la sortie.'
                : `Sortie de ${euro(expense.amountCents)} · solde disponible ${euro(check.balanceCents)} · il manque ${euro(missingCents)}`}
            </p>
          </div>
        </header>

        <p className="if-question">{check.sufficient ? 'Confirmer la sortie ?' : 'Comment financer cette dépense ?'}</p>

        {!check.sufficient && (
          <div className="if-options">
            {check.allowNegative && (
              <div className={`if-option${choice === 'negative' ? ' selected' : ''}`}>
                <input id="if-choice-negative" type="radio" name="insufficient-choice" value="negative" checked={choice === 'negative'} onChange={() => setChoice('negative')} />
                <span>
                  <label htmlFor="if-choice-negative">
                    <strong>Continuer et autoriser le solde négatif</strong>
                    <small>« {expense.envelopeName} » passera à {euro(check.balanceCents - expense.amountCents)}. Le découvert est autorisé dans les paramètres.</small>
                  </label>
                </span>
              </div>
            )}

            <div className={`if-option${choice === 'loan' ? ' selected' : ''}${!check.possibleLenders.length ? ' unavailable' : ''}`}>
              <input id="if-choice-loan" type="radio" name="insufficient-choice" value="loan" checked={choice === 'loan'} onChange={() => setChoice('loan')} disabled={!check.possibleLenders.length} />
              <span>
                <label htmlFor="if-choice-loan">
                  <strong>Emprunter depuis une autre enveloppe</strong>
                  <small>Une dette interne couvrant le manque est créée. Le total du coffre ne change pas.</small>
                </label>
                {choice === 'loan' && (
                  <span className="if-loan-fields">
                    <span>
                      <span className="lbl">Enveloppe prêteuse</span>
                      <select className="if-input" value={lenderId} onChange={(event) => setLenderId(event.target.value)} disabled={!check.possibleLenders.length}>
                        {check.possibleLenders.map((lender) => (
                          <option key={lender.envelopeId} value={lender.envelopeId}>{lender.name} · disponible {euro(lender.balanceCents)}</option>
                        ))}
                      </select>
                    </span>
                    <span>
                      <span className="lbl">Montant emprunté</span>
                      <input className="if-input" readOnly value={euro(missingCents)} />
                    </span>
                  </span>
                )}
              </span>
            </div>

            <div className={`if-option${choice === 'split' ? ' selected' : ''}`}>
              <input id="if-choice-split" type="radio" name="insufficient-choice" value="split" checked={choice === 'split'} onChange={() => { setChoice('split'); if (!partsTouched) resetParts(); }} />
              <span>
                <label htmlFor="if-choice-split">
                  <strong>Répartir la dépense sur plusieurs enveloppes</strong>
                  <small>Répartissez {euro(expense.amountCents)} entre plusieurs enveloppes disposant des fonds nécessaires.</small>
                </label>
                {choice === 'split' && (
                  <span className="if-split">
                    {parts.map((part, index) => {
                      const usedIds = new Set(parts.filter((_, i) => i !== index).map((item) => item.envelopeId));
                      return (
                        <span className="if-part" key={`${index}-${part.envelopeId}`}>
                          <select className="if-input" aria-label={`Enveloppe pour la part ${index + 1}`} value={part.envelopeId} onChange={(event) => updatePart(index, 'envelopeId', event.target.value)}>
                            <option value="">Choisir une enveloppe</option>
                            {envelopes.filter((item) => !item.isArchived && (!usedIds.has(String(item.id)) || String(item.id) === part.envelopeId)).map((item) => (
                              <option key={item.id} value={item.id}>{item.name} · disponible {euro(item.balanceCents)}</option>
                            ))}
                          </select>
                          <input className="if-input if-part-amount" aria-label={`Montant de la part ${index + 1}`} inputMode="decimal" value={part.amount} onChange={(event) => updatePart(index, 'amount', event.target.value)} />
                          {parts.length > 2 && <button className="if-remove" type="button" aria-label={`Retirer la part ${index + 1}`} onClick={() => removePart(index)}>×</button>}
                        </span>
                      );
                    })}
                    <span className="if-split-actions">
                      <button className="if-link" type="button" onClick={addPart} disabled={parts.length >= envelopes.length}>+ Ajouter une enveloppe</button>
                      <span className={partTotal === expense.amountCents ? 'if-sum valid' : 'if-sum'}>Total : {euro(partTotal)} / {euro(expense.amountCents)}</span>
                    </span>
                  </span>
                )}
              </span>
            </div>
          </div>
        )}

        {error && <p className="if-error" role="alert">{error}</p>}
        {preview && <p className="if-preview"><strong>Après :</strong> {preview}</p>}
        {choice === 'negative' && <p className="if-total">Total du coffre après sortie : {euro(totalBalanceCents - expense.amountCents)}</p>}

        <footer className="if-actions">
          <button className="btn" type="button" onClick={onCancel} disabled={busy}>Annuler</button>
          <button className="btn primary" type="button" disabled={busy || (!check.sufficient && choiceUnavailable)} onClick={() => onConfirm(choice, {
            lenderEnvelopeId: Number(lenderId),
            parts: parts.map((part) => ({ envelopeId: Number(part.envelopeId), amountCents: parseCents(part.amount) })),
          })}>
            {busy ? 'Enregistrement…' : 'Confirmer'}
          </button>
        </footer>
      </section>
    </div>
  );
}
