import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  PlusCircle,
  Megaphone,
  TrendingUp,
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
  Handshake,
  HeartHandshake,
  Share2,
} from 'lucide-react';
import { DashboardShell } from '../components/DashboardShell';
import { KpiStatCard } from '../components/KpiStatCard';
import { StatusBadge } from '../components/Badges';
import { Modal } from '../components/Modal';
import { ShareCampaignModal } from '../components/ShareCampaignModal';
import { useAuth } from '../context/AuthContext';
import { campaignApi, recipientApi } from '../api/services';
import { getApiError, getDocumentUrl } from '../api/client';
import { formatDate, formatINR, getCategoryFallbackImage, timeAgo } from '../utils/format';

export function RecipientDashboard() {
  const { user, unreadCount, hasRole } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [tab, setTab] = useState(location.state?.tab || 'overview');
  const [campaigns, setCampaigns] = useState([]);
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  // Progress Modal
  const [progressTarget, setProgressTarget] = useState(null);
  const [progressForm, setProgressForm] = useState({ amount: '', mode: 'INCREMENT', note: '' });
  const [savingProgress, setSavingProgress] = useState(false);
  const [shareTarget, setShareTarget] = useState(null);
  const [submitPromptTarget, setSubmitPromptTarget] = useState(null);

  const loadMy = async () => {
    setLoading(true);
    try {
      const [list, claimList] = await Promise.all([
        campaignApi.getMy(),
        recipientApi.acknowledgements().catch(() => []),
      ]);
      setCampaigns(Array.isArray(list) ? list : []);
      setClaims(Array.isArray(claimList) ? claimList : []);
    } catch (err) {
      setFeedback({ type: 'error', text: getApiError(err) });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (location.state?.tab) setTab(location.state.tab);
  }, [location.state]);

  useEffect(() => {
    loadMy();
  }, []);

  const handleVerifyClaim = async (claim, confirmReceived) => {
    const promptMsg = confirmReceived
      ? `Confirm that you received ${formatINR(claim.amount)} (${claim.uniqueRef}) in your bank account? This will mark it Verified and add it to Reported Received.`
      : `Mark ${formatINR(claim.amount)} (${claim.uniqueRef}) as NOT received and remove this unverified claim?`;
    if (!window.confirm(promptMsg)) return;
    setFeedback({ type: '', text: '' });
    try {
      const res = await campaignApi.verifyAcknowledgement(claim.campaignId, claim.id, confirmReceived);
      setFeedback({ type: 'success', text: res.message });
      loadMy();
    } catch (err) {
      setFeedback({ type: 'error', text: getApiError(err) });
    }
  };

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
  const pendingClaims = claims.filter((cl) => !cl.verified);

  const isDonorToo = hasRole('DONOR');

  const navItems = [
    isDonorToo
      ? { key: 'overview', label: 'Overview', icon: LayoutDashboard, to: '/donor', state: { tab: 'overview' } }
      : { key: 'overview', label: 'Overview', icon: LayoutDashboard },
    ...(isDonorToo
      ? [
          { key: 'explore', label: 'Explore Campaigns', icon: Compass, to: '/donor', state: { tab: 'explore' } },
          { key: 'history', label: 'My Support History', icon: HeartHandshake, to: '/donor', state: { tab: 'history' } },
        ]
      : []),
    { key: 'create', label: 'Create Campaign', icon: PlusCircle, to: '/recipient/campaigns/new' },
    { key: 'campaigns', label: 'My Campaigns', icon: Megaphone, badge: campaigns.length },
    { key: 'claims', label: 'Confirm Donor Claims', icon: Handshake, badge: pendingClaims.length },
    { key: 'progress', label: 'Update Received Amount', icon: TrendingUp },
    { key: 'notif', label: 'Notifications', icon: Bell, to: '/notifications', badge: unreadCount },
    { key: 'profile', label: 'Profile & Privacy', icon: User, to: '/settings' },
  ];

  const activeCampaigns = campaigns.filter((c) => c.status === 'ACTIVE');

  return (
    <DashboardShell
      roleLabel={isDonorToo ? 'Donor & Recipient' : 'Recipient'}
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

      {/* KPI Row */}
      <div className="kpi-grid">
        <KpiStatCard
          icon={Megaphone}
          value={campaigns.length}
          label="Total Campaigns"
          tone="sage"
          fillIcon
          badge="Created"
          series={
            campaigns.length >= 2
              ? campaigns.slice(0, 8).map((c) => Number(c.targetAmount || 1))
              : [0, campaigns.length]
          }
        />
        <KpiStatCard
          icon={CheckCircle2}
          value={totalActive}
          label="Active Campaigns"
          tone="green"
          badge={totalActive > 0 ? 'Live' : 'Pending'}
          series={
            activeCampaigns.length >= 2
              ? activeCampaigns.slice(0, 8).map((c) => Number(c.reportedReceivedAmount || 1))
              : [0, totalActive]
          }
        />
        <KpiStatCard
          icon={Clock}
          value={totalPending}
          label="Pending Review"
          tone="orange"
          badge={totalPending > 0 ? 'In Queue' : 'Cleared'}
          series={[0, totalPending]}
        />
        <KpiStatCard
          icon={IndianRupee}
          value={formatINR(totalReceived)}
          label="Received Funds"
          tone="sand"
          badge="Reported"
        />
      </div>

      {/* Pending Donor Claims Banner on Overview */}
      {tab !== 'claims' && pendingClaims.length > 0 && (
        <div
          className="notice-amber"
          style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}
        >
          <span>
            You have <strong>{pendingClaims.length} unverified donor support claim(s)</strong> awaiting
            confirmation after you check your external bank account.
          </span>
          <button type="button" className="btn btn-navy btn-sm btn-rect" onClick={() => setTab('claims')}>
            Review &amp; Confirm Claims
          </button>
        </div>
      )}

      {/* Donor Support Claims Confirmation Tab */}
      {tab === 'claims' ? (
        <div className="card card-padded">
          <div className="section-header" style={{ marginBottom: 14, flexWrap: 'wrap' }}>
            <div>
              <h2 className="section-title section-title-accent" style={{ fontSize: 19 }}>
                Donor Support Claims (Off-Platform)
              </h2>
              <p style={{ margin: '6px 0 0', fontSize: 13.5, color: 'var(--text-secondary)' }}>
                Check your external bank statement first. Click <strong>Confirm Received</strong> only if
                the money actually arrived in your account.
              </p>
            </div>
            <span className="badge badge-muted">Donor Name Shown · Contact Protected</span>
          </div>

          {claims.length === 0 ? (
            <div className="empty-state">
              <Handshake size={34} color="var(--text-muted)" style={{ margin: '0 auto 10px' }} />
              <p style={{ margin: 0 }}>No donor support claims recorded on your campaigns yet.</p>
            </div>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Claim Ref</th>
                    <th>Campaign</th>
                    <th>Supporter</th>
                    <th>Amount</th>
                    <th>Transfer Note</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {claims.map((cl) => (
                    <tr key={cl.id}>
                      <td>
                        <strong>{cl.uniqueRef}</strong>
                        <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{timeAgo(cl.createdAt)}</div>
                      </td>
                      <td>
                        <Link to={`/campaigns/${cl.campaignId}`} style={{ fontWeight: 600, color: 'var(--forest)' }}>
                          {cl.campaignTitle}
                        </Link>
                        <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{cl.campaignRef}</div>
                      </td>
                      <td>{cl.supporterLabel}</td>
                      <td><strong>{formatINR(cl.amount)}</strong></td>
                      <td style={{ color: 'var(--text-secondary)' }}>{cl.acknowledgementNote || '—'}</td>
                      <td>
                        <span className={`badge ${cl.verified ? 'badge-active' : 'badge-warning'}`}>
                          {cl.verified ? 'Verified' : 'Unverified'}
                        </span>
                      </td>
                      <td>
                        {!cl.verified && cl.campaignStatus === 'ACTIVE' ? (
                          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                            <button
                              type="button"
                              className="btn btn-success btn-sm btn-rect"
                              onClick={() => handleVerifyClaim(cl, true)}
                            >
                              Confirm Received
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm btn-rect"
                              onClick={() => handleVerifyClaim(cl, false)}
                            >
                              Not Received
                            </button>
                          </div>
                        ) : cl.verified ? (
                          <span style={{ fontSize: 12.5, color: 'var(--green-dark)', fontWeight: 600 }}>Confirmed</span>
                        ) : (
                          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Campaign {cl.campaignStatus}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <>
          {/* Quick Action Bar */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <h2 className="section-title section-title-accent" style={{ fontSize: 19 }}>
              {tab === 'progress' ? 'Update Received Amount (Active Campaigns)' : 'My Campaigns'}
            </h2>
            <Link to="/recipient/campaigns/new" className="btn btn-navy btn-sm btn-rect">
              <PlusCircle size={15} /> Create Campaign
            </Link>
          </div>

          {loading ? (
            <div className="empty-state"><div className="spinner" /></div>
          ) : (tab === 'progress' ? activeCampaigns : campaigns).length === 0 ? (
            <div className="card empty-state">
              <Megaphone size={36} color="var(--text-muted)" style={{ margin: '0 auto 10px' }} />
              <h3 style={{ margin: '0 0 6px', color: 'var(--forest)' }}>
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
                                src={
                                  c.imageDocId && ['ACTIVE', 'COMPLETED', 'EXPIRED'].includes(c.status)
                                    ? getDocumentUrl(c.imageDocId)
                                    : getCategoryFallbackImage(c.categoryName)
                                }
                                alt=""
                                onError={(e) => {
                                  e.currentTarget.src = getCategoryFallbackImage(c.categoryName);
                                }}
                                style={{ width: 56, height: 42, objectFit: 'cover', borderRadius: 8, flexShrink: 0, border: '1px solid var(--border)' }}
                              />
                              <div>
                                <div style={{ fontWeight: 700, color: 'var(--forest)' }}>{c.title}</div>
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
                                  onClick={() => {
                                    if (!c.publicShareEnabled) {
                                      setSubmitPromptTarget(c);
                                    } else {
                                      runAction(() => campaignApi.submit(c.id), `Submitted ${c.uniqueRef} for Admin review.`);
                                    }
                                  }}
                                >
                                  <Send size={13} /> Submit
                                </button>
                              )}
                              {c.publicShareEnabled && !['REJECTED', 'CANCELLED'].includes(c.status) && (
                                <button
                                  type="button"
                                  className="btn btn-outline btn-sm btn-rect"
                                  onClick={() => setShareTarget(c)}
                                >
                                  <Share2 size={13} /> Share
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
        </>
      )}

      {/* Privacy reminder */}
      <div className="notice-info">
        <Shield size={17} style={{ flexShrink: 0, marginTop: 2, color: 'var(--forest)' }} />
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

      {submitPromptTarget && (
        <Modal title="Add Public Share Link?" onClose={() => setSubmitPromptTarget(null)}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <p style={{ margin: 0, fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.55 }}>
              Do you want to add a <strong>Public Share Link</strong> to{' '}
              <strong>{submitPromptTarget.title}</strong>?
              <br />
              If you click <strong>OK, Add Public Link</strong>, a Share button will appear in this campaign
              section so anyone can generate and open the public link to view this campaign.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-outline btn-rect"
                onClick={() => {
                  const target = submitPromptTarget;
                  setSubmitPromptTarget(null);
                  runAction(() => campaignApi.submit(target.id), `Submitted ${target.uniqueRef} for Admin review.`);
                }}
              >
                Skip (No Public Link)
              </button>
              <button
                type="button"
                className="btn btn-navy btn-rect"
                onClick={() => {
                  const target = submitPromptTarget;
                  setSubmitPromptTarget(null);
                  runAction(async () => {
                    await campaignApi.updatePublicShare(target.id, true);
                    await campaignApi.submit(target.id);
                  }, `Enabled public link & submitted ${target.uniqueRef} for Admin review.`);
                }}
              >
                <Share2 size={15} /> OK, Add Public Link
              </button>
            </div>
          </div>
        </Modal>
      )}

      {shareTarget && <ShareCampaignModal campaign={shareTarget} onClose={() => setShareTarget(null)} />}
    </DashboardShell>
  );
}
