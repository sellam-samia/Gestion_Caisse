import Icon from './Icon.jsx';
import ZakhrafaPattern from './ZakhrafaPattern.jsx';
import { structure } from '../data.js';

const GROUPS = [
  { title: 'CAISSE', items: [
    { key: 'dash', label: 'Tableau de bord', icon: 'grid' },
    { key: 'journal', label: 'Journal', icon: 'list' },
    { key: 'loans', label: 'Emprunts', icon: 'swap' },
    { key: 'audit', label: 'Inventaire du coffre', icon: 'safe' },
  ] },
  { title: 'DOCUMENTS ET DONNÉES', items: [
    { key: 'reports', label: 'Rapports', icon: 'file' },
    { key: 'backup', label: 'Sauvegarde', icon: 'dl' },
  ] },
  { title: 'APPLICATION', items: [
    { key: 'settings', label: 'Paramètres', icon: 'sl' },
    { key: 'guide', label: 'Guide', icon: 'help' },
  ] },
];

export default function Sidebar({
  active,
  onNavigate = () => {},
  onLock = () => {},
  structureName = structure.name,
  connected = false,
}) {
  return (
    <aside className="sidebar">
      <ZakhrafaPattern />
      <div className="sb-brand">
        <div className="sb-logo"><Icon name="mosque" size={28} color="#4a2f1a" stroke={2} /></div>
        <div>
          <div className="sb-name">{structureName || structure.name}</div>
          <div className="sb-sub">{structure.subtitle}</div>
        </div>
      </div>

      {GROUPS.map((g) => (
        <nav key={g.title} aria-label={g.title}>
          <div className="sb-group">{g.title}</div>
          {g.items.map((it) => (
            <button key={it.key} type="button"
              className={'sb-item' + (it.key === active ? ' is-active' : '')}
              aria-current={it.key === active ? 'page' : undefined}
              onClick={() => onNavigate(it.key)}>
              <Icon name={it.icon} color={it.key === active ? '#e9cf93' : '#d8c39c'} />
              {it.label}
            </button>
          ))}
        </nav>
      ))}

      <button type="button" className="sb-item sb-lock" onClick={onLock}>
        <Icon name="lock" color="#e9cf93" /> Verrouiller
      </button>
      <div className="sb-offline">
        <span className={`dot${connected ? '' : ' is-offline'}`} />
        {connected ? 'Connecté · base locale' : 'Backend inaccessible'}
      </div>
    </aside>
  );
}
