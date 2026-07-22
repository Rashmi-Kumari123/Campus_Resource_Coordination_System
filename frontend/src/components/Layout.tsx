import { Link, NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { canManageResources, canApproveBookings, isAdmin } from '../types';
import './Layout.css';

export function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const canManage = user && canManageResources(user.role);
  const canApprove = user && canApproveBookings(user.role);
  const admin = user && isAdmin(user.role);

  const path = location.pathname;
  const isResourcesActive =
    path === '/resources' || (path.startsWith('/resources/') && !path.startsWith('/resources/manage'));
  const isManageResourcesActive = path.startsWith('/resources/manage');
  const isProfileActive = path.startsWith('/profile');

  const displayName = user?.name?.trim() || user?.email?.split('@')[0] || 'My profile';
  const avatarLetter = (user?.name || user?.email || 'U').charAt(0).toUpperCase();

  return (
    <div className="layout">
      <header className="layout-header">
        <div className="layout-header-inner">
          <Link to="/dashboard" className="layout-brand">
            <span className="layout-brand-icon">C</span>
            <span className="layout-brand-name">
              Campus<span className="layout-brand-accent">RCS</span>
            </span>
          </Link>

          <nav className="layout-nav" aria-label="Main">
            <NavLink to="/dashboard" className={({ isActive }) => (isActive ? 'active' : '')}>
              Dashboard
            </NavLink>
            <NavLink to="/resources" className={() => (isResourcesActive ? 'active' : '')}>
              Resources
            </NavLink>
            <NavLink to="/bookings" className={({ isActive }) => (isActive ? 'active' : '')}>
              Bookings
            </NavLink>
            {canManage && (
              <NavLink to="/resources/manage" className={() => (isManageResourcesActive ? 'active' : '')}>
                Manage Resources
              </NavLink>
            )}
            {(canApprove || admin) && (
              <NavLink to="/bookings/pending" className={({ isActive }) => (isActive ? 'active' : '')}>
                Pending
              </NavLink>
            )}
            {admin && (
              <NavLink to="/users" className={({ isActive }) => (isActive ? 'active' : '')}>
                Users
              </NavLink>
            )}
          </nav>

          <div className="layout-user">
            <Link
              to="/profile"
              className={`layout-profile-link${isProfileActive ? ' active' : ''}`}
              title="My profile"
            >
              <span className="layout-avatar" aria-hidden>
                {avatarLetter}
              </span>
              <span className="layout-profile-text">
                <span className="layout-profile-name">{displayName}</span>
                <span className="layout-role">{user?.role}</span>
              </span>
            </Link>
            <button type="button" className="layout-logout" onClick={handleLogout}>
              Logout
            </button>
          </div>
        </div>
      </header>
      <main className="layout-main">
        <Outlet />
      </main>
    </div>
  );
}
