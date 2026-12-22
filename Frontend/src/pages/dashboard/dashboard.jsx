import Icon from '../../components/Icon.jsx';
import EnvelopeCard from '../../components/EnvelopeCard.jsx';
import { totals, envelopes as defaultEnvelopes } from '../../data.js';

export default function Dashboard({
  envelopes = defaultEnvelopes,
  archivedCount = 0,
  onEntry,
  onExit,
  onSwap,
  onNewEnvelope,
  onOpenEnvelope,
  onArchived,
}) {
  return (
    <>
      <header className="page-head">
        <div>
          <h1>Tableau de bord</h1>
          <p>Situation de la caisse au 15 décembre 2026</p>
        </div>
        <div className="g period">
          <button className="btn icon" aria-label="Période précédente"><Icon name="cl" /></button>
          <div className="period-label"><span className="lbl">MENSUEL</span><strong>Décembre 2026</strong></div>
          <button className="btn icon" aria-label="Période suivante"><Icon name="cr" /></button>
        </div>
      </header>

      <section className="kpis">
        <div className="hero">
          <div className="lbl">SOLDE TOTAL DU COFFRE (THÉORIQUE)</div>
          <div className="amount hero-amount">{totals.balance}</div>
          <div className="hero-note">{totals.note}</div>
        </div>
        <div className="g kpi">
          <div className="lbl">ENTRÉES · DÉC. 2026</div>
          <div className="amount kpi-amount pos">{totals.in.amount}</div>
          <div className="kpi-note">{totals.in.count}</div>
        </div>
        <div className="g kpi">
          <div className="lbl">SORTIES · DÉC. 2026</div>
          <div className="amount kpi-amount neg">{totals.out.amount}</div>
          <div className="kpi-note">{totals.out.count}</div>
        </div>
      </section>

      <div className="actions">
        <button className="btn primary" onClick={onEntry}><Icon name="plus" size={18} stroke={2.4} />Entrée</button>
        <button className="btn danger" onClick={onExit}><Icon name="minus" size={18} stroke={2.4} />Sortie</button>
        <button className="btn" onClick={onSwap}><Icon name="swap" size={18} />Permutation / Emprunt</button>
        <span style={{ flex: 1 }} />
        <button className="btn" onClick={onNewEnvelope}><Icon name="pbox" size={18} />Nouvelle enveloppe</button>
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
