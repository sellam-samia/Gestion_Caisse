import { useState } from "react";
import "./parametres.css";

const INITIAL = {
  nom: "Mosquée Al-Nour",
  adresse: "12 rue de la Paix",
  responsable: "M. Benali",
  langue: "fr",
  symbole: "€",
  format: "1 234,56",
  centimes: true,
  motifs: ["Collecte du vendredi", "Facture électricité", "Achat matériel", "Zakat reçue", "Don"],
  periode: "mensuelle",
  du: "2026-12-01",
  au: "2026-12-31",
  alertes: true,
  negatifs: true,
  comportement: "avertissement",
  enveloppes: [
    { nom: "Salaires imam", couleur: "#7a4a28" },
    { nom: "Charges (eau, électricité)", couleur: "#2f5f8a" },
    { nom: "Travaux", couleur: "#b5532f" },
    { nom: "Activités jeunesse", couleur: "#7a4a7a" },
    { nom: "Aide sociale", couleur: "#b03a6b" },
    { nom: "Entretien", couleur: "#2a7a72" },
  ],
  pinActif: true,
  pin: "",
  pinConfirm: "",
};

const FORMATS = ["1 234,56", "1,234.56", "1234,56"];

function Chevron({ up }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
         strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={up ? "M6 15l6-6 6 6" : "M6 9l6 6 6-6"} />
    </svg>
  );
}

function Grip() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      {[6, 12, 18].map((y) => (
        <g key={y}>
          <circle cx="9" cy={y} r="1.6" />
          <circle cx="15" cy={y} r="1.6" />
        </g>
      ))}
    </svg>
  );
}

export default function Parametres({ onLock }) {
  const [s, setS] = useState(INITIAL);
  const [nouveauMotif, setNouveauMotif] = useState("");
  const [message, setMessage] = useState("");

  const set = (cle, valeur) => setS((cur) => ({ ...cur, [cle]: valeur }));
  const onText = (cle) => (e) => set(cle, e.target.value);
  const onCheck = (cle) => (e) => set(cle, e.target.checked);

  const ajouterMotif = () => {
    const m = nouveauMotif.trim();
    if (m && !s.motifs.includes(m)) set("motifs", [...s.motifs, m]);
    setNouveauMotif("");
  };

  const retirerMotif = (m) => set("motifs", s.motifs.filter((x) => x !== m));

  const deplacer = (index, delta) => {
    const cible = index + delta;
    if (cible < 0 || cible >= s.enveloppes.length) return;
    const copie = [...s.enveloppes];
    [copie[index], copie[cible]] = [copie[cible], copie[index]];
    set("enveloppes", copie);
  };

  const pinOk = !s.pinActif || (s.pin.length === 4 && s.pin === s.pinConfirm) || s.pin === "";

  const enregistrer = () => {
    if (!pinOk) {
      setMessage("Les deux codes PIN doivent être identiques (4 chiffres).");
      return;
    }
    console.log("Paramètres enregistrés :", s); // à brancher sur le stockage plus tard
    setMessage("Paramètres enregistrés.");
  };

  const annuler = () => {
    setS(INITIAL);
    setMessage("");
  };

  return (
    <>
      <header className="page-head">
        <div>
          <h1>Paramètres</h1>
          <p>Adaptez l’application à votre structure.</p>
        </div>
        <div className="par-head-actions">
          <button className="btn" type="button" onClick={annuler}>Annuler</button>
          <button className="btn primary" type="button" onClick={enregistrer}>Enregistrer les paramètres</button>
        </div>
      </header>

      {message && <div className={pinOk ? "par-msg" : "par-msg err"}>{message}</div>}

      <div className="par-layout">
        {/* ===== Colonne gauche ===== */}
        <div className="par-col">
          <section className="g par-card">
            <h2>Identité de la structure</h2>
            <p className="par-desc">Ces informations apparaissent sur les relevés et exports PDF.</p>
            <div className="par-identite">
              <div className="par-fields">
                <label className="par-field">
                  <span className="lbl">Nom</span>
                  <input className="par-in" value={s.nom} onChange={onText("nom")} />
                </label>
                <label className="par-field">
                  <span className="lbl">Adresse</span>
                  <input className="par-in" value={s.adresse} onChange={onText("adresse")} />
                </label>
                <label className="par-field">
                  <span className="lbl">Responsable</span>
                  <input className="par-in" value={s.responsable} onChange={onText("responsable")} />
                </label>
              </div>
              <div className="par-field">
                <span className="lbl">Logo</span>
                <button className="par-logo" type="button">Déposer le logo</button>
              </div>
            </div>
          </section>

          <section className="g par-card">
            <h2>Langue et direction</h2>
            <p className="par-desc">Basculable à chaud, avec gestion de l’affichage de droite à gauche (RTL).</p>
            <div className="par-seg">
              <button type="button" className={s.langue === "fr" ? "on" : ""} onClick={() => set("langue", "fr")}>Français</button>
              <button type="button" className={s.langue === "ar" ? "on" : ""} onClick={() => set("langue", "ar")}>العربية</button>
            </div>
          </section>

          <section className="g par-card">
            <h2>Devise et format</h2>
            <div className="par-two">
              <label className="par-field">
                <span className="lbl">Symbole</span>
                <input className="par-in" value={s.symbole} onChange={onText("symbole")} />
              </label>
              <label className="par-field">
                <span className="lbl">Format des nombres</span>
                <select className="par-in" value={s.format} onChange={onText("format")}>
                  {FORMATS.map((f) => <option key={f}>{f}</option>)}
                </select>
              </label>
            </div>
            <label className="par-check">
              <input type="checkbox" checked={s.centimes} onChange={onCheck("centimes")} />
              Afficher les centimes
            </label>
          </section>

          <section className="g par-card">
            <h2>Motifs types</h2>
            <p className="par-desc">Listes de motifs fréquents pour accélérer la saisie.</p>
            <div className="par-chips">
              {s.motifs.map((m) => (
                <span className="par-chip" key={m}>
                  {m}
                  <button type="button" aria-label={`Retirer ${m}`} onClick={() => retirerMotif(m)}>×</button>
                </span>
              ))}
            </div>
            <div className="par-add">
              <input
                className="par-in"
                placeholder="Nouveau motif…"
                value={nouveauMotif}
                onChange={(e) => setNouveauMotif(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && ajouterMotif()}
              />
              <button className="btn primary" type="button" onClick={ajouterMotif}>Ajouter</button>
            </div>
          </section>

          <section className="g par-card">
            <h2>Périodes budgétaires</h2>
            <div className="par-radios">
              {[
                ["mensuelle", "Mensuelle"],
                ["annuelle", "Annuelle"],
                ["libre", "Libre (dates au choix)"],
              ].map(([valeur, label]) => (
                <label className="par-radio" key={valeur}>
                  <input type="radio" name="periode" checked={s.periode === valeur} onChange={() => set("periode", valeur)} />
                  {label}
                </label>
              ))}
            </div>
            <div className="par-two">
              <label className="par-field">
                <span className="lbl">Du</span>
                <input className="par-in" type="date" value={s.du} onChange={onText("du")} disabled={s.periode !== "libre"} />
              </label>
              <label className="par-field">
                <span className="lbl">Au</span>
                <input className="par-in" type="date" value={s.au} onChange={onText("au")} disabled={s.periode !== "libre"} />
              </label>
            </div>
            <p className="par-note">Les opérations du journal et du tableau de bord suivent la période choisie.</p>
          </section>
        </div>

        {/* ===== Colonne droite ===== */}
        <div className="par-col">
          <section className="g par-card">
            <h2>Alertes de seuil bas</h2>
            <label className="par-check">
              <input type="checkbox" checked={s.alertes} onChange={onCheck("alertes")} />
              Activer les alertes de seuil bas
            </label>
            <p className="par-note">
              Le seuil se règle pour chaque enveloppe, depuis « Modifier l’enveloppe ». Une enveloppe sous son seuil affiche une pastille « Seuil bas ».
            </p>
            <button className="btn par-full" type="button">Régler les seuils par enveloppe</button>
          </section>

          <section className="g par-card">
            <h2>Soldes négatifs (découvert)</h2>
            <label className="par-check">
              <input type="checkbox" checked={s.negatifs} onChange={onCheck("negatifs")} />
              Autoriser les soldes négatifs
            </label>
            <span className="lbl">Comportement</span>
            <div className="par-radios">
              <label className="par-radio">
                <input type="radio" name="comportement" checked={s.comportement === "avertissement"} onChange={() => set("comportement", "avertissement")} disabled={!s.negatifs} />
                Avertissement simple
              </label>
              <label className="par-radio">
                <input type="radio" name="comportement" checked={s.comportement === "confirmation"} onChange={() => set("comportement", "confirmation")} disabled={!s.negatifs} />
                Demander une confirmation
              </label>
            </div>
            <p className="par-note">
              Si le découvert n’est pas autorisé, une dépense sans solde suffisant ouvre la fenêtre « Solde insuffisant ».
            </p>
          </section>

          <section className="g par-card">
            <h2>Ordre d’affichage des enveloppes</h2>
            <p className="par-desc">Glisser-déposer ou flèches, comme sur le tableau de bord.</p>
            <div className="par-list">
              {s.enveloppes.map((env, i) => (
                <div className="par-env" key={env.nom}>
                  <span className="par-grip"><Grip /></span>
                  <span className="par-dot" style={{ background: env.couleur }} />
                  <span className="par-env-name">{env.nom}</span>
                  <button className="btn icon" type="button" aria-label={`Monter ${env.nom}`} onClick={() => deplacer(i, -1)} disabled={i === 0}>
                    <Chevron up />
                  </button>
                  <button className="btn icon" type="button" aria-label={`Descendre ${env.nom}`} onClick={() => deplacer(i, 1)} disabled={i === s.enveloppes.length - 1}>
                    <Chevron />
                  </button>
                </div>
              ))}
            </div>
          </section>

          <section className="g par-card">
            <h2>Sécurité</h2>
            <label className="par-check">
              <input type="checkbox" checked={s.pinActif} onChange={onCheck("pinActif")} />
              Protéger l’application par un code PIN
            </label>
            <div className="par-two">
              <label className="par-field">
                <span className="lbl">Nouveau code PIN</span>
                <input
                  className="par-in" type="password" inputMode="numeric" maxLength={4}
                  value={s.pin} disabled={!s.pinActif}
                  onChange={(e) => set("pin", e.target.value.replace(/\D/g, ""))}
                />
              </label>
              <label className="par-field">
                <span className="lbl">Confirmer</span>
                <input
                  className="par-in" type="password" inputMode="numeric" maxLength={4}
                  value={s.pinConfirm} disabled={!s.pinActif}
                  onChange={(e) => set("pinConfirm", e.target.value.replace(/\D/g, ""))}
                />
              </label>
            </div>
            <p className="par-note">Le code est demandé à chaque ouverture. Décochez pour désactiver la protection.</p>
            <button className="btn par-full" type="button" onClick={() => onLock?.()}>Verrouiller maintenant</button>
          </section>
        </div>
      </div>
    </>
  );
}