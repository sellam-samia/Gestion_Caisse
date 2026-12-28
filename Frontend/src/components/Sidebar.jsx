import Icon from './Icon.jsx';
import ZakhrafaPattern from './ZakhrafaPattern.jsx';
import { structure } from '../data.js';
import { translate } from '../i18n.js';
import domeLogo from '../assets/dome-logo.svg';

export default function Sidebar({
  active,
  onNavigate = () => {},
  onLock = () => {},
  structureName = structure.name,
  connected = false,
  language = 'fr',
}) {
  const t = (key) => translate(language, key);
  const groups = [
    { title: t('cash'), items: [
      { key: 'dash', label: t('dashboard'), icon: 'grid' },
      { key: 'journal', label: t('journal'), icon: 'list' },
      { key: 'loans', label: t('loans'), icon: 'swap' },
      { key: 'audit', label: t('audit'), icon: 'safe' },
    ] },
    { title: t('documents'), items: [
      { key: 'reports', label: t('reports'), icon: 'file' },
      { key: 'backup', label: t('backup'), icon: 'dl' },
    ] },
    { title: t('application'), items: [
      { key: 'settings', label: t('settings'), icon: 'sl' },
      { key: 'guide', label: t('guide'), icon: 'help' },
    ] },
  ];
  return (
    <aside className="sidebar">
      <ZakhrafaPattern />
      <div className="sb-brand">
        <div className="sb-logo"><img src={domeLogo} alt="" /></div>
        <div>
          <div className="sb-name">{structureName || structure.name}</div>
          <div className="sb-sub">{structure.subtitle}</div>
        </div>
      </div>

      {groups.map((g) => (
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
        <Icon name="lock" color="#e9cf93" /> {t('lock')}
      </button>
      <div className="sb-offline">
        <span className={`dot${connected ? '' : ' is-offline'}`} />
        {connected ? t('connected') : t('offline')}
      </div>
    </aside>
  );
}
