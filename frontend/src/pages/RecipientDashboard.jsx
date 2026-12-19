import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  PlusCircle,
  Megaphone,
  TrendingUp,
  History,
  Bell,
  User,
  CheckCircle2,
  Clock,
  IndianRupee,
  Edit3,
  Send,
  Rocket,
  XCircle,
  Compass,
  Shield,
} from 'lucide-react';
import { DashboardShell } from '../components/DashboardShell';
import { StatusBadge } from '../components/Badges';
import { Modal } from '../components/Modal';
import { useAuth } from '../context/AuthContext';
import { campaignApi } from '../api/services';
import { getApiError } from '../api/client';
import { formatDate, formatINR, getCategoryFallbackImage } from '../utils/format';

export function RecipientDashboard() {
  const { user, unreadCount, hasRole } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState('overview');
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  // Progress Modal
  const [progressTarget, setProgressTarget] = useState(null);
  const [progressForm, setProgressForm] = useState({ amount: '', mode: 'INCREMENT', note: '' });
  const [savingProgress, setSavingProgress] = useState(false);

  const loadMy = async () => {
    setLoading(true);
    try {
      const list = await campaignApi.getMy();
      setCampaigns(list || []);
    } catch (err) {
      setFeedback({ type: 'error', text: getApiError(err) });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMy();
  }, []);

  const runAction = async (fn, successMsg) => {
    setFeedback({ type: '', text: '' });
    try {
      await fn();
      setFeedback({ type: 'success', text: successMsg });
      loadMy();
    } catch (err) {
      setFeedback({ type: 'error', text: getApiError(err) });
    }
  };

  const handleProgressSubmit = async (e) => {
    e.preventDefault();
    if (!progressTarget) return;
    setSavingProgress(true);
    try {
      await campaignApi.updateProgress(progressTarget.id, {
        amount: Number(progressForm.amount),
        mode: progressForm.mode,
        acknowledgementNote: progressForm.note.trim() || undefined,
      });
      setProgressTarget(null);
      setProgressForm({ amount: '', mode: 'INCREMENT', note: '' });
      setFeedback({ type: 'success', text: 'Reported received amount updated!' });
      loadMy();
    } catch (err) {
      setFeedback({ type: 'error', text: getApiError(err) });
    } finally {
      setSavingProgress(false);
    }
  };

  const totalActive = campaigns.filter((c) => c.status === 'ACTIVE').length;
  const totalPending = campaigns.filter((c) => ['PENDING_REVIEW', 'UNDER_REVIEW'].includes(c.status)).length;
  const totalReceived = campaigns.reduce((sum, c) => sum + Number(c.reportedReceivedAmount || 0), 0);

  const navItems = [
    { key: 'overview', label: 'Overview', icon: LayoutDashboard },
    { key: 'create', label: 'Create Campaign', icon: PlusCircle, to: '/recipient/campaigns/new' },
    { key: 'campaigns', label: 'My Campaigns', icon: Megaphone },
    { key: 'progress', label: 'Update Received Amount', icon: TrendingUp },
    ...(hasRole('DONOR') ? [{ key: 'donor', label: 'Donor View', icon: Compass, to: '/donor' }] : []),
    { key: 'notif', label: 'Notifications', icon: Bell, to: '/notifications', badge: unreadCount },
    { key: 'profile', label: 'Profile & Privacy', icon: User, to: '/settings' },
  ];

  const activeCampaigns = campaigns.filter((c) => c.status === 'ACTIVE');

  return (
    <DashboardShell
      roleLabel="Recipient"
      navItems={navItems}
      activeKey={tab}
      onSelect={setTab}
      headerTitle={`Welcome, ${user?.fullName || 'Recipient'}`}
    >
      {feedback.text && (
        <div className={feedback.type === 'error' ? 'notice-error' : 'notice-green'}>
          {feedback.text}
        </div>
      )}

      {/* KPI Row matching mockup */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-icon" style={{ background: '#e6f0fb', color: '#0f3a63' }}>
            <Megaphone size={22} />
          </div>
          <div className="kpi-value">{campaigns.length}</div>
          <div className="kpi-label">Total Campaigns</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon" style={{ background: '#e8f8ee', color: '#16a34a' }}>
            <CheckCircle2 size={22} />
          </div>
          <div className="kpi-value">{totalActive}</div>
          <div className="kpi-label">Active Campaigns</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon" style={{ background: '#fff5e8', color: '#f5941d' }}>
            <Clock size={22} />
          </div>
          <div className="kpi-value">{totalPending}</div>
          <div className="kpi-label">Pending Review</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon" style={{ background: '#f3e8ff', color: '#7c3aed' }}>
            <IndianRupee size={22} />
          </div>
          <div className="kpi-value">{formatINR(totalReceived)}</div>
          <div className="kpi-label">Received (Reported)</div>
        </div>
      </div>

      {/* Quick Action Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <h2 className="section-title" style={{ fontSize: 19 }}>
          {tab === 'progress' ? 'Update Received Amount (Active Campaigns)' : 'My Campaigns'}
        </h2>
        <Link to="/recipient/campaigns/new" className="btn btn-orange btn-sm">
          <PlusCircle size={15} /> Create Campaign
        </Link>
      </div>

      {loading ? (
        <div className="empty-state"><div className="spinner" /></div>
      ) : (tab === 'progress' ? activeCampaigns : campaigns).length === 0 ? (
        <div className="card empty-state">
          <Megaphone size={36} color="#94a3b8" style={{ margin: '0 auto 10px' }} />
          <h3 style={{ margin: '0 0 6px', color: 'var(--navy)' }}>
            {tab === 'progress' ? 'No active campaigns yet' : 'No campaigns created yet'}
          </h3>
          <p style={{ margin: '0 0 16px', fontSize: 14 }}>
            {tab === 'progress'
              ? 'Once an admin approves and activates your campaign, you can update received funds here.'
              : 'Launch your first fundraising request using our guided 5-step wizard.'}
          </p>
          {tab !== 'progress' && (
            <Link to="/recipient/campaigns/new" className="btn btn-navy btn-sm">
              Start a Campaign
            </Link>
          )}
        </div>
      ) : (
        <div className="card" style={{ overflow: 'hidden' }}>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Campaign</th>
                  <th>Status</th>
                  <th>Target</th>
                  <th>Received</th>
                  <th>Deadline</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {(tab === 'progress' ? activeCampaigns : campaigns).map((c) => {
                  const canEdit = ['DRAFT', 'CHANGES_REQUESTED', 'APPROVED', 'ACTIVE'].includes(c.status);
                  const canSubmit = ['DRAFT', 'CHANGES_REQUESTED'].includes(c.status);
                  const canPublish = c.status === 'APPROVED';
                  const canCancel = ['DRAFT', 'PENDING_REVIEW', 'UNDER_REVIEW', 'CHANGES_REQUESTED', 'APPROVED', 'ACTIVE'].includes(c.status);
                  const canProgress = c.status === 'ACTIVE';

                  return (
                    <tr key={c.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                          <img
                            src={getCategoryFallbackImage(c.categoryName)}
                            alt=""
                            style={{ width: 56, height: 42, objectFit: 'cover', borderRadius: 8, flexShrink: 0 }}
                          />
                          <div>
                            <div style={{ fontWeight: 700, color: 'var(--navy)' }}>{c.title}</div>
                            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                              {c.uniqueRef} · {c.categoryName}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td><StatusBadge status={c.status} /></td>
                      <td><strong>{formatINR(c.targetAmount)}</strong></td>
                      <td style={{ color: 'var(--green-dark)', fontWeight: 700 }}>
                        {formatINR(c.reportedReceivedAmount)}
                      </td>
                      <td style={{ color: 'var(--text-secondary)' }}>{formatDate(c.deadline)}</td>
                      <td>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                          <Link to={`/campaigns/${c.id}`} className="btn btn-outline btn-sm btn-rect">
                            View
                          </Link>
                          {canEdit && (
                            <button
                              type="button"
                              className="btn btn-outline btn-sm btn-rect"
                              onClick={() => navigate(`/recipient/campaigns/${c.id}/edit`)}
                            >
                              <Edit3 size={13} /> Edit
                            </button>
                          )}
                          {canSubmit && (
                            <button
                              type="button"
                              className="btn btn-navy btn-sm btn-rect"
                              onClick={() =>
                                runAction(() => campaignApi.submit(c.id), `Submitted ${c.uniqueRef} for Admin review.`)
                              }
                            >
                              <Send size={13} /> Submit
                            </button>
                          )}
                          {canPublish && (
                            <button
                              type="button"
                              className="btn btn-success btn-sm btn-rect"
                              onClick={() =>
                                runAction(() => campaignApi.publish(c.id), `Published ${c.uniqueRef} — now ACTIVE!`)
                              }
                            >
                              <Rocket size={13} /> Publish
                            </button>
                          )}
                          {canProgress && (
                            <button
                              type="button"
                              className="btn btn-orange btn-sm btn-rect"
                              onClick={() => {
                                setProgressTarget(c);
                                setProgressForm({ amount: '', mode: 'INCREMENT', note: '' });
                              }}
                            >
                              <TrendingUp size={13} /> Update ₹
                            </button>
                          )}
                          {canCancel && (
                            <button
                              type="button"
                              className="btn btn-danger btn-sm btn-rect"
                              onClick={() => {
                                if (window.confirm(`Cancel campaign "${c.title}"? This hides it from supporters.`)) {
                                  runAction(() => campaignApi.cancel(c.id), `Cancelled ${c.uniqueRef}.`);
                                }
                              }}
                            >
                              <XCircle size={13} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Privacy reminder */}
      <div className="notice-info">
        <Shield size={17} style={{ flexShrink: 0, marginTop: 2 }} />
        <span>
          Major edits to an <strong>Approved</strong> or <strong>Active</strong> campaign
          (category, purpose, target amount, deadline, contact or bank details) automatically move it
          back to <strong>Pending Review</strong> until an Admin re-verifies it.
        </span>
      </div>

      {/* Update Received Amount Modal */}
      {progressTarget && (
        <Modal
          title={`Update Received Amount — ${progressTarget.title}`}
          onClose={() => setProgressTarget(null)}
        >
          <div style={{ marginBottom: 14, fontSize: 13.5, color: 'var(--text-secondary)' }}>
            Current Reported Received: <strong>{formatINR(progressTarget.reportedReceivedAmount)}</strong> · Target:{' '}
            <strong>{formatINR(progressTarget.targetAmount)}</strong>
          </div>
          <form onSubmit={handleProgressSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="form-group">
              <label className="form-label">Update Mode</label>
              <select
                className="form-select"
                value={progressForm.mode}
                onChange={(e) => setProgressForm((f) => ({ ...f, mode: e.target.value }))}
              >
                <option value="INCREMENT">Add to current received amount (INCREMENT)</option>
                <option value="SET_TOTAL">Set new cumulative total (SET_TOTAL)</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Amount (INR) <span className="req">*</span></label>
              <input
                type="number"
                min="0.01"
                step="0.01"
                className="form-input"
                placeholder="e.g. 5000"
                value={progressForm.amount}
                onChange={(e) => setProgressForm((f) => ({ ...f, amount: e.target.value }))}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Note (Optional)</label>
              <textarea
                rows={3}
                maxLength={500}
                className="form-textarea"
                placeholder="e.g. Confirmed direct bank transfer"
                value={progressForm.note}
                onChange={(e) => setProgressForm((f) => ({ ...f, note: e.target.value }))}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button type="button" className="btn btn-outline btn-rect" onClick={() => setProgressTarget(null)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-navy btn-rect" disabled={savingProgress}>
                {savingProgress ? 'Updating...' : 'Save Progress'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </DashboardShell>
  );
}
