import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import Login from './pages/Login';
import ManagerDashboard from './pages/ManagerDashboard';
import DeveloperDashboard from './pages/DeveloperDashboard';
import TesterDashboard from './pages/TesterDashboard';
import Layout from './components/Layout';

function PrivateRoute({ children, allowedRoles }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="app-loading">Loading...</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (allowedRoles && !allowedRoles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
}

function RoleRedirect() {
  const { user } = useAuth();
  if (user?.role === 'manager') return <Navigate to="/manager" replace />;
  if (user?.role === 'developer') return <Navigate to="/developer" replace />;
  if (user?.role === 'tester') return <Navigate to="/tester" replace />;
  return <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/" element={<RoleRedirect />} />
      <Route path="/manager" element={
        <PrivateRoute allowedRoles={['manager']}>
          <SocketProvider>
            <Layout><ManagerDashboard /></Layout>
          </SocketProvider>
        </PrivateRoute>
      } />
      <Route path="/developer" element={
        <PrivateRoute allowedRoles={['developer']}>
          <SocketProvider>
            <Layout><DeveloperDashboard /></Layout>
          </SocketProvider>
        </PrivateRoute>
      } />
      <Route path="/tester" element={
        <PrivateRoute allowedRoles={['tester']}>
          <SocketProvider>
            <Layout><TesterDashboard /></Layout>
          </SocketProvider>
        </PrivateRoute>
      } />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
