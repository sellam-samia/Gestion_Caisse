import { useEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import { formatEuro } from '../utils/envelope.js';
import './EnvelopeForm.css';

const COLORS = ['#7a5130', '#2f5d8a', '#b5562f', '#7b4a6b', '#a8325e', '#2f6f6a', '#b8862e'];
const ICONS = ['heart', 'user', 'bolt', 'home', 'star', 'hammer'];

const toCents = (text) => {
  const value = String(text).replace(/[€\s\u00a0\u202f]/g, '').replace(',', '.');
  if (value === '') return 0;
  const amount = Number(value);
  return Number.isFinite(amount) ? Math.round(amount * 100) : NaN;
};

export default function EnvelopeForm({ envelope = null, onClose, onSave }) {
  const editing = !!envelope;
  const [name, setName] = useState(envelope?.name ?? '');
  const [description, setDescription] = useState(envelope?.description ?? '');
  const [target, setTarget] = useState(envelope?.target ?? '');
  const [initial, setInitial] = useState(editing ? '' : '0,00');
  const [alertBelow, setAlertBelow] = useState(envelope?.alertBelow != null ? formatEuro(envelope.alertBelow) : '');
  const [color, setColor] = useState(envelope?.color ?? COLORS[0]);
  const [icon, setIcon] = useState(envelope?.icon ?? ICONS[0]);
  const [tried, setTried] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const nameRef = useRef(null);

  useEffect(() => {
    nameRef.current?.focus();
    const onKeyDown = (event) => {
      if (event.key === 'Escape' && !saving) onClose?.();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose, saving]);

  const targetCents = toCents(target);
  const initialCents = toCents(initial);
  const alertCents = toCents(alertBelow);
  const errors = {
    name: name.trim() ? '' : 'Le nom est obligatoire.',
    target: Number.isNaN(targetCents) || targetCents < 0 ? 'Montant invalide.' : '',
    initial: !editing && (Number.isNaN(initialCents) || initialCents < 0) ? 'Montant invalide.' : '',
    alertBelow: Number.isNaN(alertCents) || alertCents < 0 ? 'Montant invalide.' : '',
  };
  const valid = !Object.values(errors).some(Boolean);
  const errorFor = (field) => tried && errors[field];

  const submit = async (event) => {
    event.preventDefault();
    setTried(true);
    if (!valid || saving) return;
    setSaving(true);
    setSaveError('');
    try {
      await onSave?.({
        name: name.trim(),
        description: description.trim(),
        color,
        icon,
        target: targetCents,
        initial: editing ? undefined : initialCents,
        alertBelow: alertBelow.trim() ? alertCents : null,
      });
    } catch (error) {
      setSaveError(error.message);
    } finally {
      setSaving(false);
    }
  };

  const formatMoney = (setter) => (event) => {
    const cents = toCents(event.target.value);
    if (!Number.isNaN(cents) && event.target.value.trim()) setter(formatEuro(cents));
  };

  return (
    <div className="ef-scrim" onMouseDown={(event) => event.target === event.currentTarget && !saving && onClose?.()}>
      <form className="ef-modal" role="dialog" aria-modal="true" aria-labelledby="ef-title" onSubmit={submit} noValidate>
        <div className="ef-head">
          <div>
            <h2 id="ef-title">{editing ? 'Modifier l’enveloppe' : 'Nouvelle enveloppe'}</h2>
            <p>Le solde initial ne peut pas être modifié après la création.</p>
          </div>
          <button type="button" className="btn ef-close" aria-label="Fermer" onClick={onClose} disabled={saving}>
            <Icon name="plus" size={20} stroke={2.2} />
          </button>
        </div>

        <div className="ef-body">
          <label className="field">
            <span className="lbl">Nom de l’enveloppe *</span>
            <input
              ref={nameRef}
              className={`in${errorFor('name') ? ' is-invalid' : ''}`}
              value={name}
              onChange={(event) => setName(event.target.value)}
              aria-invalid={!!errorFor('name')}
            />
            {errorFor('name') && <span className="field-error" role="alert">{errors.name}</span>}
          </label>

          <label className="field">
            <span className="lbl">Description</span>
            <input className="in" value={description} onChange={(event) => setDescription(event.target.value)} />
          </label>

          <div className="ef-row">
            <label className="field">
              <span className="lbl">Budget cible</span>
              <input
                className={`in${errorFor('target') ? ' is-invalid' : ''}`}
                inputMode="decimal"
                placeholder="0,00 €"
                value={target}
                onChange={(event) => setTarget(event.target.value)}
                onBlur={formatMoney(setTarget)}
                aria-invalid={!!errorFor('target')}
              />
              {errorFor('target') && <span className="field-error" role="alert">{errors.target}</span>}
            </label>
            <label className="field">
              <span className="lbl">Solde initial</span>
              {editing ? (
                <input className="in" disabled value={envelope.initial != null ? formatEuro(envelope.initial) : '—'} />
              ) : (
                <input
                  className={`in${errorFor('initial') ? ' is-invalid' : ''}`}
                  inputMode="decimal"
                  value={initial}
                  onChange={(event) => setInitial(event.target.value)}
                  onBlur={formatMoney(setInitial)}
                  aria-invalid={!!errorFor('initial')}
                />
              )}
              {errorFor('initial') && <span className="field-error" role="alert">{errors.initial}</span>}
            </label>
            <label className="field">
              <span className="lbl">Seuil d’alerte</span>
              <input
                className={`in${errorFor('alertBelow') ? ' is-invalid' : ''}`}
                inputMode="decimal"
                placeholder="0,00 €"
                value={alertBelow}
                onChange={(event) => setAlertBelow(event.target.value)}
                onBlur={formatMoney(setAlertBelow)}
                aria-invalid={!!errorFor('alertBelow')}
              />
              {errorFor('alertBelow') && <span className="field-error" role="alert">{errors.alertBelow}</span>}
            </label>
          </div>

          <div className="ef-pick">
            <div>
              <div className="lbl">Couleur</div>
              <div className="ef-colors" role="radiogroup" aria-label="Couleur">
                {COLORS.map((option) => (
                  <button
                    key={option}
                    type="button"
                    role="radio"
                    aria-checked={option === color}
                    aria-label={option}
                    className={`ef-color${option === color ? ' is-on' : ''}`}
                    style={{ background: option }}
                    onClick={() => setColor(option)}
                  />
                ))}
              </div>
            </div>
            <div>
              <div className="lbl">Icône</div>
              <div className="ef-icons" role="radiogroup" aria-label="Icône">
                {ICONS.map((option) => (
                  <button
                    key={option}
                    type="button"
                    role="radio"
                    aria-checked={option === icon}
                    aria-label={option}
                    className={`ef-icon${option === icon ? ' is-on' : ''}`}
                    onClick={() => setIcon(option)}
                  >
                    <Icon name={option} size={22} />
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="ef-preview">
            <div className="ef-preview-icon" style={{ background: `${color}24`, color }}>
              <Icon name={icon} size={22} />
            </div>
            <p>
              <b>Aperçu de la carte :</b> {name.trim() || 'Sans nom'} ·{' '}
              <span className="amount">{editing ? (envelope.balance ?? '—') : formatEuro(Number.isNaN(initialCents) ? 0 : initialCents)}</span> · budget cible{' '}
              <span className="amount">{formatEuro(Number.isNaN(targetCents) ? 0 : targetCents)}</span>.{' '}
              {editing ? 'Les modifications seront visibles dans le tableau de bord.' : 'L’enveloppe apparaîtra dans le tableau de bord.'}
            </p>
          </div>

          {saveError && <p className="field-error" role="alert">{saveError}</p>}

          <div className="ef-actions">
            <button type="button" className="btn" onClick={onClose} disabled={saving}>Annuler</button>
            <button type="submit" className="btn primary" disabled={saving}>
              {saving ? 'Enregistrement…' : 'Enregistrer l’enveloppe'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
