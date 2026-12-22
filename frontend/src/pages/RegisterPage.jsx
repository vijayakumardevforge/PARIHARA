import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, Mail, Phone, Lock, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getApiError, getFieldErrors } from '../api/client';
import { BrandLogo } from '../components/BrandLogo';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    roleChoice: 'BOTH', // 'DONOR' | 'RECIPIENT' | 'BOTH'
    acceptedTerms: false,
  });
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const setField = (k, v) => {
    setForm((prev) => ({ ...prev, [k]: v }));
    if (fieldErrors[k]) setFieldErrors((prev) => ({ ...prev, [k]: '' }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const errs = {};
    if (!form.fullName.trim()) errs.fullName = 'Full name is required';
    if (!form.email.trim()) errs.email = 'Email address is required';
    if (form.password.length < 8) errs.password = 'Password must be at least 8 characters';
    if (form.password !== form.confirmPassword) errs.confirmPassword = 'Passwords do not match';
    if (!form.acceptedTerms) errs.acceptedTerms = 'Please accept the Terms and Conditions';

    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      return;
    }

    const roles =
      form.roleChoice === 'BOTH'
        ? ['DONOR', 'RECIPIENT']
        : [form.roleChoice];

    setSubmitting(true);
    try {
      await register({
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        password: form.password,
        phone: form.phone.trim() || undefined,
        roles,
      });
      navigate(form.roleChoice === 'RECIPIENT' ? '/recipient' : '/donor', { replace: true });
    } catch (err) {
      setError(getApiError(err, 'Registration failed. Please check your details.'));
      setFieldErrors(getFieldErrors(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        {/* Left Forest Green Brand Panel */}
        <div className="auth-visual-forest">
          <img
            src="/images/register-bg.jpg"
            alt=""
            className="auth-visual-bg"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
          <div className="auth-visual-overlay" />

          <div style={{ position: 'relative', zIndex: 2 }}>
            <Link to="/">
              <BrandLogo dark size="md" showTagline />
            </Link>
            <p
              style={{
                fontFamily: 'var(--font-script)',
                fontSize: 30,
                fontWeight: 700,
                margin: '28px 0 12px',
                lineHeight: 1.15,
                color: '#F7F2E8',
              }}
            >
              Together, We Can Make a Difference.
            </p>
            <p style={{ margin: 0, fontSize: 13.5, color: 'rgba(247,242,232,0.85)', lineHeight: 1.6 }}>
              One account lets you act as a Donor, a Recipient, or both. No OTP, zero platform
              fees, and admin-verified campaigns.
            </p>
          </div>

          <div
            style={{
              position: 'relative',
              zIndex: 2,
              fontSize: 12.5,
              color: 'rgba(203, 216, 197, 0.9)',
              borderTop: '1px solid rgba(203, 216, 197, 0.2)',
              paddingTop: 14,
            }}
          >
            All donations happen directly off-platform with recipient consent.
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="auth-form-panel">
          <div>
            <h1 style={{ margin: '0 0 6px', fontSize: 26, fontWeight: 700, color: 'var(--forest)', letterSpacing: '-0.02em' }}>
              Create Account
            </h1>
            <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: 14 }}>
              Join Parihara and support verified causes transparently.
            </p>
          </div>

          {error && <div className="notice-error">{error}</div>}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="form-grid-2">
              <div className="form-group">
                <label className="form-label" htmlFor="reg-name">
                  Full Name <span className="req">*</span>
                </label>
                <div className="input-wrap">
                  <span className="input-icon">
                    <User size={16} />
                  </span>
                  <input
                    id="reg-name"
                    className={`form-input has-icon ${fieldErrors.fullName ? 'is-error' : ''}`}
                    placeholder="Full Name"
                    value={form.fullName}
                    onChange={(e) => setField('fullName', e.target.value)}
                  />
                </div>
                {fieldErrors.fullName && <span className="form-error">{fieldErrors.fullName}</span>}
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="reg-password">
                  Password <span className="req">*</span>
                </label>
                <div className="input-wrap">
                  <span className="input-icon">
                    <Lock size={16} />
                  </span>
                  <input
                    id="reg-password"
                    type={showPwd ? 'text' : 'password'}
                    className={`form-input has-icon has-action ${fieldErrors.password ? 'is-error' : ''}`}
                    placeholder="Min 8 characters"
                    value={form.password}
                    onChange={(e) => setField('password', e.target.value)}
                  />
                  <button
                    type="button"
                    className="input-action"
                    onClick={() => setShowPwd((v) => !v)}
                  >
                    {showPwd ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
                {fieldErrors.password && <span className="form-error">{fieldErrors.password}</span>}
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="reg-email">
                  Email Address <span className="req">*</span>
                </label>
                <div className="input-wrap">
                  <span className="input-icon">
                    <Mail size={16} />
                  </span>
                  <input
                    id="reg-email"
                    type="email"
                    className={`form-input has-icon ${fieldErrors.email ? 'is-error' : ''}`}
                    placeholder="Email Address"
                    value={form.email}
                    onChange={(e) => setField('email', e.target.value)}
                  />
                </div>
                {fieldErrors.email && <span className="form-error">{fieldErrors.email}</span>}
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="reg-confirm">
                  Confirm Password <span className="req">*</span>
                </label>
                <div className="input-wrap">
                  <span className="input-icon">
                    <Lock size={16} />
                  </span>
                  <input
                    id="reg-confirm"
                    type={showPwd ? 'text' : 'password'}
                    className={`form-input has-icon ${fieldErrors.confirmPassword ? 'is-error' : ''}`}
                    placeholder="Confirm Password"
                    value={form.confirmPassword}
                    onChange={(e) => setField('confirmPassword', e.target.value)}
                  />
                </div>
                {fieldErrors.confirmPassword && (
                  <span className="form-error">{fieldErrors.confirmPassword}</span>
                )}
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="reg-phone">
                Phone Number (Optional)
              </label>
              <div className="input-wrap">
                <span className="input-icon">
                  <Phone size={16} />
                </span>
                <input
                  id="reg-phone"
                  className="form-input has-icon"
                  placeholder="+91 98765 43210"
                  value={form.phone}
                  onChange={(e) => setField('phone', e.target.value)}
                />
              </div>
            </div>

            <div className="form-group">
              <span className="form-label">Select Role</span>
              <div className="role-choice-grid">
                {[
                  { key: 'DONOR', label: 'Donor' },
                  { key: 'RECIPIENT', label: 'Recipient' },
                  { key: 'BOTH', label: 'Both' },
                ].map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setField('roleChoice', opt.key)}
                    className="btn btn-sm btn-rect"
                    style={{
                      background: form.roleChoice === opt.key ? 'var(--sage-soft)' : '#ffffff',
                      color: form.roleChoice === opt.key ? 'var(--forest)' : 'var(--text-secondary)',
                      borderColor: form.roleChoice === opt.key ? 'var(--forest)' : 'var(--border)',
                    }}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <span className="form-hint">You can switch between Donor and Recipient anytime later.</span>
            </div>

            <div className="form-group">
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={form.acceptedTerms}
                  onChange={(e) => setField('acceptedTerms', e.target.checked)}
                />
                <span>
                  I understand Parihara does not process payments and accept the Terms &amp;
                  Conditions.
                </span>
              </label>
              {fieldErrors.acceptedTerms && (
                <span className="form-error">{fieldErrors.acceptedTerms}</span>
              )}
            </div>

            <button type="submit" className="btn btn-orange btn-lg btn-rect btn-block" disabled={submitting}>
              {submitting ? 'Creating Account...' : 'Create Account'}
            </button>
          </form>

          <p style={{ margin: 0, textAlign: 'center', fontSize: 13.5, color: 'var(--text-secondary)' }}>
            Already have an account?{' '}
            <Link to="/login" style={{ color: 'var(--forest)', fontWeight: 700 }}>
              Login
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
