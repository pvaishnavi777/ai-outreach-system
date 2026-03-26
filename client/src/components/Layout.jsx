import Sidebar from './Sidebar';
import { Outlet, useNavigate } from 'react-router-dom';
import './Layout.css';

export default function Layout() {
  const navigate = useNavigate();
  
  const handleLogout = () => {
    localStorage.removeItem('token');
    navigate('/login');
  };

  return (
    <div className="layout-container">
      <Sidebar />
      <main className="main-content">
        <header className="topbar glass">
          <div className="topbar-search">
            <input type="text" placeholder="Search..." className="search-input" />
          </div>
          <div className="topbar-actions">
            <button className="icon-btn">🔔</button>
            <div className="profile-menu">
              <button onClick={handleLogout} className="logout-btn">Logout</button>
            </div>
          </div>
        </header>
        <div className="page-content">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
