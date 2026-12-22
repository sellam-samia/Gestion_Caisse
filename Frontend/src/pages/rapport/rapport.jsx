import { useState } from "react";
import "./rapport.css";

function IconFichier() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
         strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
      <path d="M14 3v5h5" />
      <path d="M9 13h6M9 17h6" />
    </svg>
  );
}

function IconImprimante() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
         strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 9V3h12v6" />
      <rect x="4" y="9" width="16" height="9" rx="2" />
      <path d="M7 14h10v7H7z" />
    </svg>
  );
}

const PERIODES = ["Décembre 2026", "Novembre 2026", "Octobre 2026", "Année 2026"];
const ENVELOPPES = ["Salaires imam", "Charges", "Travaux", "Activités jeunesse", "Aide sociale", "Entretien"];
const EMPRUNTS_OPTIONS = ["Emprunts actifs et historique", "Emprunts actifs seulement", "Historique seulement"];

const APERCU_LIGNES = [
  { nom: "Salaires imam", montant: "1 840,00 €" },
  { nom: "Charges", montant: "412,00 €" },
  { nom: "Travaux", montant: "– 150,00 €" },
  { nom: "Activités jeunesse", montant: "85,00 €" },
  { nom: "Aide sociale", montant: "960,00 €" },
  { nom: "Entretien", montant: "215,00 €" },
];

export default function Rapport() {
  const [periode, setPeriode] = useState(PERIODES[0]);
  const [enveloppe, setEnveloppe] = useState("Travaux");
  const [inclure, setInclure] = useState(EMPRUNTS_OPTIONS[0]);
  const [choix, setChoix] = useState({
    operations: true,
    enveloppes: true,
    emprunts: false,
    verifications: false,
  });

  const toggle = (cle) => setChoix((c) => ({ ...c, [cle]: !c[cle] }));

  return (
    <>
      <header className="page-head">
        <div>
          <h1>Rapports et exports</h1>
          <p>Les informations de votre structure (nom, adresse, logo) figurent automatiquement sur chaque PDF.</p>
        </div>
      </header>

      <div className="rap-layout">
        <div className="rap-cards">
          <section className="g rap-card">
            <h2>Relevé global</h2>
            <p>Solde global, totaux des entrées et des sorties sur la période choisie.</p>
            <label className="rap-field">
              <span className="lbl">Période</span>
              <select className="rap-in" value={periode} onChange={(e) => setPeriode(e.target.value)}>
                {PERIODES.map((p) => <option key={p}>{p}</option>)}
              </select>
            </label>
            <button className="btn primary rap-full rap-push" type="button"><IconFichier />Générer le PDF</button>
          </section>

          <section className="g rap-card">
            <h2>Relevé par enveloppe</h2>
            <p>Solde initial, entrées, sorties, solde actuel et historique des opérations.</p>
            <label className="rap-field">
              <span className="lbl">Enveloppe</span>
              <select className="rap-in" value={enveloppe} onChange={(e) => setEnveloppe(e.target.value)}>
                {ENVELOPPES.map((x) => <option key={x}>{x}</option>)}
              </select>
            </label>
            <button className="btn primary rap-full rap-push" type="button"><IconFichier />Générer le PDF</button>
          </section>

          <section className="g rap-card">
            <h2>État des emprunts</h2>
            <p>Emprunts actifs, montants initiaux, remboursements et montants restants.</p>
            <label className="rap-field">
              <span className="lbl">Inclure</span>
              <select className="rap-in" value={inclure} onChange={(e) => setInclure(e.target.value)}>
                {EMPRUNTS_OPTIONS.map((o) => <option key={o}>{o}</option>)}
              </select>
            </label>
            <button className="btn primary rap-full rap-push" type="button"><IconFichier />Générer le PDF</button>
          </section>

          <section className="g rap-card">
            <h2>Export Excel / CSV</h2>
            <p>Choisissez les données à exporter.</p>
            <div className="rap-checks">
              <label><input type="checkbox" checked={choix.operations} onChange={() => toggle("operations")} />Opérations</label>
              <label><input type="checkbox" checked={choix.enveloppes} onChange={() => toggle("enveloppes")} />Enveloppes et soldes</label>
              <label><input type="checkbox" checked={choix.emprunts} onChange={() => toggle("emprunts")} />Emprunts</label>
              <label><input type="checkbox" checked={choix.verifications} onChange={() => toggle("verifications")} />Vérifications du coffre</label>
            </div>
            <div className="rap-row rap-push">
              <button className="btn primary" type="button">Excel (.xlsx)</button>
              <button className="btn" type="button">CSV</button>
            </div>
          </section>
        </div>

        <aside className="g rap-preview">
          <span className="lbl">Aperçu du relevé global</span>
          <div className="rap-paper">
            <div className="rap-paper-head">
              <div className="rap-paper-logo">Logo</div>
              <div>
                <strong>Mosquée Al-Nour</strong>
                <div className="rap-paper-addr">12 rue de la Paix · Resp. : M. Benali</div>
              </div>
            </div>
            <div className="rap-paper-title">Relevé global · {periode}</div>
            <div className="rap-line rap-total"><span>Solde global</span><span className="amount">3 482,00 €</span></div>
            <div className="rap-line"><span>Total des entrées</span><span className="amount pos">4 250,00 €</span></div>
            <div className="rap-line"><span>Total des sorties</span><span className="amount neg">2 780,00 €</span></div>
            <div className="rap-sep" />
            {APERCU_LIGNES.map((l) => (
              <div className="rap-line" key={l.nom}>
                <span>{l.nom}</span>
                <span className="amount">{l.montant}</span>
              </div>
            ))}
          </div>
          <div className="rap-row">
            <button className="btn" type="button" onClick={() => window.print()}><IconImprimante />Imprimer</button>
            <button className="btn primary" type="button">Enregistrer</button>
          </div>
        </aside>
      </div>
    </>
  );
}