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
      const res = await login({ email: email.trim(), password }, remember);
      const roles = res.user?.roles || [];
      const from = location.state?.from;
      const canAccessFrom =
        from &&
        ((from.startsWith('/admin') && roles.includes('ADMIN')) ||
          (from.startsWith('/recipient') && roles.includes('RECIPIENT')) ||
          (from.startsWith('/donor') && roles.includes('DONOR')) ||
          (!from.startsWith('/admin') && !from.startsWith('/recipient') && !from.startsWith('/donor')));

      if (canAccessFrom) {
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
        {/* Left Humanitarian Photo Panel */}
        <div className="auth-visual-photo">
          <img src="/images/login-heart.jpg" alt="Hands gently holding a heart" />
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: 'linear-gradient(180deg, rgba(13,41,34,0.38) 0%, rgba(13,41,34,0.12) 50%, rgba(13,41,34,0.62) 100%)',
              pointerEvents: 'none',
            }}
          />
          <div
            style={{
              position: 'absolute',
              top: 22,
              left: 22,
              background: 'rgba(252, 249, 242, 0.96)',
              border: '1px solid var(--border)',
              padding: '8px 14px',
              borderRadius: 999,
            }}
          >
            <Link to="/">
              <BrandLogo size="sm" />
            </Link>
          </div>
          <div
            style={{
              position: 'absolute',
              bottom: 24,
              left: 24,
              right: 24,
              color: '#F7F2E8',
            }}
          >
            <div style={{ fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#E88727', fontWeight: 700, marginBottom: 4 }}>
              Safe &amp; Transparent
            </div>
            <div style={{ fontSize: 14, lineHeight: 1.45, color: 'rgba(247, 242, 232, 0.92)' }}>
              Direct donor–recipient connection with mandatory admin verification and zero platform fees.
            </div>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="auth-form-panel">
          <div>
            <h1 style={{ margin: '0 0 6px', fontSize: 28, fontWeight: 700, color: 'var(--forest)', letterSpacing: '-0.02em' }}>
              Welcome Back
            </h1>
            <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: 14.5 }}>
              Sign in to your Parihara account using your email and password.
            </p>
          </div>

          {error && <div className="notice-error">{error}</div>}
          {forgotNotice && (
            <div className="notice-info">
              <Info size={16} style={{ flexShrink: 0, marginTop: 2, color: 'var(--forest)' }} />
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
                  color: 'var(--forest)',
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
            <Link to="/register" style={{ color: 'var(--orange-hover)', fontWeight: 700 }}>
              Register
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
