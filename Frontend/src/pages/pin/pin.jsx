import { useState } from "react";
import "./pin.css";
import domeLogo from "../../assets/dome-logo.svg";

const MIN_PIN_LENGTH = 4;
const MAX_PIN_LENGTH = 8;

export default function Pin({ onUnlock, structureName, error = '', submitting = false }) {
  const [pin, setPin] = useState("");

  const addDigit = (d) => {
    setPin((current) => current.length < MAX_PIN_LENGTH ? current + d : current);
  };

  const backspace = () => setPin((current) => current.slice(0, -1));

  const clearAll = () => setPin("");

  const unlock = () => {
    if (pin.length >= MIN_PIN_LENGTH && !submitting) {
      onUnlock?.(pin);
    }
  };

  return (
    <div className="pin-page">
      <div className="pin-card">
        <div className="pin-logo"><img src={domeLogo} alt="" /></div>
        <h1>{structureName || "Caisse"}</h1>
        <p className="pin-subtitle">
          Saisissez votre code PIN pour ouvrir la caisse
        </p>

        <div className="pin-dots">
          {Array.from({ length: MAX_PIN_LENGTH }).map((_, i) => (
            <span key={i} className={i < pin.length ? "dot filled" : "dot"} />
          ))}
        </div>

        <div className="pin-keypad">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
            <button key={n} type="button" onClick={() => addDigit(String(n))} disabled={submitting || pin.length >= MAX_PIN_LENGTH}>
              {n}
            </button>
          ))}
          <button type="button" onClick={clearAll} disabled={submitting || pin.length === 0}>Effacer</button>
          <button type="button" onClick={() => addDigit("0")} disabled={submitting || pin.length >= MAX_PIN_LENGTH}>0</button>
          <button type="button" onClick={backspace} disabled={submitting || pin.length === 0}>←</button>
        </div>

        {error && <p className="pin-error" role="alert">{error}</p>}

        <button
          type="button"
          className="pin-unlock"
          onClick={unlock}
          disabled={pin.length < MIN_PIN_LENGTH || submitting}
        >
          {submitting ? "Vérification…" : "Déverrouiller"}
        </button>

        <p className="pin-note">Saisissez 4 à 8 chiffres · données sauvegardées dans la base de l’application</p>
      </div>
    </div>
  );
}