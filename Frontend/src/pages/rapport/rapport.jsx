import { useEffect, useMemo, useState } from 'react';
import { api, apiHref, euro } from '../../utils/api.js';
import './rapport.css';
import { getLocale } from '../../i18n.js';

function IconFichier() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
      <path d="M14 3v5h5" /><path d="M9 13h6M9 17h6" />
    </svg>
  );
}

function IconImprimante() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6 9V3h12v6" /><rect x="4" y="9" width="16" height="9" rx="2" /><path d="M7 14h10v7H7z" />
    </svg>
  );
}

const now = new Date();
const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
const periodOptions = Array.from({ length: 24 }, (_, index) => {
  const date = new Date(now.getFullYear(), now.getMonth() - index, 1);
  return {
    value: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`,
    label: new Intl.DateTimeFormat(getLocale(document.documentElement.lang), { month: 'long', year: 'numeric' }).format(date),
  };
});
const datasetOptions = [
  ['operations', 'Opérations'],
  ['envelopes', 'Enveloppes et soldes'],
  ['loans', 'Emprunts'],
  ['verifications', 'Vérifications du coffre'],
];

function periodQuery(month) {
  const [year, value] = month.split('-').map(Number);
  return { start: `${month}-01`, end: `${month}-${String(new Date(year, value, 0).getDate()).padStart(2, '0')}` };
}

function download(file) {
  const link = document.createElement('a');
  link.href = apiHref(file.url);
  link.download = file.file_name;
  link.click();
}

export default function Rapport() {
  const [periode, setPeriode] = useState(currentMonth);
  const [enveloppeId, setEnveloppeId] = useState('');
  const [enveloppes, setEnveloppes] = useState([]);
  const [settings, setSettings] = useState({});
  const [dashboard, setDashboard] = useState(null);
  const [inclureHistorique, setInclureHistorique] = useState(true);
  const [choix, setChoix] = useState({ operations: true, envelopes: true, loans: false, verifications: false });
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [lastPdf, setLastPdf] = useState(null);

  const range = useMemo(() => periodQuery(periode), [periode]);
  const query = useMemo(() => new URLSearchParams(range).toString(), [range]);

  useEffect(() => {
    let active = true;
    Promise.all([
      api('/api/settings'),
      api('/api/envelopes'),
      api(`/api/dashboard?${query}`),
    ]).then(([settingsData, envelopeData, dashboardData]) => {
      if (!active) return;
      setSettings(settingsData);
      setEnveloppes(envelopeData);
      setEnveloppeId((current) => envelopeData.some((env) => String(env.id) === current)
        ? current : String(envelopeData[0]?.id ?? ''));
      setDashboard(dashboardData);
      setError('');
    }).catch((loadError) => {
      if (active) setError(loadError.message);
    });
    return () => { active = false; };
  }, [query]);

  const toggle = (key) => setChoix((current) => ({ ...current, [key]: !current[key] }));

  const generatePdf = async (kind) => {
    setBusy(kind);
    try {
      const path = kind === 'global'
        ? `/api/reports/global?${query}`
        : kind === 'envelope'
          ? `/api/reports/envelope/${enveloppeId}?${query}`
          : `/api/reports/loans?history=${inclureHistorique}`;
      const file = await api(path);
      download(file);
      if (kind === 'global') setLastPdf(file);
      setError('');
    } catch (actionError) {
      setError(actionError.message);
    } finally {
      setBusy('');
    }
  };

  const exportData = async (format) => {
    const datasets = Object.entries(choix).filter(([, checked]) => checked).map(([name]) => name);
    if (!datasets.length) {
      setError('Sélectionnez au moins un jeu de données à exporter.');
      return;
    }
    setBusy(format);
    try {
      const params = new URLSearchParams({ datasets: datasets.join(','), ...range });
      const result = await api(`/api/reports/export.${format}?${params}`);
      (format === 'csv' ? result.files : [result]).forEach(download);
      setError('');
    } catch (actionError) {
      setError(actionError.message);
    } finally {
      setBusy('');
    }
  };

  const printPdf = async () => {
    if (!lastPdf) return;
    setBusy('print');
    try {
      await api('/api/reports/print', {
        method: 'POST',
        body: JSON.stringify({ file: lastPdf.file_name }),
      });
      setError('');
    } catch (actionError) {
      setError(actionError.message);
    } finally {
      setBusy('');
    }
  };

  const periodLabel = periodOptions.find((option) => option.value === periode)?.label ?? periode;

  return (
    <>
      <header className="page-head">
        <div>
          <h1>Rapports et exports</h1>
          <p>Les informations de votre structure figurent automatiquement sur les relevés générés par le backend.</p>
        </div>
      </header>
      {error && <div className="app-error" role="alert">{error}</div>}

      <div className="rap-layout">
        <div className="rap-cards">
          <section className="g rap-card">
            <h2>Relevé global</h2>
            <p>Solde global, entrées, sorties et soldes des enveloppes sur la période choisie.</p>
            <label className="rap-field"><span className="lbl">Période</span>
              <select className="rap-in" value={periode} onChange={(event) => setPeriode(event.target.value)}>
                {periodOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
            </label>
            <button className="btn primary rap-full rap-push" type="button" onClick={() => generatePdf('global')} disabled={!!busy}>
              <IconFichier />{busy === 'global' ? 'Génération…' : 'Générer le PDF'}
            </button>
          </section>

          <section className="g rap-card">
            <h2>Relevé par enveloppe</h2>
            <p>Solde initial, entrées, sorties, solde actuel et historique des opérations.</p>
            <label className="rap-field"><span className="lbl">Enveloppe</span>
              <select className="rap-in" value={enveloppeId} onChange={(event) => setEnveloppeId(event.target.value)}>
                {enveloppes.map((envelope) => <option key={envelope.id} value={envelope.id}>{envelope.name}</option>)}
              </select>
            </label>
            <button className="btn primary rap-full rap-push" type="button" onClick={() => generatePdf('envelope')} disabled={!!busy || !enveloppeId}>
              <IconFichier />{busy === 'envelope' ? 'Génération…' : 'Générer le PDF'}
            </button>
          </section>

          <section className="g rap-card">
            <h2>État des emprunts</h2>
            <p>Emprunts actifs, montants initiaux, remboursements et montants restants.</p>
            <label className="rap-field"><span className="lbl">Inclure</span>
              <select className="rap-in" value={inclureHistorique ? 'all' : 'active'} onChange={(event) => setInclureHistorique(event.target.value === 'all')}>
                <option value="all">Emprunts actifs et historique</option>
                <option value="active">Emprunts actifs seulement</option>
              </select>
            </label>
            <button className="btn primary rap-full rap-push" type="button" onClick={() => generatePdf('loans')} disabled={!!busy}>
              <IconFichier />{busy === 'loans' ? 'Génération…' : 'Générer le PDF'}
            </button>
          </section>

          <section className="g rap-card">
            <h2>Export Excel / CSV</h2>
            <p>Choisissez les données à exporter pour {periodLabel}.</p>
            <div className="rap-checks">
              {datasetOptions.map(([key, label]) => (
                <label key={key}><input type="checkbox" checked={choix[key]} onChange={() => toggle(key)} />{label}</label>
              ))}
            </div>
            <div className="rap-row rap-push">
              <button className="btn primary" type="button" onClick={() => exportData('xlsx')} disabled={!!busy}>{busy === 'xlsx' ? 'Export…' : 'Excel (.xlsx)'}</button>
              <button className="btn" type="button" onClick={() => exportData('csv')} disabled={!!busy}>{busy === 'csv' ? 'Export…' : 'CSV'}</button>
            </div>
          </section>
        </div>

        <aside className="g rap-preview">
          <span className="lbl">Aperçu du relevé global · {periodLabel}</span>
          <div className="rap-paper">
            <div className="rap-paper-head">
              <div className="rap-paper-logo">{settings.logo_path ? 'Logo' : (settings.structure_name || 'Caisse').slice(0, 5)}</div>
              <div>
                <strong>{settings.structure_name || 'Votre structure'}</strong>
                <div className="rap-paper-addr">{[settings.address, settings.manager_name && `Resp. : ${settings.manager_name}`].filter(Boolean).join(' · ')}</div>
              </div>
            </div>
            <div className="rap-paper-title">Relevé global · {periodLabel}</div>
            <div className="rap-line rap-total"><span>Solde global</span><span className="amount">{euro(dashboard?.totalBalanceCents ?? 0)}</span></div>
            <div className="rap-line"><span>Total des entrées</span><span className="amount pos">{euro(dashboard?.totalInCents ?? 0)}</span></div>
            <div className="rap-line"><span>Total des sorties</span><span className="amount neg">{euro(dashboard?.totalOutCents ?? 0)}</span></div>
            <div className="rap-sep" />
            {(dashboard?.envelopes ?? []).map((envelope) => (
              <div className="rap-line" key={envelope.id}>
                <span>{envelope.name}</span><span className="amount">{euro(envelope.balanceCents)}</span>
              </div>
            ))}
            {!dashboard && <p role="status">Chargement de l’aperçu…</p>}
          </div>
          <div className="rap-row">
            <button className="btn" type="button" onClick={printPdf} disabled={!lastPdf || !!busy}>
              <IconImprimante />{busy === 'print' ? 'Impression…' : 'Imprimer le dernier PDF'}
            </button>
            <button className="btn primary" type="button" onClick={() => generatePdf('global')} disabled={!!busy}>
              {busy === 'global' ? 'Génération…' : 'Télécharger le relevé'}
            </button>
          </div>
        </aside>
      </div>
    </>
  );
}
