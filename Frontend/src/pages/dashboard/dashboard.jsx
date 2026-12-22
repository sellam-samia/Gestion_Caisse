import Icon from '../../components/Icon.jsx';
import EnvelopeCard from '../../components/EnvelopeCard.jsx';

export default function Dashboard({
  envelopes = [],
  archivedCount = 0,
  totalBalance = '0,00 €',
  periodTotals,
  period,
  periodLabel,
  structureInfo = {},
  onPeriodChange,
  onEntry,
  onExit,
  onSwap,
  onNewEnvelope,
  onOpenEnvelope,
  onArchived,
}) {
  const dateLabel = period
    ? new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(`${period.end}T12:00:00`))
    : '';
  return (
    <>
      <header className="page-head">
        <div>
          <h1>Tableau de bord</h1>
          <p>
            {structureInfo.name || structureInfo.address || structureInfo.manager
              ? [structureInfo.name, structureInfo.address, structureInfo.manager && `Responsable : ${structureInfo.manager}`, `Situation au ${dateLabel}`].filter(Boolean).join(' · ')
              : `Situation de la caisse au ${dateLabel}`}
          </p>
        </div>
        <div className="g period">
          <button className="btn icon" type="button" aria-label="Période précédente" onClick={() => onPeriodChange?.(-1)}><Icon name="cl" /></button>
          <div className="period-label"><span className="lbl">MENSUEL</span><strong>{periodLabel}</strong></div>
          <button className="btn icon" type="button" aria-label="Période suivante" onClick={() => onPeriodChange?.(1)}><Icon name="cr" /></button>
        </div>
      </header>

      <section className="kpis">
        <div className="hero">
          <div className="lbl">SOLDE TOTAL DU COFFRE (THÉORIQUE)</div>
          <div className="amount hero-amount">{totalBalance}</div>
          <div className="hero-note">{envelopes.length} enveloppe{envelopes.length > 1 ? 's' : ''} active{envelopes.length > 1 ? 's' : ''}, dont {archivedCount} archivée{archivedCount > 1 ? 's' : ''}</div>
        </div>
        <div className="g kpi">
          <div className="lbl">ENTRÉES · {periodLabel?.toLocaleUpperCase('fr-FR')}</div>
          <div className="amount kpi-amount pos">+ {periodTotals?.income ?? '0,00 €'}</div>
          <div className="kpi-note">{periodTotals?.incomeCount ?? 0} opérations</div>
        </div>
        <div className="g kpi">
          <div className="lbl">SORTIES · {periodLabel?.toLocaleUpperCase('fr-FR')}</div>
          <div className="amount kpi-amount neg">– {periodTotals?.expense ?? '0,00 €'}</div>
          <div className="kpi-note">{periodTotals?.expenseCount ?? 0} opérations</div>
        </div>
      </section>

      <div className="actions">
        <button className="btn primary" type="button" onClick={onEntry}><Icon name="plus" size={18} stroke={2.4} />Entrée</button>
        <button className="btn danger" type="button" onClick={onExit}><Icon name="minus" size={18} stroke={2.4} />Sortie</button>
        <button className="btn" type="button" onClick={onSwap}><Icon name="swap" size={18} />Permutation / Emprunt</button>
        <span style={{ flex: 1 }} />
        <button className="btn" type="button" onClick={onNewEnvelope}><Icon name="pbox" size={18} />Nouvelle enveloppe</button>
      </div>

      <div className="section-head">
        <h2>Enveloppes ({envelopes.length})</h2>
        <button type="button" className="link" onClick={onArchived}>Enveloppes archivées ({archivedCount})</button>
      </div>
      <section className="cards">
        {envelopes.map((e) => <EnvelopeCard key={e.id} env={e} onOpen={onOpenEnvelope} />)}
      </section>
    </>
  );
}
