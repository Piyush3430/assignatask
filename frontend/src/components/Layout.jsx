import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Layout.css';

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const roleLabel = user?.role === 'manager' ? 'Manager' : user?.role === 'developer' ? 'Developer' : 'Tester';

  return (
    <div className="layout">
      <header className="layout-header">
        <div className="layout-brand" onClick={() => navigate('/')}>
          <span className="layout-logo">JobAssign</span>
          <span className="layout-role">{roleLabel}</span>
        </div>
        <div className="layout-user">
          <span className="layout-name">{user?.name}</span>
          <button type="button" className="btn btn-ghost" onClick={handleLogout}>Log out</button>
        </div>
      </header>
      <main className="layout-main">{children}</main>
    </div>
  );
}
