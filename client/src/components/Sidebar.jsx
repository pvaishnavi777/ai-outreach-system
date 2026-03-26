import { NavLink } from 'react-router-dom';
import './Sidebar.css';

export default function Sidebar() {
  return (
    <aside className="sidebar glass">
      <div className="sidebar-header">
        <h2>AI Outreach</h2>
      </div>
      <nav className="sidebar-nav">
        <NavLink to="/dashboard" end className={({isActive}) => isActive ? "nav-item active" : "nav-item"}>
          <span className="icon">📊</span> Dashboard
        </NavLink>
        <NavLink to="/leads" className={({isActive}) => isActive ? "nav-item active" : "nav-item"}>
          <span className="icon">👥</span> Leads
        </NavLink>
        <NavLink to="/campaigns" className={({isActive}) => isActive ? "nav-item active" : "nav-item"}>
          <span className="icon">📢</span> Campaigns
        </NavLink>
        <NavLink to="/analytics" className={({isActive}) => isActive ? "nav-item active" : "nav-item"}>
          <span className="icon">📈</span> Analytics
        </NavLink>
      </nav>
    </aside>
  );
}
