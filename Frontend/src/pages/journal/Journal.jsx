import { useMemo, useState } from 'react';
import Icon from '../../components/Icon.jsx';
import { journalEntries, journalTypes, journalPeriods, fmtEuro, fmtDate } from '../../data.js';
import './Journal.css';

const INITIAL_FILTERS = { q: '', period: '2026-12', envelope: '', type: '' };
const LOCKED_TYPES = ['permutation', 'remboursement'];

export default function Journal() {
  const [rows, setRows] = useState(journalEntries);
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const setFilter = (key) => (event) => {
    setFilters((current) => ({ ...current, [key]: event.target.value }));
  };

  const envelopes = useMemo(
    () => [...new Set(rows.flatMap((row) => row.envelope.split(' → ')))].sort((a, b) => a.localeCompare(b, 'fr')),
    [rows]
  );

  const shown = useMemo(() => {
    const query = filters.q.trim().toLowerCase();
    return rows
      .filter((row) => row.date.startsWith(filters.period))
      .filter((row) => !filters.type || row.type === filters.type)
      .filter((row) => !filters.envelope || row.envelope.split(' → ').includes(filters.envelope))
      .filter((row) => !query || [row.reason, row.ref, row.envelope].some((value) => value.toLowerCase().includes(query)))
      .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
  }, [rows, filters]);

  const totalIn = shown.filter((row) => row.type === 'entree').reduce((sum, row) => sum + row.amount, 0);
  const totalOut = shown.filter((row) => row.type === 'sortie').reduce((sum, row) => sum + row.amount, 0);

  const remove = (row) => {
    if (window.confirm(`Supprimer « ${row.reason} » (${fmtEuro(row.amount)}) ?`)) {
      setRows((current) => current.filter((entry) => entry.id !== row.id));
    }
  };

  return (
    <>
      <header className="page-head">
        <div>
          <h1>Journal général</h1>
          <p>Toutes les opérations, de la plus récente à la plus ancienne.</p>
        </div>
        <div className="head-actions">
          <button className="btn" type="button" onClick={() => window.alert('L’export sera disponible prochainement.')}>Exporter</button>
          <button className="btn primary" type="button" onClick={() => window.alert('Le formulaire de nouvelle opération sera disponible prochainement.')}>
            <Icon name="plus" size={18} stroke={2.4} />Nouvelle opération
          </button>
        </div>
      </header>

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
            {journalPeriods.map((period) => <option key={period.value} value={period.value}>{period.label}</option>)}
          </select>
        </label>
        <label className="field">
          <span className="lbl">Enveloppe</span>
          <select className="in" value={filters.envelope} onChange={setFilter('envelope')}>
            <option value="">Toutes</option>
            {envelopes.map((envelope) => <option key={envelope}>{envelope}</option>)}
          </select>
        </label>
        <label className="field">
          <span className="lbl">Type</span>
          <select className="in" value={filters.type} onChange={setFilter('type')}>
            <option value="">Tous</option>
            {Object.entries(journalTypes).map(([key, type]) => <option key={key} value={key}>{type.label}</option>)}
          </select>
        </label>
        <button className="btn reset" type="button" onClick={() => setFilters(INITIAL_FILTERS)}>Réinitialiser</button>
      </section>

      <section className="g table-card" aria-label="Opérations">
        <div className="table-scroll">
          <table className="tb">
            <thead>
              <tr><th>Date</th><th>Type</th><th>Enveloppe</th><th>Motif</th><th>Référence</th><th>Montant</th><th><span className="visually-hidden">Actions</span></th></tr>
            </thead>
            <tbody>
              {shown.map((row) => {
                const type = journalTypes[row.type];
                return (
                  <tr key={row.id}>
                    <td>{fmtDate(row.date)}</td>
                    <td><span className="badge" style={{ background: type.bg, color: type.fg }}>{type.label}</span></td>
                    <td>{row.envelope}</td>
                    <td>{row.reason}</td>
                    <td>{row.ref}</td>
                    <td className="n" style={{ fontWeight: 800, color: type.color }}>{type.sign}{fmtEuro(row.amount)}</td>
                    <td>
                      <div className="row-actions">
                        {LOCKED_TYPES.includes(row.type) ? (
                          <span className="locked" title="Écriture liée : non modifiable"><Icon name="lock" size={18} /></span>
                        ) : (
                          <>
                            <button className="btn icon sm" type="button" aria-label={`Modifier ${row.reason}`} disabled title="Modification non disponible">
                              <Icon name="edit" size={18} />
                            </button>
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
              {shown.length === 0 && <tr><td colSpan={7} className="empty">Aucune opération ne correspond aux filtres.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      <div className="table-foot">
        <span>{shown.length} opération{shown.length > 1 ? 's' : ''} affichée{shown.length > 1 ? 's' : ''} (filtres combinables)</span>
        <span>
          Entrées <b className="amount pos">+ {fmtEuro(totalIn)}</b> · Sorties <b className="amount neg">– {fmtEuro(totalOut)}</b>
        </span>
      </div>
    </>
  );
}
