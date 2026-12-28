import { useEffect, useState } from 'react';
import { api, apiHref } from '../../utils/api.js';
import './sauvegarde.css';
import { getLocale } from '../../i18n.js';

const formatDate = (value, language) => value
  ? new Intl.DateTimeFormat(getLocale(language), { dateStyle: 'short', timeStyle: 'short' }).format(new Date(value.replace(' ', 'T')))
  : '—';

export default function Sauvegarde({ language = 'fr' }) {
  const [destination, setDestination] = useState('');
  const [autoSave, setAutoSave] = useState(true);
  const [autoFolder, setAutoFolder] = useState('');
  const [last, setLast] = useState(null);
  const [history, setHistory] = useState([]);
  const [restorePath, setRestorePath] = useState('');
  const [validation, setValidation] = useState(null);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [restoreConfirmOpen, setRestoreConfirmOpen] = useState(false);
  const [restoreComplete, setRestoreComplete] = useState(false);

  useEffect(() => {
    if (!restoreConfirmOpen || busy) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setRestoreConfirmOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [restoreConfirmOpen, busy]);

  const load = async () => {
    try {
      const [lastResult, log, settings] = await Promise.all([
        api('/api/backup/last'),
        api('/api/backup/log'),
        api('/api/settings'),
      ]);
      setLast(lastResult);
      setHistory(log);
      setAutoSave(Boolean(settings.auto_backup_enabled));
      setAutoFolder(settings.auto_backup_dir ?? '');
      setError('');
      setMessage('');
    } catch (loadError) {
      setError(loadError.message);
    }
  };

  useEffect(() => {
    let active = true;
    Promise.all([api('/api/backup/last'), api('/api/backup/log'), api('/api/settings')])
      .then(([lastResult, log, settings]) => {
        if (!active) return;
        setLast(lastResult);
        setHistory(log);
        setAutoSave(Boolean(settings.auto_backup_enabled));
        setAutoFolder(settings.auto_backup_dir ?? '');
        setError('');
      })
      .catch((loadError) => {
        if (active) setError(loadError.message);
      });
    return () => { active = false; };
  }, []);

  const backup = async () => {
    if (busy) return;
    setBusy('backup');
    setMessage('');
    setError('');
    try {
      const result = await api('/api/backup/manual', {
        method: 'POST',
        body: JSON.stringify({ destDir: destination.trim() || undefined }),
      });
      setMessage(`Sauvegarde terminée : ${result.file_name}`);
      setDestination('');
      await load();
    } catch (actionError) {
      setError(actionError.message);
    } finally {
      setBusy('');
    }
  };

  const saveAutoSettings = async () => {
    if (busy) return;
    setBusy('settings');
    setError('');
    setMessage('');
    try {
      await api('/api/settings/backup', {
        method: 'PUT',
        body: JSON.stringify({ autoBackupEnabled: autoSave, autoBackupDir: autoFolder.trim() || null }),
      });
      setMessage('Paramètres de sauvegarde automatique enregistrés.');
      setError('');
    } catch (actionError) {
      setError(actionError.message);
    } finally {
      setBusy('');
    }
  };

  const validate = async () => {
    if (busy || !restorePath.trim()) return;
    setBusy('validate');
    setValidation(null);
    setMessage('');
    setError('');
    try {
      const summary = await api('/api/backup/validate', {
        method: 'POST',
        body: JSON.stringify({ path: restorePath.trim() }),
      });
      setValidation(summary);
      setError('');
    } catch (actionError) {
      setError(actionError.message);
    } finally {
      setBusy('');
    }
  };

  const restore = async () => {
    if (!validation || busy) return;
    setRestoreConfirmOpen(false);
    setBusy('restore');
    setError('');
    try {
      await api('/api/backup/restore', {
        method: 'POST',
        body: JSON.stringify({ path: restorePath.trim(), confirmed: true }),
      });
      setRestoreComplete(true);
    } catch (actionError) {
      setError(actionError.message);
      setBusy('');
    }
  };

  return (
    <>
      <header className="page-head">
        <div>
          <h1>Sauvegarde et restauration</h1>
          <p>Les sauvegardes sont enregistrées par le backend sur l’ordinateur qui héberge la base.</p>
        </div>
      </header>

      {error && <div className="app-error" role="alert">{error}</div>}
      {message && <div className="sauv-banner" role="status">{message}</div>}
      <div className="sauv-banner">
        {last
          ? `✓ Dernière sauvegarde réussie · ${formatDate(last.created_at, language)} · ${last.target_path || '—'}`
          : 'Aucune sauvegarde réussie enregistrée.'}
      </div>

      <div className="sauv-grid">
        <section className="g sauv-card">
          <h2>Sauvegarde manuelle</h2>
          <p>Copie la base, les justificatifs et le logo. Laissez vide pour utiliser le dossier de sauvegarde configuré sur le serveur.</p>
          <label className="sauv-field">
            <span className="lbl">Dossier de destination sur le serveur (facultatif)</span>
            <input className="sauv-in" value={destination} onChange={(event) => setDestination(event.target.value)} placeholder="Ex. E:\Sauvegardes" />
          </label>
          <button className="btn primary sauv-full" type="button" onClick={backup} disabled={!!busy}>
            {busy === 'backup' ? 'Sauvegarde…' : 'Sauvegarder maintenant'}
          </button>
          {last && (
            <a className="btn sauv-full" href={apiHref(`/api/backup/${last.id}/download`)} download={last.target_path?.split(/[\\/]/).pop()}>
              Télécharger la dernière sauvegarde
            </a>
          )}
        </section>

        <section className="g sauv-card">
          <h2>Sauvegarde automatique</h2>
          <p>Le backend effectue cette copie à la fermeture de l’application.</p>
          <label className="sauv-check">
            <input type="checkbox" checked={autoSave} onChange={(event) => setAutoSave(event.target.checked)} />
            Sauvegarder à la fermeture
          </label>
          <label className="sauv-field">
            <span className="lbl">Dossier automatique sur le serveur</span>
            <input className="sauv-in" value={autoFolder} onChange={(event) => setAutoFolder(event.target.value)} placeholder="Dossier par défaut du serveur" />
          </label>
          <button className="btn primary sauv-full" type="button" onClick={saveAutoSettings} disabled={!!busy}>
            {busy === 'settings' ? 'Enregistrement…' : 'Enregistrer la configuration'}
          </button>
          <div className="sauv-warning">
            Les chemins désignent des dossiers accessibles au serveur, pas au navigateur.
          </div>
        </section>

        <section className="g sauv-card">
          <h2>Restaurer une sauvegarde</h2>
          <p>Validez le fichier avant de remplacer les données actuelles. Le serveur crée une sauvegarde de sécurité préalable.</p>
          <label className="sauv-field">
            <span className="lbl">Chemin du fichier .db sur le serveur</span>
            <input className="sauv-in" value={restorePath} onChange={(event) => { setRestorePath(event.target.value); setValidation(null); }} placeholder="Ex. E:\Sauvegardes\caisse_2026-12-22.db" />
          </label>
          <button className="btn sauv-full" type="button" onClick={validate} disabled={!!busy || !restorePath.trim()}>
            {busy === 'validate' ? 'Vérification…' : 'Vérifier le fichier'}
          </button>
          {validation && (
            <p className="sauv-ok" role="status">
              ✓ Fichier exploitable · {validation.envelopes_count} enveloppes · {validation.operations_count} opérations · {(validation.size_bytes / 1024 / 1024).toFixed(2)} Mo
            </p>
          )}
          <button className="btn danger sauv-full" type="button" onClick={() => setRestoreConfirmOpen(true)} disabled={!!busy || !validation}>
            {busy === 'restore' ? 'Restauration…' : 'Restaurer cette sauvegarde…'}
          </button>
        </section>
      </div>

      <section className="g sauv-history">
        <h2>Historique des sauvegardes</h2>
        <div className="table-scroll">
          <table className="tb">
            <thead><tr><th>Date</th><th>Type</th><th>Statut</th><th>Fichier / erreur</th><th>Taille</th><th>Action</th></tr></thead>
            <tbody>
              {history.map((item) => (
                <tr key={item.id}>
                  <td>{formatDate(item.created_at, language)}</td>
                  <td>{item.kind === 'AUTO' ? 'Automatique' : item.kind === 'MANUAL' ? 'Manuelle' : 'Avant restauration'}</td>
                  <td>{item.status === 'OK' ? 'Réussie' : 'Échec'}</td>
                  <td>{item.status === 'OK' ? item.target_path : item.error_message}</td>
                  <td>{item.size_bytes ? `${(item.size_bytes / 1024 / 1024).toFixed(2)} Mo` : '—'}</td>
                  <td>{item.status === 'OK' && <a className="link" href={apiHref(`/api/backup/${item.id}/download`)} download>Télécharger</a>}</td>
                </tr>
              ))}
              {history.length === 0 && <tr><td colSpan={6} className="empty">Aucune sauvegarde dans l’historique.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      {restoreConfirmOpen && validation && (
        <div className="sauv-confirm-overlay" onMouseDown={(event) => event.target === event.currentTarget && !busy && setRestoreConfirmOpen(false)}>
          <section className="g sauv-confirm-card" role="dialog" aria-modal="true" aria-labelledby="sauv-confirm-title">
            <h2 id="sauv-confirm-title">Confirmer la restauration</h2>
            <p>Remplacer les données actuelles par cette sauvegarde ?</p>
            <p className="sauv-confirm-count">
              {validation.envelopes_count} <span>{language === 'ar' ? 'أظرف' : 'enveloppes'}</span> · {validation.operations_count} <span>{language === 'ar' ? 'عمليات' : 'opérations'}</span>
            </p>
            <p>Une copie de l'état actuel sera créée avant la restauration.</p>
            <div className="sauv-confirm-actions">
              <button className="btn" type="button" onClick={() => setRestoreConfirmOpen(false)} disabled={!!busy}>Annuler</button>
              <button className="btn danger" type="button" onClick={restore} disabled={!!busy}>
                {busy === 'restore' ? 'Restauration…' : 'Confirmer'}
              </button>
            </div>
          </section>
        </div>
      )}

      {restoreComplete && (
        <div className="sauv-confirm-overlay">
          <section className="g sauv-confirm-card" role="dialog" aria-modal="true" aria-labelledby="sauv-complete-title">
            <h2 id="sauv-complete-title">Restauration terminée</h2>
            <p>Les données ont été restaurées. Rechargez l’application pour les afficher.</p>
            <div className="sauv-confirm-actions">
              <button className="btn primary" type="button" onClick={() => window.location.reload()}>
                Recharger l’application
              </button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
