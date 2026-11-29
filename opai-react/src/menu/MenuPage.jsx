import './menu.css';
import MenuNav from './MenuNav.jsx';

export default function MenuPage() {
  return (
    <div className="menu-page">
      <div className="glow" aria-hidden="true"><i /><i /><i /></div>
      <MenuNav initial="today" />
    </div>
  );
}
