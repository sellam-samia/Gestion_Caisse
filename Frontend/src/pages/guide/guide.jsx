import "./guide.css";

/* Icônes en SVG, pour ne pas dépendre de la liste de Icon.jsx */
const Svg = ({ children }) => (
  <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor"
       strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);

const ICONS = {
  lock: (
    <Svg>
      <rect x="5" y="11" width="14" height="10" rx="1.5" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </Svg>
  ),
  envelope: (
    <Svg>
      <rect x="4" y="4" width="16" height="16" rx="1.5" />
      <path d="M12 8v8M8 12h8" />
    </Svg>
  ),
  plus: (
    <Svg>
      <path d="M12 4v16M4 12h16" />
    </Svg>
  ),
  swap: (
    <Svg>
      <path d="M4 8h15M15 4l4 4-4 4" />
      <path d="M20 16H5M9 12l-4 4 4 4" />
    </Svg>
  ),
  safe: (
    <Svg>
      <rect x="4" y="4" width="16" height="16" rx="1.5" />
      <circle cx="12" cy="12" r="3" />
    </Svg>
  ),
  download: (
    <Svg>
      <path d="M12 4v11M7 11l5 5 5-5" />
      <path d="M5 20h14" />
    </Svg>
  ),
};

/* Les valeurs "target" doivent correspondre aux ids du Sidebar.
   Vérifie-les dans src/components/Sidebar.jsx et corrige si besoin. */
const STEPS = [
  {
    title: "Démarrer",
    icon: "lock",
    text: "Renseignez le nom de votre structure et, si vous le souhaitez, un code PIN. Il sera demandé à chaque ouverture.",
    link: "Ouvrir les paramètres",
    target: "settings",
  },
  {
    title: "Créer les enveloppes",
    icon: "envelope",
    text: "Une enveloppe = une partie du budget (salaires, travaux…). Donnez-lui un nom, un budget cible et un solde initial.",
    link: "Créer une enveloppe",
    target: "dash",
  },
  {
    title: "Entrées et sorties",
    icon: "plus",
    text: "Depuis le tableau de bord, « Entrée » ajoute de l'argent, « Sortie » enregistre une dépense. Joignez une facture si besoin.",
    link: "Enregistrer une entrée",
    target: "dash",
  },
  {
    title: "Permutations et emprunts",
    icon: "swap",
    text: "Déplacez de l'argent entre enveloppes : avec dette (emprunt, à rembourser) ou sans dette (transfert définitif).",
    link: "Faire une permutation",
    target: "loans",
  },
  {
    title: "Vérifier le coffre",
    icon: "safe",
    text: "Comptez l'argent réel, saisissez le montant : l'écart avec le solde théorique est calculé et gardé dans l'historique.",
    link: "Faire un inventaire",
    target: "safe",
  },
  {
    title: "Sauvegarder",
    icon: "download",
    text: "Une copie est faite à la fermeture. Faites aussi une sauvegarde sur clé USB régulièrement ; elle sert à restaurer vos données.",
    link: "Ouvrir la sauvegarde",
    target: "backup",
  },
];

export default function Guide({ onNavigate }) {
  return (
    <>
      <header className="page-head">
        <div>
          <h1>Guide d’utilisation</h1>
          <p>Six étapes pour gérer votre caisse. Chaque lien ouvre l’écran concerné.</p>
        </div>
      </header>

      <div className="guide-grid">
        {STEPS.map((step, i) => (
          <section className="g guide-card" key={step.title}>
            <div className="guide-top">
              <span className="guide-num">{i + 1}</span>
              <h2>{step.title}</h2>
            </div>

            <div className="guide-illus">{ICONS[step.icon]}</div>

            <p>{step.text}</p>

            <button
              className="guide-link"
              type="button"
              onClick={() => onNavigate?.(step.target)}
            >
              {step.link}
            </button>
          </section>
        ))}
      </div>
    </>
  );
}