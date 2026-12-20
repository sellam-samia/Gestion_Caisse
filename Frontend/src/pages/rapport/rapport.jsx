import { useState } from "react";
import "./rapport.css";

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
  const [exportChoix, setExportChoix] = useState({
    operations: true,
    enveloppes: true,
    emprunts: false,
    verifications: false,
  });

  const toggle = (cle) =>
    setExportChoix({ ...exportChoix, [cle]: !exportChoix[cle] });

  return (
    <div className="rap">
      <h1>Rapports et exports</h1>
      <p className="rap-sub">
        Les informations de votre structure (nom, adresse, logo) figurent automatiquement sur chaque PDF.
      </p>

      <div className="rap-layout">
        <div className="rap-cards">
          {/* Relevé global */}
          <section className="rap-card">
            <h2>Relevé global</h2>
            <p>Solde global, totaux des entrées et des sorties sur la période choisie.</p>
            <label className="rap-label">PÉRIODE</label>
            <select value={periode} onChange={(e) => setPeriode(e.target.value)}>
              {PERIODES.map((p) => <option key={p}>{p}</option>)}
            </select>
            <button className="rap-btn-brown">📄 Générer le PDF</button>
          </section>

          {/* Relevé par enveloppe */}
          <section className="rap-card">
            <h2>Relevé par enveloppe</h2>
            <p>Solde initial, entrées, sorties, solde actuel et historique des opérations.</p>
            <label className="rap-label">ENVELOPPE</label>
            <select value={enveloppe} onChange={(e) => setEnveloppe(e.target.value)}>
              {ENVELOPPES.map((e) => <option key={e}>{e}</option>)}
            </select>
            <button className="rap-btn-brown">📄 Générer le PDF</button>
          </section>

          {/* État des emprunts */}
          <section className="rap-card">
            <h2>État des emprunts</h2>
            <p>Emprunts actifs, montants initiaux, remboursements et montants restants.</p>
            <label className="rap-label">INCLURE</label>
            <select value={inclure} onChange={(e) => setInclure(e.target.value)}>
              {EMPRUNTS_OPTIONS.map((o) => <option key={o}>{o}</option>)}
            </select>
            <button className="rap-btn-brown rap-push">📄 Générer le PDF</button>
          </section>

          {/* Export Excel / CSV */}
          <section className="rap-card">
            <h2>Export Excel / CSV</h2>
            <p>Choisissez les données à exporter.</p>
            <div className="rap-checks">
              <label><input type="checkbox" checked={exportChoix.operations} onChange={() => toggle("operations")} /> Opérations</label>
              <label><input type="checkbox" checked={exportChoix.enveloppes} onChange={() => toggle("enveloppes")} /> Enveloppes et soldes</label>
              <label><input type="checkbox" checked={exportChoix.emprunts} onChange={() => toggle("emprunts")} /> Emprunts</label>
              <label><input type="checkbox" checked={exportChoix.verifications} onChange={() => toggle("verifications")} /> Vérifications du coffre</label>
            </div>
            <div className="rap-row rap-push">
              <button className="rap-btn-brown">Excel (.xlsx)</button>
              <button className="rap-btn-light">CSV</button>
            </div>
          </section>
        </div>

        {/* Aperçu */}
        <aside className="rap-preview-card">
          <div className="rap-label">APERÇU DU RELEVÉ GLOBAL</div>
          <div className="rap-paper">
            <div className="rap-paper-head">
              <div className="rap-paper-logo">Logo</div>
              <div>
                <strong>Mosquée Al-Nour</strong>
                <div className="rap-paper-addr">12 rue de la Paix · Resp. : M. Benali</div>
              </div>
            </div>

            <div className="rap-paper-title">Relevé global · {periode}</div>
            <div className="rap-paper-line bold"><span>Solde global</span><span>3 482,00 €</span></div>
            <div className="rap-paper-line bold"><span>Total des entrées</span><span className="vert">4 250,00 €</span></div>
            <div className="rap-paper-line bold"><span>Total des sorties</span><span className="rouge">2 780,00 €</span></div>

            <div className="rap-sep" />

            {APERCU_LIGNES.map((l) => (
              <div className="rap-paper-line" key={l.nom}>
                <span>{l.nom}</span>
                <span>{l.montant}</span>
              </div>
            ))}
          </div>

          <div className="rap-row">
            <button className="rap-btn-light" onClick={() => window.print()}>🖨 Imprimer</button>
            <button className="rap-btn-brown">Enregistrer</button>
          </div>
        </aside>
      </div>
    </div>
  );
}