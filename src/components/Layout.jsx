import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Layout({ children }) {
  const { user, logout, isAdmin } = useAuth();
  const location = useLocation();

  const getInitials = (name) => {
    return name?.split(' ').map(w => w[0]).join('').substring(0, 2).toUpperCase() || 'U';
  };

  return (
    <div className="app-layout">
      <aside className="sidebar" id="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-brand">
            <div className="sidebar-brand-icon">🏥</div>
            <div>
              <h2>Discharge Maker</h2>
              <span>Hospital System</span>
            </div>
          </div>
        </div>

        <nav className="sidebar-nav">
          <div className="sidebar-nav-label">Main Menu</div>
          
          <NavLink to="/" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`} end>
            <span className="link-icon">📊</span>
            Dashboard
          </NavLink>

          <NavLink to="/discharge/new" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
            <span className="link-icon">📝</span>
            New Discharge
          </NavLink>

          {isAdmin() && (
            <>
              <div className="sidebar-nav-label" style={{ marginTop: '12px' }}>Administration</div>
              
              <NavLink to="/admin/users" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
                <span className="link-icon">👥</span>
                User Management
              </NavLink>

              <NavLink to="/admin/templates" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
                <span className="link-icon">📋</span>
                Templates
              </NavLink>
            </>
          )}

          <NavLink to="/admin/signatures" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
            <span className="link-icon">✍️</span>
            Signatures
          </NavLink>
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user">
            <div className="sidebar-user-avatar">
              {getInitials(user?.full_name)}
            </div>
            <div className="sidebar-user-info">
              <div className="name">{user?.full_name}</div>
              <div className="role">{user?.role}</div>
            </div>
            <button className="sidebar-logout" onClick={logout} title="Logout" id="logout-btn">
              🚪
            </button>
          </div>
        </div>
      </aside>

      <main className="main-content">
        {children}
      </main>
    </div>
  );
}
