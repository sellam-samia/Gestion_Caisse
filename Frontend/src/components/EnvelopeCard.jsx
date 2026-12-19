import Icon from './Icon.jsx';

const BADGES = {
  neg: { background: '#f7d9d2', color: '#8d2616' },
  low: { background: '#f8e3b0', color: '#6b4a0a' },
  loan: { background: '#dce6f1', color: '#1f4a78' },
};

export default function EnvelopeCard({ env, onOpen }) {
  const { name, icon, color, balance, negative, target, pct, up, down, badge, extra } = env;
  return (
    <button type="button" className={'g env-card' + (negative ? ' is-negative' : '')} onClick={() => onOpen?.(env)}>
      <div className="env-top">
        <div className="env-icon" style={{ background: color + '24', color, boxShadow: `inset 0 0 0 1px ${color}33` }}>
          <Icon name={icon} size={22} />
        </div>
        <div className="env-name">{name}</div>
        {badge && <span className="badge" style={BADGES[badge.kind]}>{badge.text}</span>}
        <span className="env-grip" title="Réordonner"><Icon name="grip" size={18} stroke={3} /></span>
      </div>
      <div className="amount env-balance" style={{ color: negative ? '#a3301f' : undefined }}>{balance}</div>
      <div className="bar"><div style={{ width: pct + '%', background: negative ? '#a3301f' : color }} /></div>
      <div className="env-target">Budget cible <span className="amount">{target}</span>{extra && ` · ${extra}`}</div>
      <div className="env-flows">
        <span className="flow-in"><Icon name="up" size={16} stroke={2.2} /><span className="amount">{up}</span></span>
        <span className="flow-out"><Icon name="down" size={16} stroke={2.2} /><span className="amount">{down}</span></span>
      </div>
    </button>
  );
}
