import { useState } from "react";
import "./sauvegarde.css";

export default function Sauvegarde() {
  const [destination, setDestination] = useState("E:\\Sauvegardes");
  const [autoSave, setAutoSave] = useState(true);
  const [autoFolder, setAutoFolder] = useState("C:\\Users\\Gestionnaire\\Caisse\\Sauvegardes");

  return (
    <>
      <header className="page-head">
        <div>
          <h1>Sauvegarde et restauration</h1>
          <p>Vos données sont stockées sur cet ordinateur. Gardez une copie sur une clé USB ou un autre dossier.</p>
        </div>
      </header>

      <div className="sauv-banner">
        ✓ Dernière sauvegarde réussie · 14/12/2026 à 21:58 · E:\Sauvegardes\caisse_2026-12-14.db
      </div>

      <div className="sauv-grid">
        <section className="g sauv-card">
          <h2>Sauvegarde manuelle</h2>
          <p>Copie toutes les données dans un dossier ou sur une clé USB.</p>
          <label className="sauv-field">
            <span className="lbl">Destination</span>
            <span className="sauv-row">
              <input className="sauv-in" value={destination} onChange={(e) => setDestination(e.target.value)} />
              <button className="btn" type="button">Parcourir</button>
            </span>
          </label>
          <button className="btn primary sauv-full" type="button">Sauvegarder maintenant</button>
          <p className="sauv-hint">Confirmation affichée à la fin : « Sauvegarde terminée ».</p>
        </section>

        <section className="g sauv-card">
          <h2>Sauvegarde automatique</h2>
          <p>Une copie est faite à chaque fermeture de l'application.</p>
          <label className="sauv-check">
            <input type="checkbox" checked={autoSave} onChange={(e) => setAutoSave(e.target.checked)} />
            Sauvegarder à la fermeture
          </label>
          <label className="sauv-field">
            <span className="lbl">Dossier automatique</span>
            <input className="sauv-in" value={autoFolder} onChange={(e) => setAutoFolder(e.target.value)} />
          </label>
          <div className="sauv-warning">
            <strong>Si la sauvegarde échoue,</strong> un message l'indique à la fermeture et propose de réessayer ou de quitter.
          </div>
        </section>

        <section className="g sauv-card">
          <h2>Restaurer une sauvegarde</h2>
          <p>Récupérez vos données après un problème ou sur un nouvel ordinateur.</p>
          <label className="sauv-field">
            <span className="lbl">Fichier de sauvegarde</span>
            <span className="sauv-row">
              <input className="sauv-in" readOnly value="caisse_2026-12-14.db" />
              <button className="btn" type="button">Choisir</button>
            </span>
          </label>
          <p className="sauv-ok">✓ Fichier exploitable · 7 enveloppes, 312 opérations</p>
          <button className="btn danger sauv-full" type="button">Restaurer…</button>
        </section>
      </div>
    </>
  );
}