import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, User, Shield, Trash2, AlertTriangle } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
import { authApi } from '../api/services';
import { getApiError } from '../api/client';

export function ProfileSettingsPage() {
  const { user, updateRoles, logout, primaryDashboardPath, hasRole } = useAuth();
  const navigate = useNavigate();

  const [donorOn, setDonorOn] = useState(hasRole('DONOR'));
  const [recipientOn, setRecipientOn] = useState(hasRole('RECIPIENT'));
  const [savingRoles, setSavingRoles] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState('');
  const [msg, setMsg] = useState({ type: '', text: '' });

  const handleSaveRoles = async () => {
    setMsg({ type: '', text: '' });
    const next = [];
    if (donorOn) next.push('DONOR');
    if (recipientOn) next.push('RECIPIENT');
    if (next.length === 0) {
      setMsg({ type: 'error', text: 'Select at least one role (Donor or Recipient).' });
      return;
    }
    setSavingRoles(true);
    try {
      await updateRoles(next);
      setMsg({ type: 'success', text: 'Roles updated and session token refreshed!' });
    } catch (err) {
      setMsg({ type: 'error', text: getApiError(err) });
    } finally {
      setSavingRoles(false);
    }
  };

  const handleDeactivate = async () => {
    if (!window.confirm('Deactivate your account? You will be signed out immediately.')) return;
    try {
      await authApi.deactivate();
      logout();
      navigate('/login');
    } catch (err) {
      setMsg({ type: 'error', text: getApiError(err) });
    }
  };

  const handleDelete = async () => {
    if (deleteConfirm !== 'DELETE') return;
    try {
      await authApi.deleteAccount();
      logout();
      navigate('/');
    } catch (err) {
      setMsg({ type: 'error', text: getApiError(err) });
    }
  };

  return (
    <div style={{ minHeight: '100vh', paddingBottom: 60 }}>
      <Navbar minimal />

      <div className="container" style={{ maxWidth: 680, paddingTop: 28, display: 'flex', flexDirection: 'column', gap: 20 }}>
        <Link
          to={primaryDashboardPath()}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13.5, fontWeight: 600, color: 'var(--text-secondary)' }}
        >
          <ArrowLeft size={16} /> Back to Dashboard
        </Link>

        {msg.text && <div className={msg.type === 'error' ? 'notice-error' : 'notice-green'}>{msg.text}</div>}

        <div className="card card-padded">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
            <User size={20} color="#0f3a63" />
            <h1 style={{ margin: 0, fontSize: 22, fontWeight: 800, color: 'var(--navy)' }}>Profile &amp; Account</h1>
          </div>

          <div className="form-grid-2" style={{ fontSize: 14 }}>
            <div>
              <div style={{ color: 'var(--text-muted)', fontSize: 12 }}>Full Name</div>
              <strong>{user?.fullName}</strong>
            </div>
            <div>
              <div style={{ color: 'var(--text-muted)', fontSize: 12 }}>Email</div>
              <strong>{user?.email}</strong>
            </div>
            <div>
              <div style={{ color: 'var(--text-muted)', fontSize: 12 }}>Phone</div>
              <strong>{user?.phone || 'Not provided'}</strong>
            </div>
            <div>
              <div style={{ color: 'var(--text-muted)', fontSize: 12 }}>Status</div>
              <span className="badge badge-active">{user?.accountStatus}</span>
            </div>
          </div>
        </div>

        {/* Dual-Role Switcher */}
        <div className="card card-padded">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
            <Shield size={19} color="#0f3a63" />
            <h2 style={{ margin: 0, fontSize: 18, color: 'var(--navy)' }}>Role Settings (Single Account)</h2>
          </div>
          <p style={{ margin: '0 0 14px', fontSize: 13.5, color: 'var(--text-secondary)' }}>
            Enable Donor, Recipient, or both roles on this single account. Updating roles refreshes your JWT automatically.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 16 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 10, padding: 12, border: '1px solid var(--border)', borderRadius: 10, cursor: 'pointer' }}>
              <input type="checkbox" checked={donorOn} onChange={(e) => setDonorOn(e.target.checked)} />
              <span><strong>Donor</strong> — Browse verified campaigns and log direct support acknowledgements.</span>
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 10, padding: 12, border: '1px solid var(--border)', borderRadius: 10, cursor: 'pointer' }}>
              <input type="checkbox" checked={recipientOn} onChange={(e) => setRecipientOn(e.target.checked)} />
              <span><strong>Recipient</strong> — Create and manage fundraising campaigns and progress updates.</span>
            </label>
          </div>

          <button type="button" className="btn btn-navy btn-rect" onClick={handleSaveRoles} disabled={savingRoles}>
            {savingRoles ? 'Saving...' : 'Save Roles'}
          </button>
        </div>

        {/* Danger Zone */}
        <div className="card card-padded" style={{ borderColor: '#fecaca' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--red)', marginBottom: 8 }}>
            <AlertTriangle size={18} />
            <h2 style={{ margin: 0, fontSize: 18 }}>Account Privacy &amp; Danger Zone</h2>
          </div>
          <p style={{ margin: '0 0 14px', fontSize: 13, color: 'var(--text-secondary)' }}>
            Deactivation disables login immediately. Deleting your account permanently anonymizes your
            personal details while preserving campaign and audit record integrity.
          </p>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 18 }}>
            <button type="button" className="btn btn-outline btn-sm btn-rect" onClick={handleDeactivate}>
              Deactivate Account
            </button>
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
            <input
              className="form-input"
              placeholder='Type "DELETE" to confirm'
              value={deleteConfirm}
              onChange={(e) => setDeleteConfirm(e.target.value)}
              style={{ maxWidth: 230 }}
            />
            <button
              type="button"
              className="btn btn-danger btn-sm btn-rect"
              disabled={deleteConfirm !== 'DELETE'}
              onClick={handleDelete}
            >
              <Trash2 size={14} /> Delete &amp; Anonymize
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
