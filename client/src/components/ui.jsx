import Icon from './Icon.jsx';

export const Button = ({ variant = 'primary', icon, children, ...p }) => (
  <button className={`btn btn-${variant}`} {...p}>{icon && <Icon name={icon} size={18} />}{children}</button>
);
export const Chip = ({ on, children, ...p }) => <button className={`chip ${on ? 'on' : ''}`} {...p}>{children}</button>;
export const Card = ({ className = '', children, ...p }) => <div className={`card ${className}`} {...p}>{children}</div>;
export const Label = ({ children }) => <div className="label">{children}</div>;
export const Progress = ({ value, max }) => (
  <div className="progress" role="progressbar" aria-valuenow={value} aria-valuemax={max}>
    <div style={{ width: `${Math.min(100, (value / max) * 100)}%` }} />
  </div>
);
export const Thumb = ({ color, size = 72 }) => (
  <div className="thumb" style={{ background: color, width: size, height: size }}><Icon name="sprout" size={size * 0.42} color="#fff" /></div>
);
export const Stepper = ({ value, onChange, min = 1, max = 99999, step = 1, unit }) => (
  <div className="stepper">
    <button aria-label="Kurangi" className="step-btn" onClick={() => onChange(Math.max(min, value - step))}><Icon name="minus" /></button>
    <div className="field step-val">{value} {unit}</div>
    <button aria-label="Tambah" className="step-btn plus" onClick={() => onChange(Math.min(max, value + step))}><Icon name="plus" /></button>
  </div>
);
export function TopBar({ title, sub, onBack }) {
  return (
    <div className="topbar">
      {onBack && <button aria-label="Kembali" className="back" onClick={onBack}><Icon name="back" /></button>}
      <div><div className="topbar-title">{title}</div>{sub && <div className="topbar-sub">{sub}</div>}</div>
    </div>
  );
}
