import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { auth as authApi } from '../api/client';
import './Login.css';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, user } = useAuth();
  const navigate = useNavigate();

  if (user) {
    if (user.role === 'manager') navigate('/manager', { replace: true });
    else if (user.role === 'developer') navigate('/developer', { replace: true });
    else if (user.role === 'tester') navigate('/tester', { replace: true });
    return null;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { user: u, token } = await authApi.login(email, password);
      login(u, token);
      if (u.role === 'manager') navigate('/manager');
      else if (u.role === 'developer') navigate('/developer');
      else navigate('/tester');
    } catch (err) {
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const quickLogin = (e, em, pass) => {
    e.preventDefault();
    setEmail(em);
    setPassword(pass);
  };

  return (
    <div className="login-page">
      <div className="login-card animate-slide-up">
        <div className="login-header">
          <h1 className="login-title">JobAssign</h1>
          <p className="login-subtitle">Task Management for Teams</p>
        </div>
        <form onSubmit={handleSubmit} className="login-form">
          {error && <div className="login-error">{error}</div>}
          <div className="form-group">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              required
              autoComplete="email"
            />
          </div>
          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              autoComplete="current-password"
            />
          </div>
          <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
            {loading ? 'Signing in...' : 'Sign in'}
          </button>
        </form>
        <div className="login-quick">
          <p>Quick login as:</p>
          <div className="quick-btns">
            <button type="button" className="btn btn-ghost btn-sm" onClick={(e) => quickLogin(e, 'manager@company.com', 'manager123')}>Manager</button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={(e) => quickLogin(e, 'developer@company.com', 'dev123')}>Developer</button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={(e) => quickLogin(e, 'tester@company.com', 'tester123')}>Tester</button>
          </div>
        </div>
      </div>
    </div>
  );
}
