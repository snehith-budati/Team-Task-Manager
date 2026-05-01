import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import './Sidebar.css';

const NAV = [
  { to: '/',         icon: '⊞',  label: 'Dashboard'  },
  { to: '/projects', icon: '◈',  label: 'Projects'   },
  { to: '/tasks',    icon: '✦',  label: 'Tasks'      },
  { to: '/team',     icon: '◉',  label: 'Team'       },
];

const getInitials = (name = '') =>
  name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();

const AVATAR_COLORS = ['#7c6af7','#4ade80','#60a5fa','#f87171','#fbbf24','#c084fc','#fb923c'];
const getColor = (name = '') => AVATAR_COLORS[name.charCodeAt(0) % AVATAR_COLORS.length];

export default function Sidebar() {
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <aside className="sidebar">
      {/* Logo */}
      <div className="sidebar-logo">
        <div className="logo-icon">E</div>
        <span className="logo-text">Ethara</span>
      </div>

      <div className="sidebar-divider" />

      {/* Nav */}
      <nav className="sidebar-nav">
        <p className="sidebar-section-label">Navigation</p>
        {NAV.map(item => (
          (item.to === '/team' && !isAdmin) ? null :
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
          >
            <span className="sidebar-icon">{item.icon}</span>
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-spacer" />

      {/* User card */}
      <div className="sidebar-user">
        <div
          className="avatar avatar-md"
          style={{ background: getColor(user?.name), color: '#fff' }}
        >
          {getInitials(user?.name)}
        </div>
        <div className="sidebar-user-info">
          <p className="sidebar-user-name">{user?.name}</p>
          <span className={`badge badge-${user?.role}`}>{user?.role}</span>
        </div>
        <button className="sidebar-logout" onClick={handleLogout} title="Logout">⏻</button>
      </div>
    </aside>
  );
}
