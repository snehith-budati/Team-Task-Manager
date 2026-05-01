import { useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import './Topbar.css';

const PAGE_TITLES = {
  '/':         { title: 'Dashboard',   subtitle: 'Overview of your workspace' },
  '/projects': { title: 'Projects',    subtitle: 'Manage your projects and teams' },
  '/tasks':    { title: 'Tasks',       subtitle: 'All tasks across projects' },
  '/team':     { title: 'Team',        subtitle: 'Manage team members' },
};

export default function Topbar() {
  const { pathname } = useLocation();
  const { user } = useAuth();

  const key   = Object.keys(PAGE_TITLES).find(k => k !== '/' && pathname.startsWith(k)) || (pathname === '/' ? '/' : null);
  const info  = PAGE_TITLES[key] || { title: 'Ethara', subtitle: '' };
  const today = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });

  return (
    <header className="topbar">
      <div className="topbar-left">
        <h2 className="topbar-title">{info.title}</h2>
        <span className="topbar-subtitle">{info.subtitle}</span>
      </div>
      <div className="topbar-right">
        <span className="topbar-date">{today}</span>
        <div className="topbar-greeting">
          <span>👋</span>
          <span>Hello, <strong>{user?.name?.split(' ')[0]}</strong></span>
        </div>
      </div>
    </header>
  );
}
