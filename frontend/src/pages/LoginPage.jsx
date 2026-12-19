import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, Info } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getApiError } from '../api/client';
import { BrandLogo } from '../components/BrandLogo';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState('');
  const [forgotNotice, setForgotNotice] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter both your email address and password.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await login({ email: email.trim(), password });
      const roles = res.user?.roles || [];
      const from = location.state?.from;
      if (from) {
        navigate(from, { replace: true });
      } else if (roles.includes('ADMIN')) {
        navigate('/admin', { replace: true });
      } else if (roles.includes('RECIPIENT') && !roles.includes('DONOR')) {
        navigate('/recipient', { replace: true });
      } else {
        navigate('/donor', { replace: true });
      }
    } catch (err) {
      setError(getApiError(err, 'Invalid email or password.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        {/* Left warm photo panel */}
        <div className="auth-visual-photo">
          <img src="/images/login-heart.jpg" alt="Hands gently holding a red heart" />
          <div
            style={{
              position: 'absolute',
              top: 24,
              left: 24,
              background: 'rgba(255,255,255,0.92)',
              padding: '8px 14px',
              borderRadius: 999,
            }}
          >
            <Link to="/">
              <BrandLogo size="sm" />
            </Link>
          </div>
        </div>

        {/* Right form panel */}
        <div className="auth-form-panel">
          <div>
            <h1 style={{ margin: '0 0 6px', fontSize: 28, fontWeight: 800, color: 'var(--navy)' }}>
              Welcome Back!
            </h1>
            <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: 14.5 }}>
              Login to your Parihara account (email &amp; password — no OTP required).
            </p>
          </div>

          {error && <div className="notice-error">{error}</div>}
          {forgotNotice && (
            <div className="notice-info">
              <Info size={16} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>
                Parihara does not use OTP or automated email resets in this MVP. Please contact an
                Admin for account recovery assistance.
              </span>
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="form-group">
              <label className="form-label" htmlFor="login-email">
                Email Address
              </label>
              <div className="input-wrap">
                <span className="input-icon">
                  <Mail size={17} />
                </span>
                <input
                  id="login-email"
                  type="email"
                  className="form-input has-icon"
                  placeholder="Email Address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="login-password">
                Password
              </label>
              <div className="input-wrap">
                <span className="input-icon">
                  <Lock size={17} />
                </span>
                <input
                  id="login-password"
                  type={showPwd ? 'text' : 'password'}
                  className="form-input has-icon has-action"
                  placeholder="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="input-action"
                  onClick={() => setShowPwd((v) => !v)}
                  aria-label="Toggle password visibility"
                >
                  {showPwd ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 7, cursor: 'pointer', color: 'var(--text-secondary)' }}>
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                />
                Remember Me
              </label>
              <button
                type="button"
                onClick={() => setForgotNotice((v) => !v)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--navy)',
                  fontWeight: 600,
                  cursor: 'pointer',
                  fontSize: 13,
                }}
              >
                Forgot Password?
              </button>
            </div>

            <button type="submit" className="btn btn-navy btn-lg btn-rect btn-block" disabled={submitting}>
              {submitting ? 'Signing in...' : 'Login'}
            </button>
          </form>

          <p style={{ margin: 0, textAlign: 'center', fontSize: 13.5, color: 'var(--text-secondary)' }}>
            Don&apos;t have an account?{' '}
            <Link to="/register" style={{ color: 'var(--navy)', fontWeight: 700 }}>
              Register
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
