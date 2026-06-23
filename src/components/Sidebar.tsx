import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const NAV_ITEMS = [
  { to: '/dashboard', icon: '⚡', label: 'Dashboard' },
  { to: '/tropels', icon: '🦎', label: 'Tropeles' },
  { to: '/signals', icon: '📡', label: 'Señales' },
  { to: '/sectors', icon: '🗺️', label: 'Sectores' },
];

export function Sidebar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  const initials = user?.displayName
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase() ?? '??';

  return (
    <aside className="sidebar" role="navigation" aria-label="Menú principal">
      {/* Logo */}
      <div className="sidebar-logo">
        <div className="sidebar-logo-icon" aria-hidden="true">🌀</div>
        <div>
          <div className="sidebar-logo-text">TropelCare</div>
          <div className="sidebar-logo-sub">Control Room</div>
        </div>
      </div>

      {/* Nav */}
      <nav className="sidebar-nav" aria-label="Navegación principal">
        <div className="nav-section-label">Operaciones</div>
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            id={`nav-${item.label.toLowerCase()}`}
            className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
          >
            <span className="nav-link-icon" aria-hidden="true">{item.icon}</span>
            {item.label}
          </NavLink>
        ))}
      </nav>

      {/* Footer user */}
      <div className="sidebar-footer">
        {user && (
          <div className="sidebar-user">
            <div className="sidebar-avatar" aria-hidden="true">{initials}</div>
            <div className="sidebar-user-info">
              <div className="sidebar-user-name" title={user.displayName}>{user.displayName}</div>
              <div className="sidebar-user-role">{user.teamCode}</div>
            </div>
            <button
              className="logout-btn"
              onClick={handleLogout}
              title="Cerrar sesión"
              id="btn-logout"
              aria-label="Cerrar sesión"
            >
              ⏻
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}

// Mobile bottom nav
export function MobileNav() {
  const { logout } = useAuth();
  const navigate = useNavigate();

  return (
    <nav className="mobile-nav" aria-label="Navegación móvil">
      {NAV_ITEMS.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          className={({ isActive }) => `mobile-nav-link${isActive ? ' active' : ''}`}
        >
          <span className="mobile-nav-icon" aria-hidden="true">{item.icon}</span>
          {item.label}
        </NavLink>
      ))}
      <button
        className="mobile-nav-link"
        style={{ background: 'none', border: 'none', cursor: 'pointer' }}
        onClick={() => { logout(); navigate('/login', { replace: true }); }}
        aria-label="Cerrar sesión"
      >
        <span className="mobile-nav-icon">⏻</span>
        Salir
      </button>
    </nav>
  );
}
