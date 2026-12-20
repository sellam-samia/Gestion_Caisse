import { useState } from "react";
import "./Sauvegarde.css";

export default function Sauvegarde() {
  const [destination, setDestination] = useState("E:\\Sauvegardes");
  const [autoSave, setAutoSave] = useState(true);
  const [autoFolder, setAutoFolder] = useState("C:\\Users\\Gestionnaire\\Caisse\\Sauvegardes");

  return (
    <div className="sauv">
      <h1>Sauvegarde et restauration</h1>
      <p className="sauv-sub">
        Vos données sont stockées sur cet ordinateur. Gardez une copie sur une clé USB ou un autre dossier.
      </p>

      <div className="sauv-banner">
        ✓ Dernière sauvegarde réussie · 14/12/2026 à 21:58 · E:\Sauvegardes\caisse_2026-12-14.db
      </div>

      <div className="sauv-grid">
        {/* Sauvegarde manuelle */}
        <section className="sauv-card">
          <h2>Sauvegarde manuelle</h2>
          <p>Copie toutes les données dans un dossier ou sur une clé USB.</p>
          <label className="sauv-label">DESTINATION</label>
          <div className="sauv-row">
            <input value={destination} onChange={(e) => setDestination(e.target.value)} />
            <button className="sauv-btn-light">Parcourir</button>
          </div>
          <button className="sauv-btn-brown">⭳ Sauvegarder maintenant</button>
          <p className="sauv-hint">Confirmation affichée à la fin : « Sauvegarde terminée ».</p>
        </section>

        {/* Sauvegarde automatique */}
        <section className="sauv-card">
          <h2>Sauvegarde automatique</h2>
          <p>Une copie est faite à chaque fermeture de l'application.</p>
          <label className="sauv-check">
            <input type="checkbox" checked={autoSave} onChange={(e) => setAutoSave(e.target.checked)} />
            Sauvegarder à la fermeture
          </label>
          <label className="sauv-label">DOSSIER AUTOMATIQUE</label>
          <input
            className="sauv-input-full"
            value={autoFolder}
            onChange={(e) => setAutoFolder(e.target.value)}
          />
          <div className="sauv-warning">
            <strong>Si la sauvegarde échoue,</strong> un message l'indique à la fermeture et propose de réessayer ou de quitter.
          </div>
        </section>

        {/* Restauration */}
        <section className="sauv-card">
          <h2>Restaurer une sauvegarde</h2>
          <p>Récupérez vos données après un problème ou sur un nouvel ordinateur.</p>
          <label className="sauv-label">FICHIER DE SAUVEGARDE</label>
          <div className="sauv-row">
            <input readOnly value="caisse_2026-12-14.db" />
            <button className="sauv-btn-light">Choisir</button>
          </div>
          <p className="sauv-ok">✓ Fichier exploitable · 7 enveloppes, 312 opérations</p>
          <button className="sauv-btn-red">Restaurer…</button>
        </section>
      </div>
    </div>
  );
}
