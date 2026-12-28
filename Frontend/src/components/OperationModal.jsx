import { useEffect, useMemo, useState } from "react";
import "./OperationModal.css";

const MOTIFS_PAR_DEFAUT = {
  entree: ["Collecte du vendredi", "Don", "Zakat reçue"],
  sortie: ["Facture électricité", "Achat matériel", "Produits de nettoyage"],
};
const MAX_FILE_BYTES = 10 * 1024 * 1024;
const FILE_EXTENSIONS = new Set(["jpg", "jpeg", "png", "pdf"]);

const euro = (n) =>
  new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" })
    .format(n)
    .replace("-", "– ");

const aujourdhui = () => {
  const d = new Date();
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};


function IconTrombone() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
         strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 11.5l-8.6 8.6a5 5 0 0 1-7-7l9-9a3.3 3.3 0 0 1 4.7 4.7l-9 9a1.7 1.7 0 0 1-2.4-2.4l8.3-8.3" />
    </svg>
  );
}

function IconAlerte() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
         strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3l10 18H2z" />
      <path d="M12 10v5M12 18v.01" />
    </svg>
  );
}

export default function OperationModal({
  open,
  type = "entree",
  onClose,
  onSave,
  envelopes = [],
  initialEnvelopeId,
  totalBalance = 0,
  motifs = MOTIFS_PAR_DEFAUT,
  onInsufficient,
}) {
  const [mode, setMode] = useState(type);
  const [envelopeId, setEnvelopeId] = useState(initialEnvelopeId ?? envelopes[0]?.id ?? "");
  const [montant, setMontant] = useState("");
  const [date, setDate] = useState(aujourdhui());
  const [motif, setMotif] = useState("");
  const [reference, setReference] = useState("");
  const [fichier, setFichier] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && !saving && onClose?.();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose, saving]);

  const enveloppe = envelopes.find((e) => String(e.id) === String(envelopeId));
  const soldeEnv = enveloppe?.balance ?? 0;
  const valeur = parseFloat(String(montant).replace(",", ".")) || 0;
  const signe = mode === "entree" ? 1 : -1;

  const apres = useMemo(
    () => ({
      enveloppe: soldeEnv + signe * valeur,
      total: totalBalance + signe * valeur,
    }),
    [soldeEnv, valeur, signe, totalBalance]
  );

  const insuffisant = mode === "sortie" && valeur > soldeEnv;
  const manque = valeur - soldeEnv;
  const valide = enveloppe && valeur > 0 && motif.trim() !== "";

  if (!open) return null;

  const enregistrer = async () => {
    if (!valide || saving) return;
    if (fichier && insuffisant) {
      setSaveError("Les justificatifs ne peuvent pas encore être ajoutés aux sorties avec solde insuffisant. Retirez le fichier ou choisissez une enveloppe suffisamment approvisionnée.");
      return;
    }
    if (insuffisant) {
      setSaving(true);
      setSaveError("");
      try {
        await onInsufficient?.({
          envelopeId: Number(envelopeId),
          amountCents: Math.round(valeur * 100),
          opDate: date,
          reason: motif.trim(),
          reference: reference.trim(),
        });
      } catch (error) {
        setSaveError(error.message);
      } finally {
        setSaving(false);
      }
      return;
    }
    setSaving(true);
    setSaveError("");
    try {
      await onSave?.({
        type: mode,
        envelopeId,
        amount: valeur,
        date,
        reason: motif.trim(),
        ref: reference.trim(),
        file: fichier,
      });
      onClose?.();
    } catch (error) {
      setSaveError(error.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="om-overlay" onMouseDown={(e) => e.target === e.currentTarget && !saving && onClose?.()}>
      <div className="om-card" role="dialog" aria-modal="true" aria-labelledby="om-title">
        <div className="om-head">
          <h2 id="om-title">Nouvelle opération</h2>
          <button className="om-close" type="button" aria-label="Fermer" onClick={onClose} disabled={saving}>×</button>
        </div>

        <div className={`om-seg ${mode}`}>
          <button type="button" className={mode === "entree" ? "on" : ""} onClick={() => { setMode("entree"); setSaveError(""); }}>Entrée</button>
          <button type="button" className={mode === "sortie" ? "on" : ""} onClick={() => { setMode("sortie"); setSaveError(""); }}>Sortie</button>
        </div>

        <label className="om-field">
          <span className="lbl">Enveloppe *</span>
          <select className="om-in" value={envelopeId} onChange={(e) => setEnvelopeId(e.target.value)}>
            {envelopes.map((e) => (
              <option key={e.id} value={e.id}>{e.name} · solde {euro(e.balance)}</option>
            ))}
          </select>
        </label>

        <div className="om-two">
          <label className="om-field">
            <span className="lbl">Montant * (supérieur à 0)</span>
            <input
              className={`om-in om-amount ${insuffisant ? "err" : ""}`}
              inputMode="decimal"
              placeholder="0,00 €"
              value={montant}
              onChange={(e) => setMontant(e.target.value.replace(/[^\d.,]/g, ""))}
            />
          </label>
          <label className="om-field">
            <span className="lbl">Date (du jour par défaut)</span>
            <input className="om-in" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </label>
        </div>

        {insuffisant && (
          <div className="om-warn">
            <IconAlerte />
            <span>
              Solde insuffisant : il manque {euro(manque)}. Choisissez une solution pour financer cette sortie.
            </span>
          </div>
        )}
        {saveError && <div className="om-warn" role="alert">{saveError}</div>}

        <div className="om-field">
          <span className="lbl">Motifs fréquents</span>
          <div className="om-chips">
            {(motifs[mode] ?? []).map((m) => (
              <button key={m} type="button" className="om-chip" onClick={() => setMotif(m)}>{m}</button>
            ))}
          </div>
        </div>

        <div className="om-two">
          <label className="om-field">
            <span className="lbl">Motif *</span>
            <input className="om-in" value={motif} onChange={(e) => setMotif(e.target.value)} />
         </label>
          <label className="om-field">
            <span className="lbl">Référence</span>
            <input className="om-in" value={reference} onChange={(e) => setReference(e.target.value)} />
          </label>
        </div>

        <div className="om-field">
          <span className="lbl">Justificatif (facultatif)</span>
          <div className="om-filerow">
            <label className="btn om-file">
              <IconTrombone />Joindre une photo ou un scan
              <input
                key={`${fichier?.name ?? "no-file"}-${fichier?.lastModified ?? ""}`}
                type="file"
                accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
                hidden
                onChange={(event) => {
                  const file = event.target.files?.[0] ?? null;
                  setSaveError("");
                  if (file) {
                    const extension = file.name.split(".").pop()?.toLowerCase();
                    if (!FILE_EXTENSIONS.has(extension)) {
                      event.target.value = "";
                      setFichier(null);
                      setSaveError("Format non accepté (JPG, PNG ou PDF uniquement).");
                      return;
                    }
                    if (file.size === 0 || file.size > MAX_FILE_BYTES) {
                      event.target.value = "";
                      setFichier(null);
                      setSaveError(file.size === 0 ? "Le fichier est vide." : "Fichier trop volumineux (10 Mo maximum).");
                      return;
                    }
                  }
                  setFichier(file);
                }}
              />
            </label>
            {fichier && (
              <span className="om-note">
                {fichier.name} · non enregistré
                <button className="link" type="button" onClick={() => { setFichier(null); setSaveError(""); }}>Retirer</button>
              </span>
            )}
          </div>
          {!fichier && (
            <p className="om-note">Aucun justificatif. Joignez un fichier JPG, PNG ou PDF (10 Mo maximum).</p>
          )}
        </div>

        <div className="om-summary">
          <div>
            <span className="lbl">Solde de l'enveloppe</span>
            <strong>
              {euro(soldeEnv)} → <span className={apres.enveloppe < 0 ? "neg" : "pos"}>{euro(apres.enveloppe)}</span>
            </strong>
          </div>
          <div>
            <span className="lbl">Solde total du coffre</span>
            <strong>
              {euro(totalBalance)} → <span className={apres.total < 0 ? "neg" : "pos"}>{euro(apres.total)}</span>
            </strong>
          </div>
        </div>

        {valeur > 0 && motif.trim() === "" && (
        <p className="om-note om-hint">Indiquez un motif pour pouvoir enregistrer.</p>
          )}

         <div className="om-actions">
         <button className="btn" type="button" onClick={onClose} disabled={saving}>Annuler</button>
         <button className={`btn primary om-save ${mode}`} type="button" onClick={enregistrer} disabled={!valide || saving}>
         {saving ? "Enregistrement…" : mode === "entree" ? "Enregistrer l'entrée" : "Enregistrer la sortie"}
         </button>
        </div>
      </div>
    </div>
  );
}