import Icon from './Icon.jsx';
import './Archived.css';

const day = (isoDate) => isoDate ? isoDate.split('-').reverse().join('/') : '—';

export default function Archived({ archived, totalBalance, onBack, onReactivate, onOpenHistory }) {
  return (
    <>
      <button type="button" className="ed-back" onClick={onBack}>
        <Icon name="cl" size={18} stroke={2.4} />Tableau de bord
      </button>

      <header className="page-head">
        <div>
          <h1>Enveloppes archivées</h1>
          <p>Elles n’apparaissent plus sur le tableau de bord, mais leur historique est conservé.</p>
        </div>
      </header>

      <div className="ar-note" role="note">
        <Icon name="help" size={20} />
        <span>
          Le solde d’une enveloppe archivée reste compté dans le solde total du coffre{' '}
          (<b className="amount">{totalBalance}</b>).
        </span>
      </div>

      <section className="g table-card" aria-label="Enveloppes archivées">
        <div className="table-scroll">
          <table className="tb">
            <thead>
              <tr><th>Enveloppe</th><th>Solde actuel</th><th>Archivée le</th><th>Opérations</th><th><span className="visually-hidden">Actions</span></th></tr>
            </thead>
            <tbody>
              {archived.map((envelope) => (
                <tr key={envelope.id}>
                  <td>
                    <div className="ar-name">
                      <span className="ar-dot" style={{ background: `${envelope.color}24`, color: envelope.color }}>
                        <Icon name={envelope.icon} size={18} />
                      </span>
                      {envelope.name}
                    </div>
                  </td>
                  <td className="n" style={{ fontWeight: 800, color: envelope.negative ? 'var(--neg)' : undefined }}>
                    {envelope.balance}
                  </td>
                  <td>{day(envelope.archivedOn)}</td>
                  <td>{envelope.ops}</td>
                  <td>
                    <div className="ar-actions">
                      <button type="button" className="btn" onClick={() => onOpenHistory?.(envelope)}>Voir l’historique</button>
                      <button type="button" className="btn primary" onClick={() => onReactivate?.(envelope)}>
                        <Icon name="swap" size={18} />Réactiver
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {archived.length === 0 && <tr><td colSpan={5} className="empty">Aucune enveloppe archivée.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      <p className="ar-hint">Après « Réactiver », l’enveloppe revient sur le tableau de bord avec son historique intact.</p>
    </>
  );
}
