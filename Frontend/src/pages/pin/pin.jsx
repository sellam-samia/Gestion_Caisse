import { useState } from "react";
import "./pin.css";

const PIN_LENGTH = 4;

export default function Pin({ onUnlock }) {
  const [pin, setPin] = useState("");

  const addDigit = (d) => {
    if (pin.length < PIN_LENGTH) setPin(pin + d);
  };

  const backspace = () => setPin(pin.slice(0, -1));

  const clearAll = () => setPin("");

  const unlock = () => {
    if (pin.length === PIN_LENGTH) {
      onUnlock?.(pin);
    }
  };

  return (
    <div className="pin-page">
      <div className="pin-card">
        <div className="pin-logo">🕌</div>
        <h1>Mosquée Al-Nour</h1>
        <p className="pin-subtitle">
          Saisissez votre code PIN pour ouvrir la caisse
        </p>

        <div className="pin-dots">
          {Array.from({ length: PIN_LENGTH }).map((_, i) => (
            <span key={i} className={i < pin.length ? "dot filled" : "dot"} />
          ))}
        </div>

        <div className="pin-keypad">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
            <button key={n} onClick={() => addDigit(String(n))}>
              {n}
            </button>
          ))}
          <button onClick={clearAll}>Effacer</button>
          <button onClick={() => addDigit("0")}>0</button>
          <button onClick={backspace}>←</button>
        </div>

        <button
          className="pin-unlock"
          onClick={unlock}
          disabled={pin.length < PIN_LENGTH}
        >
          Déverrouiller
        </button>

        <p className="pin-note">🛡 Données stockées uniquement sur cet ordinateur</p>
      </div>
    </div>
  );
}