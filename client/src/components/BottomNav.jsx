import { NavLink } from 'react-router-dom';
import Icon from './Icon.jsx';

const items = [
  ['/', 'home', 'Beranda'],
  ['/katalog', 'store', 'Katalog'],
  ['/jual', 'camera', 'Jual'],
  ['/beli-bareng', 'cart', 'Beli Bareng'],
  ['/profil', 'user', 'Profil'],
];

export default function BottomNav() {
  return (
    <nav className="bottom-nav">
      {items.map(([to, icon, label]) => (
        <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
          <Icon name={icon} size={24} />{label}
        </NavLink>
      ))}
    </nav>
  );
}
