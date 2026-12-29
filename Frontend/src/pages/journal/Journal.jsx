import { useCallback, useEffect, useMemo, useState } from 'react';
import Icon from '../../components/Icon.jsx';
import { api, apiHref, euro } from '../../utils/api.js';
import { journalTypes } from '../../data.js';
import './Journal.css';
import { getLocale } from '../../i18n.js';

const today = new Date();
const currentMonth = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
const INITIAL_FILTERS = { q: '', period: currentMonth, envelope: '', type: '' };
const LOCKED_TYPES = ['TRANSFER', 'LOAN', 'REPAYMENT'];
const TYPE_KEYS = { IN: 'entree', OUT: 'sortie', TRANSFER: 'permutation', LOAN: 'permutation', REPAYMENT: 'remboursement' };
const PAGE_SIZE = 25;

function mapOperation(row) {
  const type = TYPE_KEYS[row.type] ?? 'permutation';
  return {
    id: row.id,
    date: row.op_date,
    type,
    rawType: row.type,
    envelope: ['IN', 'OUT'].includes(row.type)
      ? row.envelope_name
      : `${row.from_envelope_name} → ${row.to_envelope_name}`,
    envelopeId: row.envelope_id,
    reason: row.reason ?? '',
    ref: row.reference ?? '—',
    amount: row.amount_cents,
  };
}

const fmtDate = (date) => date ? date.slice(0, 10).split('-').reverse().join('/') : '—';
const parseAmount = (text) => {
  const amount = Number(String(text).replace(/[€\s]/g, '').replace(',', '.'));
  return Number.isFinite(amount) ? Math.round(amount * 100) : NaN;
};

export default function Journal({ onOperation, language = 'fr' }) {
  const monthOptions = useMemo(() => Array.from({ length: 24 }, (_, index) => {
    const date = new Date(today.getFullYear(), today.getMonth() - index, 1);
    const value = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    return { value, label: new Intl.DateTimeFormat(getLocale(language), { month: 'long', year: 'numeric' }).format(date) };
  }), [language]);
  const [rows, setRows] = useState([]);
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [envelopes, setEnvelopes] = useState([]);
  const [totals, setTotals] = useState({ total_in_cents: 0, total_out_cents: 0, count: 0 });
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [pendingRemoval, setPendingRemoval] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const setFilter = (key) => (event) => {
    setPage(1);
    setFilters((current) => ({ ...current, [key]: event.target.value }));
  };

  const query = useMemo(() => {
    const params = new URLSearchParams({ page: String(page), pageSize: String(PAGE_SIZE) });
    if (filters.period) {
      const [year, month] = filters.period.split('-').map(Number);
      const endDay = new Date(year, month, 0).getDate();
      params.set('start', `${filters.period}-01`);
      params.set('end', `${filters.period}-${String(endDay).padStart(2, '0')}`);
    }
    if (filters.envelope) params.set('envelope_id', filters.envelope);
    if (filters.type) params.set('type', filters.type);
    if (filters.q.trim()) params.set('q', filters.q.trim());
    return params.toString();
  }, [filters, page]);

  const fetchData = useCallback(async () => {
    const [result, summary, filterOptions] = await Promise.all([
      api(`/api/journal?${query}`),
      api(`/api/journal/totals?${query}`),
      api('/api/journal/filters'),
    ]);
    return { result, summary, filterOptions };
  }, [query]);

  const applyData = useCallback(({ result, summary, filterOptions }) => {
    setRows(result.items.map(mapOperation));
    setTotalPages(result.totalPages);
    setTotals(summary);
    setEnvelopes(filterOptions.envelopes);
  }, []);

  const reload = async () => {
    setLoading(true);
    try {
      applyData(await fetchData());
      setError('');
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetchData().then((data) => {
      if (active) {
        applyData(data);
        setError('');
      }
    }).catch((loadError) => {
      if (active) setError(loadError.message);
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [fetchData, applyData]);

  useEffect(() => {
    if (!pendingRemoval || deleting) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setPendingRemoval(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [pendingRemoval, deleting]);

  const remove = (row) => setPendingRemoval(row);

  const confirmRemoval = async () => {
    if (!pendingRemoval || deleting) return;
    const row = pendingRemoval;
    setDeleting(true);
    try {
      await api(`/api/operations/${row.id}`, { method: 'DELETE' });
      setPendingRemoval(null);
      await reload();
    } catch (actionError) {
      setPendingRemoval(null);
      setError(actionError.message);
    } finally {
      setDeleting(false);
    }
  };

  const saveEdit = async (event) => {
    event.preventDefault();
    const amountCents = parseAmount(editing.amount);
    if (!(amountCents > 0) || !editing.date) {
      setError('Saisissez un montant positif et une date valide.');
      return;
    }
    setSaving(true);
    try {
      await api(`/api/operations/${editing.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          amountCents,
          opDate: editing.date,
          envelopeId: Number(editing.envelopeId),
          reason: editing.reason.trim(),
          reference: editing.reference.trim(),
        }),
      });
      setEditing(null);
      await reload();
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSaving(false);
    }
  };

  const exportCsv = async () => {
    setExporting(true);
    try {
      const params = new URLSearchParams({ datasets: 'operations' });
      if (filters.period) {
        const [year, month] = filters.period.split('-').map(Number);
        params.set('start', `${filters.period}-01`);
        params.set('end', `${filters.period}-${String(new Date(year, month, 0).getDate()).padStart(2, '0')}`);
      }
      const result = await api(`/api/reports/export.csv?${params}`);
      result.files.forEach((file) => {
        const link = document.createElement('a');
        link.href = apiHref(file.url);
        link.download = file.file_name;
        link.click();
      });
      setError('');
    } catch (exportError) {
      setError(exportError.message);
    } finally {
      setExporting(false);
    }
  };

  return (
    <>
      <header className="page-head journal-head">
        <div>
          <h1>Journal général</h1>
          <p>Toutes les opérations, de la plus récente à la plus ancienne.</p>
        </div>
        <div className="head-actions">
          <button className="btn" type="button" onClick={exportCsv} disabled={exporting}>
            {exporting ? 'Export…' : 'Exporter CSV'}
          </button>
          <button className="btn primary" type="button" onClick={() => onOperation?.('entree')}>
            <Icon name="plus" size={18} stroke={2.4} />Nouvelle opération
          </button>
        </div>
      </header>

      {error && <div className="app-error" role="alert">{error}</div>}

      <section className="g filters" aria-label="Filtres du journal">
        <label className="field grow2">
          <span className="lbl">Recherche</span>
          <span className="search">
            <Icon name="search" size={18} />
            <input className="in" placeholder="Motif, référence, enveloppe..." value={filters.q} onChange={setFilter('q')} />
          </span>
        </label>
        <label className="field">
          <span className="lbl">Période</span>
          <select className="in" value={filters.period} onChange={setFilter('period')}>
            <option value="">Toutes les périodes</option>
            {monthOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
        </label>
        <label className="field">
          <span className="lbl">Enveloppe</span>
          <select className="in" value={filters.envelope} onChange={setFilter('envelope')}>
            <option value="">Toutes</option>
            {envelopes.map((envelope) => <option key={envelope.id} value={envelope.id}>{envelope.name}</option>)}
          </select>
        </label>
        <label className="field">
          <span className="lbl">Type</span>
          <select className="in" value={filters.type} onChange={setFilter('type')}>
            <option value="">Tous</option>
            {Object.entries({ IN: 'Entrée', OUT: 'Sortie', TRANSFER: 'Transfert définitif', LOAN: 'Emprunt', REPAYMENT: 'Remboursement' })
              .map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <button className="btn reset" type="button" onClick={() => { setFilters({ ...INITIAL_FILTERS, period: '' }); setPage(1); }}>Réinitialiser</button>
      </section>

      <section className="g table-card" aria-label="Opérations">
        <div className="table-scroll">
          <table className="tb">
            <thead>
              <tr><th>Date</th><th>Type</th><th>Enveloppe</th><th>Motif</th><th>Référence</th><th>Montant</th><th><span className="visually-hidden">Actions</span></th></tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const type = journalTypes[row.type];
                return (
                  <tr key={row.id}>
                    <td>{fmtDate(row.date)}</td>
                    <td><span className="badge" style={{ background: type.bg, color: type.fg }}>{row.rawType === 'TRANSFER' ? 'Transfert' : type.label}</span></td>
                    <td>{row.envelope}</td>
                    <td>{row.reason}</td>
                    <td>{row.ref}</td>
                    <td className="n" style={{ fontWeight: 800, color: type.color }}>{type.sign}{euro(row.amount)}</td>
                    <td>
                      <div className="row-actions">
                        {LOCKED_TYPES.includes(row.rawType) ? (
                          <span className="locked" title="Écriture liée : non modifiable"><Icon name="lock" size={18} /></span>
                        ) : (
                          <>
                            <button
                              className="btn icon sm"
                              type="button"
                              aria-label={`Modifier ${row.reason}`}
                              onClick={() => setEditing({
                                ...row,
                                date: row.date.slice(0, 10),
                                amount: (row.amount / 100).toFixed(2).replace('.', ','),
                                reference: row.ref === '—' ? '' : row.ref,
                                envelopeId: String(row.envelopeId),
                              })}
                            ><Icon name="edit" size={18} /></button>
                            <button className="btn icon sm danger" type="button" aria-label={`Supprimer ${row.reason}`} onClick={() => remove(row)}>
                              <Icon name="trash" size={18} />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {loading && <tr><td colSpan={7} className="empty">Chargement du journal…</td></tr>}
              {!loading && rows.length === 0 && <tr><td colSpan={7} className="empty">Aucune opération ne correspond aux filtres.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      <div className="table-foot">
        <span>{totals.count} opération{totals.count !== 1 ? 's' : ''} · Page {page} / {totalPages}</span>
        <div className="journal-pagination">
          <button className="btn" type="button" disabled={page <= 1 || loading} onClick={() => setPage((current) => current - 1)}>Précédent</button>
          <button className="btn" type="button" disabled={page >= totalPages || loading} onClick={() => setPage((current) => current + 1)}>Suivant</button>
        </div>
        <span>Entrées <b className="amount pos">+ {euro(totals.total_in_cents)}</b> · Sorties <b className="amount neg">– {euro(totals.total_out_cents)}</b></span>
      </div>

      {editing && (
        <div className="loan-modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && !saving && setEditing(null)}>
          <form className="g loan-create" role="dialog" aria-modal="true" aria-labelledby="journal-edit-title" onSubmit={saveEdit}>
            <header><h2 id="journal-edit-title">Modifier l’opération</h2><button className="om-close" type="button" onClick={() => setEditing(null)} disabled={saving}>×</button></header>
            <label className="field"><span className="lbl">Enveloppe</span>
              <select className="in" value={editing.envelopeId} onChange={(event) => setEditing((current) => ({ ...current, envelopeId: event.target.value }))}>
                {envelopes.filter((env) => !env.is_archived).map((env) => <option key={env.id} value={env.id}>{env.name}</option>)}
              </select>
            </label>
            <label className="field"><span className="lbl">Montant</span><input className="in" inputMode="decimal" value={editing.amount} onChange={(event) => setEditing((current) => ({ ...current, amount: event.target.value }))} /></label>
            <label className="field"><span className="lbl">Date</span><input className="in" type="date" value={editing.date} onChange={(event) => setEditing((current) => ({ ...current, date: event.target.value }))} /></label>
            <label className="field"><span className="lbl">Motif</span><input className="in" value={editing.reason} onChange={(event) => setEditing((current) => ({ ...current, reason: event.target.value }))} /></label>
            <label className="field"><span className="lbl">Référence</span><input className="in" value={editing.reference} onChange={(event) => setEditing((current) => ({ ...current, reference: event.target.value }))} /></label>
            <div className="loan-create-actions">
              <button className="btn" type="button" onClick={() => setEditing(null)} disabled={saving}>Annuler</button>
              <button className="btn primary" type="submit" disabled={saving}>{saving ? 'Enregistrement…' : 'Enregistrer'}</button>
            </div>
          </form>
        </div>
      )}

      {pendingRemoval && (
        <div className="om-overlay" onMouseDown={(event) => event.target === event.currentTarget && !deleting && setPendingRemoval(null)}>
          <section className="om-card" role="alertdialog" aria-modal="true" aria-labelledby="delete-confirm-title" aria-describedby="delete-confirm-message">
            <div className="om-head">
              <h2 id="delete-confirm-title">{language === 'ar' ? 'تأكيد الحذف' : 'Confirmer la suppression'}</h2>
            </div>
            <p id="delete-confirm-message">
              {language === 'ar'
                ? <>هل تريد حذف «{pendingRemoval.reason}» ({euro(pendingRemoval.amount)})؟</>
                : <>Supprimer «{pendingRemoval.reason}» ({euro(pendingRemoval.amount)}) ?</>}
            </p>
            <div className="om-actions">
              <button className="btn" type="button" onClick={() => setPendingRemoval(null)} disabled={deleting} autoFocus>
                {language === 'ar' ? 'إلغاء' : 'Annuler'}
              </button>
              <button className="btn danger" type="button" onClick={confirmRemoval} disabled={deleting}>
                {deleting
                  ? (language === 'ar' ? 'جارٍ الحذف…' : 'Suppression…')
                  : (language === 'ar' ? 'حذف' : 'Supprimer')}
              </button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
