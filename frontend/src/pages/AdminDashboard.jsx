import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Megaphone,
  ShieldCheck,
  Tags,
  Flag,
  Activity,
  FileText,
  Bell,
  Plus,
} from 'lucide-react';
import { DashboardShell } from '../components/DashboardShell';
import { KpiStatCard } from '../components/KpiStatCard';
import { StatusBadge } from '../components/Badges';
import { Modal, PrivateDocViewerModal } from '../components/Modal';
import { useAuth } from '../context/AuthContext';
import { adminApi, campaignApi, categoryApi } from '../api/services';
import { getApiError } from '../api/client';
import { formatDate, formatINR, timeAgo } from '../utils/format';

const DONUT_COLORS = ['#12382D', '#E88727', '#258653', '#7A9A78', '#D69A32', '#C64D43'];

function DonutChart({ segments }) {
  const sum = segments.reduce((s, x) => s + x.value, 0);
  const total = sum || 1;
  let offset = 0;
  const r = 64;
  const c = 2 * Math.PI * r;

  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 28, flexWrap: 'wrap' }}>
      <svg width="168" height="168" viewBox="0 0 168 168">
        <circle cx="84" cy="84" r={r} fill="none" stroke="#ECE5D8" strokeWidth="26" />
        {sum > 0 &&
          segments.map((seg, i) => {
            const pct = seg.value / total;
            const dash = pct * c;
            const currentOffset = offset;
            offset += dash;
            return (
              <circle
                key={seg.label}
                cx="84"
                cy="84"
                r={r}
                fill="none"
                stroke={DONUT_COLORS[i % DONUT_COLORS.length]}
                strokeWidth="26"
                strokeDasharray={`${dash} ${c - dash}`}
                strokeDashoffset={-currentOffset}
                transform="rotate(-90 84 84)"
              />
            );
          })}
        <text x="84" y="80" textAnchor="middle" fontSize="22" fontWeight="700" fill="#12382D">
          {sum}
        </text>
        <text x="84" y="98" textAnchor="middle" fontSize="11" fill="#77766E">
          {sum === 0 ? 'No campaigns' : 'Total'}
        </text>
      </svg>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, minWidth: 140 }}>
        {segments.map((seg, i) => (
          <div key={seg.label} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, fontSize: 13 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <span
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: '50%',
                  background: DONUT_COLORS[i % DONUT_COLORS.length],
                }}
              />
              <span style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>{seg.label}</span>
            </span>
            <strong style={{ color: 'var(--navy)' }}>
              {sum === 0 ? '0%' : `${Math.round((seg.value / total) * 100)}%`}
            </strong>
          </div>
        ))}
      </div>
    </div>
  );
}

function PaginationBar({ pageMeta, onPageChange }) {
  if (!pageMeta || pageMeta.totalPages <= 1) return null;
  return (
    <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 10, marginTop: 16 }}>
      <button
        type="button"
        className="btn btn-outline btn-sm btn-rect"
        disabled={pageMeta.number <= 0}
        onClick={() => onPageChange(pageMeta.number - 1)}
      >
        Previous
      </button>
      <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
        Page {pageMeta.number + 1} of {pageMeta.totalPages} ({pageMeta.totalElements} total)
      </span>
      <button
        type="button"
        className="btn btn-outline btn-sm btn-rect"
        disabled={pageMeta.number + 1 >= pageMeta.totalPages}
        onClick={() => onPageChange(pageMeta.number + 1)}
      >
        Next
      </button>
    </div>
  );
}

function StatusBarChart({ byStatus = {} }) {
  const bars = [
    { label: 'Draft', key: 'DRAFT', color: '#8E8A7E' },
    { label: 'Pending', key: 'PENDING_REVIEW', color: '#D69A32' },
    { label: 'Active', key: 'ACTIVE', color: '#258653' },
    { label: 'Completed', key: 'COMPLETED', color: '#12382D' },
  ];
  const maxVal = Math.max(1, ...bars.map((b) => byStatus[b.key] || 0));

  return (
    <div className="status-bar-grid">
      {bars.map((b) => {
        const val = byStatus[b.key] || 0;
        const h = Math.max(10, Math.round((val / maxVal) * 120));
        return (
          <div key={b.key} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--navy)' }}>{val}</span>
            <div style={{ width: 42, height: h, background: b.color, borderRadius: '8px 8px 0 0', transition: 'height 0.3s ease' }} />
            <span style={{ fontSize: 12, color: 'var(--text-secondary)', fontWeight: 500 }}>{b.label}</span>
          </div>
        );
      })}
    </div>
  );
}

export function AdminDashboard() {
  const { user, unreadCount } = useAuth();
  const location = useLocation();
  const [tab, setTab] = useState(location.state?.tab || 'dashboard');
  const [stats, setStats] = useState(null);
  const [campaigns, setCampaigns] = useState([]);
  const [campStatusFilter, setCampStatusFilter] = useState('');
  const [campPage, setCampPage] = useState(0);
  const [campMeta, setCampMeta] = useState({ number: 0, totalPages: 0, totalElements: 0 });
  const [users, setUsers] = useState([]);
  const [userQuery, setUserQuery] = useState('');
  const [appliedUserQuery, setAppliedUserQuery] = useState('');
  const [userPage, setUserPage] = useState(0);
  const [userMeta, setUserMeta] = useState({ number: 0, totalPages: 0, totalElements: 0 });
  const [categories, setCategories] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [compPage, setCompPage] = useState(0);
  const [compMeta, setCompMeta] = useState({ number: 0, totalPages: 0, totalElements: 0 });
  const [auditLogs, setAuditLogs] = useState([]);
  const [auditPage, setAuditPage] = useState(0);
  const [auditMeta, setAuditMeta] = useState({ number: 0, totalPages: 0, totalElements: 0 });
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  // Review Modal
  const [reviewDetail, setReviewDetail] = useState(null);
  const [decisionForm, setDecisionForm] = useState({
    action: 'APPROVE',
    remarks: '',
    autoActivate: true,
    verifiedIdentity: false,
  });
  const [viewingDoc, setViewingDoc] = useState(null);

  // Complaint Modal
  const [complaintTarget, setComplaintTarget] = useState(null);
  const [complaintForm, setComplaintForm] = useState({ status: 'INVESTIGATING', adminNotes: '', suspendCampaign: false });

  // Category Form
  const [catForm, setCatForm] = useState({ id: null, name: '', description: '', active: true });

  const flash = (type, text) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback({ type: '', text: '' }), 4500);
  };

  const loadAllForDashboard = async () => {
    setLoading(true);
    try {
      const [s, camps, usrs, cats, comps, logs] = await Promise.all([
        adminApi.stats(),
        adminApi.listCampaigns({ status: campStatusFilter || undefined, page: campPage, size: 20 }),
        adminApi.listUsers({ q: appliedUserQuery || undefined, page: userPage, size: 20 }),
        categoryApi.listAllAdmin(),
        adminApi.listComplaints({ page: compPage, size: 20 }),
        adminApi.auditLogs({ page: auditPage, size: 25 }),
      ]);
      const safeCamps = Array.isArray(camps?.content) ? camps.content : [];
      const safeUsers = Array.isArray(usrs?.content) ? usrs.content : [];
      const safeCats = Array.isArray(cats) ? cats : [];
      const safeComps = Array.isArray(comps?.content) ? comps.content : [];
      const safeLogs = Array.isArray(logs?.content) ? logs.content : [];
      setStats(s && typeof s === 'object' ? s : null);
      setCampaigns(safeCamps);
      setCampMeta(camps?.page || { number: campPage, totalPages: 1, totalElements: safeCamps.length });
      setUsers(safeUsers);
      setUserMeta(usrs?.page || { number: userPage, totalPages: 1, totalElements: safeUsers.length });
      setCategories(safeCats);
      setComplaints(safeComps);
      setCompMeta(comps?.page || { number: compPage, totalPages: 1, totalElements: safeComps.length });
      setAuditLogs(safeLogs);
      setAuditMeta(logs?.page || { number: auditPage, totalPages: 1, totalElements: safeLogs.length });
    } catch (err) {
      flash('error', getApiError(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAllForDashboard();
  }, [tab, campStatusFilter, campPage, appliedUserQuery, userPage, compPage, auditPage]);

  const openReview = async (campId) => {
    try {
      const detail = await campaignApi.getById(campId);
      setReviewDetail(detail);
      setDecisionForm({ action: 'APPROVE', remarks: '', autoActivate: true, verifiedIdentity: false });
    } catch (err) {
      flash('error', getApiError(err));
    }
  };

  const handleStartReview = async (campId) => {
    try {
      const updated = await adminApi.startReview(campId);
      setReviewDetail(updated);
      flash('success', `Started review for ${updated.uniqueRef}.`);
      loadAllForDashboard();
    } catch (err) {
      flash('error', getApiError(err));
    }
  };

  const handleDecision = async (e) => {
    e.preventDefault();
    if (!reviewDetail) return;
    if (['APPROVE', 'REQUEST_CHANGES', 'REJECT'].includes(decisionForm.action) && !decisionForm.remarks.trim()) {
      flash('error', 'Admin verification remarks are required when approving, requesting changes, or rejecting.');
      return;
    }
    if (decisionForm.action === 'APPROVE' && !decisionForm.verifiedIdentity) {
      flash('error', 'Confirm that you inspected the Recipient Identity & supporting proof before approving.');
      return;
    }
    try {
      await adminApi.decide(reviewDetail.id, {
        action: decisionForm.action,
        remarks: decisionForm.remarks.trim() || undefined,
        autoActivate: decisionForm.action === 'APPROVE' ? decisionForm.autoActivate : undefined,
      });
      setReviewDetail(null);
      flash('success', `Decision ${decisionForm.action} applied successfully.`);
      loadAllForDashboard();
    } catch (err) {
      flash('error', getApiError(err));
    }
  };

  const handleComplaintResolve = async (e) => {
    e.preventDefault();
    if (!complaintTarget) return;
    try {
      await adminApi.resolveComplaint(complaintTarget.id, {
        status: complaintForm.status,
        adminNotes: complaintForm.adminNotes.trim() || undefined,
        suspendCampaign: complaintForm.suspendCampaign,
      });
      setComplaintTarget(null);
      flash('success', 'Complaint updated.');
      loadAllForDashboard();
    } catch (err) {
      flash('error', getApiError(err));
    }
  };

  const handleUserStatus = async (u, nextStatus) => {
    try {
      await adminApi.updateUserStatus(u.id, nextStatus);
      flash('success', `Updated ${u.fullName} status to ${nextStatus}.`);
      loadAllForDashboard();
    } catch (err) {
      flash('error', getApiError(err));
    }
  };

  const handleSaveCategory = async (e) => {
    e.preventDefault();
    if (!catForm.name.trim()) return;
    try {
      if (catForm.id) {
        await categoryApi.update(catForm.id, {
          name: catForm.name.trim(),
          description: catForm.description.trim() || null,
          active: catForm.active,
        });
        flash('success', 'Category updated.');
      } else {
        await categoryApi.create({
          name: catForm.name.trim(),
          description: catForm.description.trim() || null,
          active: catForm.active,
        });
        flash('success', 'Category created.');
      }
      setCatForm({ id: null, name: '', description: '', active: true });
      loadAllForDashboard();
    } catch (err) {
      flash('error', getApiError(err));
    }
  };

  // Compute category counts from loaded campaigns for Donut Chart
  const catCounts = {};
  campaigns.forEach((c) => {
    catCounts[c.categoryName] = (catCounts[c.categoryName] || 0) + 1;
  });
  const donutSegments =
    Object.keys(catCounts).length > 0
      ? Object.entries(catCounts).map(([label, value]) => ({ label, value }))
      : categories.map((cat) => ({ label: cat.name, value: 0 }));

  const donorCount = stats?.totalDonors ?? users.filter((u) => u.roles?.includes('DONOR')).length;
  const recipientCount = stats?.totalRecipients ?? users.filter((u) => u.roles?.includes('RECIPIENT')).length;

  const navItems = [
    { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { key: 'users', label: 'User Management', icon: Users },
    { key: 'campaigns', label: 'Campaign Management', icon: Megaphone },
    {
      key: 'verify',
      label: 'Verification Requests',
      icon: ShieldCheck,
      badge: (stats?.campaignsByStatus?.PENDING_REVIEW || 0) + (stats?.campaignsByStatus?.UNDER_REVIEW || 0),
    },
    { key: 'categories', label: 'Campaign Categories', icon: Tags },
    { key: 'complaints', label: 'Complaints', icon: Flag, badge: stats?.openComplaints || 0 },
    { key: 'audit', label: 'Audit Logs', icon: Activity },
    { key: 'notif', label: 'Notifications', icon: Bell, to: '/notifications', badge: unreadCount },
  ];

  const filteredCampaigns =
    tab === 'verify'
      ? campaigns.filter((c) => ['PENDING_REVIEW', 'UNDER_REVIEW', 'SUSPENDED'].includes(c.status))
      : campaigns;

  return (
    <DashboardShell
      roleLabel="Admin"
      navItems={navItems}
      activeKey={tab}
      onSelect={setTab}
      headerTitle="Admin Panel"
    >
      {feedback.text && (
        <div className={feedback.type === 'error' ? 'notice-error' : 'notice-green'}>
          {feedback.text}
        </div>
      )}

      {/* Dashboard Overview matching mockup */}
      {tab === 'dashboard' && (
        <>
          <div className="kpi-grid">
            <KpiStatCard
              icon={Users}
              value={stats?.totalUsers ?? '—'}
              label="Total Users"
              tone="sage"
              fillIcon
              badge="Accounts"
              series={[0, Number(stats?.totalUsers || 0)]}
            />
            <KpiStatCard
              icon={Users}
              value={donorCount}
              label="Donors"
              tone="green"
              fillIcon
              badge="Role Active"
              series={[0, Number(donorCount || 0)]}
            />
            <KpiStatCard
              icon={Users}
              value={recipientCount}
              label="Recipients"
              tone="orange"
              fillIcon
              badge="Fundraisers"
              series={[0, Number(recipientCount || 0)]}
            />
            <KpiStatCard
              icon={Megaphone}
              value={stats?.totalCampaigns ?? '—'}
              label="Campaigns"
              tone="sand"
              badge="Total Listed"
            />
          </div>

          <div className="form-grid-2">
            <div className="card card-padded">
              <h3 className="section-title-accent" style={{ margin: '0 0 18px', fontSize: 16.5, color: 'var(--forest)' }}>
                Campaign Categories
              </h3>
              <DonutChart segments={donutSegments} />
            </div>
            <div className="card card-padded">
              <h3 className="section-title-accent" style={{ margin: '0 0 18px', fontSize: 16.5, color: 'var(--forest)' }}>
                Campaign Status
              </h3>
              <StatusBarChart byStatus={stats?.campaignsByStatus} />
            </div>
          </div>

          <div className="form-grid-2">
            <div className="card card-padded">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <h3 style={{ margin: 0, fontSize: 16, color: 'var(--navy)' }}>Recent Campaigns</h3>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setTab('campaigns')}>
                  View All →
                </button>
              </div>
              {campaigns.slice(0, 4).map((c) => (
                <div
                  key={c.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '10px 0',
                    borderBottom: '1px solid var(--border)',
                    fontSize: 13.5,
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600, color: 'var(--navy)' }}>{c.title}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{c.recipientName}</div>
                  </div>
                  <StatusBadge status={c.status} />
                </div>
              ))}
            </div>
            <div className="card card-padded">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <h3 style={{ margin: 0, fontSize: 16, color: 'var(--navy)' }}>Open Complaints</h3>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setTab('complaints')}>
                  View All →
                </button>
              </div>
              {complaints.slice(0, 4).length === 0 ? (
                <p style={{ margin: 0, fontSize: 13.5, color: 'var(--text-secondary)' }}>No complaints filed.</p>
              ) : (
                complaints.slice(0, 4).map((comp) => (
                  <div
                    key={comp.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '10px 0',
                      borderBottom: '1px solid var(--border)',
                      fontSize: 13.5,
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 600, color: 'var(--navy)' }}>{comp.reason}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{comp.campaignRef}</div>
                    </div>
                    <span className={`badge ${comp.status === 'OPEN' ? 'badge-danger' : 'badge-muted'}`}>
                      {comp.status}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </>
      )}

      {/* Campaign Management / Verification Queue */}
      {(tab === 'campaigns' || tab === 'verify') && (
        <div className="card card-padded">
          <div className="section-header">
            <h2 className="section-title section-title-accent" style={{ fontSize: 19 }}>
              {tab === 'verify' ? 'Verification Requests Queue' : 'All Campaigns'}
            </h2>
            {tab === 'campaigns' && (
              <select
                className="form-select"
                style={{ width: 'auto', minWidth: 180 }}
                value={campStatusFilter}
                onChange={(e) => {
                  setCampStatusFilter(e.target.value);
                  setCampPage(0);
                }}
              >
                <option value="">All Statuses</option>
                {[
                  'DRAFT', 'PENDING_REVIEW', 'UNDER_REVIEW', 'CHANGES_REQUESTED',
                  'APPROVED', 'ACTIVE', 'COMPLETED', 'EXPIRED', 'REJECTED', 'SUSPENDED', 'CANCELLED',
                ].map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            )}
          </div>

          {loading ? (
            <div className="empty-state"><div className="spinner" /></div>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Ref</th>
                    <th>Title</th>
                    <th>Recipient</th>
                    <th>Category</th>
                    <th>Target</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCampaigns.map((c) => (
                    <tr key={c.id}>
                      <td><strong>{c.uniqueRef}</strong></td>
                      <td style={{ fontWeight: 600, color: 'var(--navy)' }}>{c.title}</td>
                      <td>{c.recipientName}</td>
                      <td>{c.categoryName}</td>
                      <td>{formatINR(c.targetAmount)}</td>
                      <td><StatusBadge status={c.status} /></td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-navy btn-sm btn-rect"
                          onClick={() => openReview(c.id)}
                        >
                          Review
                        </button>
                      </td>
                    </tr>
                  ))}
                  {filteredCampaigns.length === 0 && (
                    <tr><td colSpan={7} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No campaigns found.</td></tr>
                  )}
                </tbody>
              </table>
              {tab === 'campaigns' && (
                <PaginationBar pageMeta={campMeta} onPageChange={setCampPage} />
              )}
            </div>
          )}
        </div>
      )}

      {/* User Management */}
      {tab === 'users' && (
        <div className="card card-padded">
          <div className="section-header">
            <h2 className="section-title section-title-accent" style={{ fontSize: 19 }}>User Management</h2>
            <form
              style={{ display: 'flex', gap: 8 }}
              onSubmit={(e) => {
                e.preventDefault();
                setUserPage(0);
                setAppliedUserQuery(userQuery.trim());
              }}
            >
              <input
                className="form-input"
                placeholder="Search name or email..."
                value={userQuery}
                onChange={(e) => setUserQuery(e.target.value)}
                style={{ width: 220 }}
              />
              <button type="submit" className="btn btn-navy btn-sm btn-rect">
                Search
              </button>
            </form>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Roles</th>
                  <th>Status</th>
                  <th>Joined</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => {
                  const isSelfOrAdmin = u.id === user?.id || (u.roles || []).includes('ADMIN');
                  return (
                    <tr key={u.id}>
                      <td style={{ fontWeight: 600 }}>{u.fullName}</td>
                      <td>{u.email}</td>
                      <td>
                        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                          {(u.roles || []).map((r) => (
                            <span key={r} className="badge badge-category">{r}</span>
                          ))}
                        </div>
                      </td>
                      <td>
                        <span className={`badge ${u.accountStatus === 'ACTIVE' ? 'badge-active' : 'badge-danger'}`}>
                          {u.accountStatus}
                        </span>
                      </td>
                      <td style={{ color: 'var(--text-muted)' }}>{formatDate(u.createdAt)}</td>
                      <td>
                        {isSelfOrAdmin ? (
                          <span className="badge badge-muted">
                            {u.id === user?.id ? 'You (Protected)' : 'Admin Protected'}
                          </span>
                        ) : u.accountStatus === 'ACTIVE' ? (
                          <button
                            type="button"
                            className="btn btn-danger btn-sm btn-rect"
                            onClick={() => handleUserStatus(u, 'DEACTIVATED')}
                          >
                            Deactivate
                          </button>
                        ) : u.accountStatus === 'DEACTIVATED' ? (
                          <button
                            type="button"
                            className="btn btn-success btn-sm btn-rect"
                            onClick={() => handleUserStatus(u, 'ACTIVE')}
                          >
                            Activate
                          </button>
                        ) : null}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <PaginationBar pageMeta={userMeta} onPageChange={setUserPage} />
          </div>
        </div>
      )}

      {/* Categories CRUD */}
      {tab === 'categories' && (
        <div className="form-grid-2" style={{ alignItems: 'start' }}>
          <div className="card card-padded">
            <h2 style={{ margin: '0 0 14px', fontSize: 18, color: 'var(--navy)' }}>
              {catForm.id ? 'Edit Category' : 'Add Category'}
            </h2>
            <form onSubmit={handleSaveCategory} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="form-group">
                <label className="form-label">Name <span className="req">*</span></label>
                <input
                  className="form-input"
                  value={catForm.name}
                  onChange={(e) => setCatForm((f) => ({ ...f, name: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  rows={3}
                  className="form-textarea"
                  value={catForm.description}
                  onChange={(e) => setCatForm((f) => ({ ...f, description: e.target.value }))}
                />
              </div>
              <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13.5 }}>
                <input
                  type="checkbox"
                  checked={catForm.active}
                  onChange={(e) => setCatForm((f) => ({ ...f, active: e.target.checked }))}
                />
                Active (selectable for new campaigns)
              </label>
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="submit" className="btn btn-navy btn-rect">
                  <Plus size={15} /> {catForm.id ? 'Update Category' : 'Create Category'}
                </button>
                {catForm.id && (
                  <button
                    type="button"
                    className="btn btn-outline btn-rect"
                    onClick={() => setCatForm({ id: null, name: '', description: '', active: true })}
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </div>

          <div className="card card-padded">
            <h2 style={{ margin: '0 0 14px', fontSize: 18, color: 'var(--navy)' }}>Existing Categories</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {categories.map((cat) => (
                <div
                  key={cat.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: 12,
                    border: '1px solid var(--border)',
                    borderRadius: 10,
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, color: 'var(--navy)' }}>{cat.name}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{cat.description || '—'}</div>
                  </div>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <span className={`badge ${cat.active ? 'badge-active' : 'badge-muted'}`}>
                      {cat.active ? 'Active' : 'Inactive'}
                    </span>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm btn-rect"
                      onClick={() => setCatForm({ id: cat.id, name: cat.name, description: cat.description || '', active: cat.active })}
                    >
                      Edit
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Complaints */}
      {tab === 'complaints' && (
        <div className="card card-padded">
          <h2 className="section-title section-title-accent" style={{ fontSize: 19, marginBottom: 16 }}>Complaints &amp; Reports</h2>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Campaign</th>
                  <th>Reason</th>
                  <th>Status</th>
                  <th>Reported</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {complaints.map((comp) => (
                  <tr key={comp.id}>
                    <td>#{comp.id}</td>
                    <td><strong>{comp.campaignRef}</strong><div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{comp.campaignTitle}</div></td>
                    <td><strong>{comp.reason}</strong><div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{comp.details}</div></td>
                    <td><span className={`badge ${comp.status === 'OPEN' ? 'badge-danger' : 'badge-warning'}`}>{comp.status}</span></td>
                    <td style={{ color: 'var(--text-muted)' }}>{timeAgo(comp.createdAt)}</td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-navy btn-sm btn-rect"
                        onClick={() => {
                          setComplaintTarget(comp);
                          setComplaintForm({ status: comp.status, adminNotes: comp.adminNotes || '', suspendCampaign: false });
                        }}
                      >
                        Moderate
                      </button>
                    </td>
                  </tr>
                ))}
                {complaints.length === 0 && (
                  <tr><td colSpan={6} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No complaints filed.</td></tr>
                )}
              </tbody>
            </table>
            <PaginationBar pageMeta={compMeta} onPageChange={setCompPage} />
          </div>
        </div>
      )}

      {/* Audit Logs */}
      {tab === 'audit' && (
        <div className="card card-padded">
          <h2 className="section-title section-title-accent" style={{ fontSize: 19, marginBottom: 16 }}>Immutable Audit Trail</h2>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Entity</th>
                  <th>Action</th>
                  <th>Transition</th>
                  <th>Remarks</th>
                </tr>
              </thead>
              <tbody>
                {auditLogs.map((log) => (
                  <tr key={log.id}>
                    <td style={{ color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>{timeAgo(log.createdAt)}</td>
                    <td><strong>{log.entityType} #{log.entityId}</strong></td>
                    <td><span className="badge badge-category">{log.action}</span></td>
                    <td style={{ fontSize: 12.5 }}>
                      {log.previousState || '—'} → <strong>{log.newState || '—'}</strong>
                    </td>
                    <td style={{ color: 'var(--text-secondary)' }}>{log.remarks || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <PaginationBar pageMeta={auditMeta} onPageChange={setAuditPage} />
          </div>
        </div>
      )}

      {/* Campaign Review Modal */}
      {reviewDetail && (
        <Modal title={`Review ${reviewDetail.uniqueRef} — ${reviewDetail.title}`} onClose={() => setReviewDetail(null)} wide>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 14 }}>
            <StatusBadge status={reviewDetail.status} />
            <span className="badge badge-category">{reviewDetail.categoryName}</span>
            <span className="badge badge-muted">Target: {formatINR(reviewDetail.targetAmount)}</span>
          </div>

          <p style={{ fontSize: 14, color: 'var(--text-secondary)', marginTop: 0 }}>
            <strong>Purpose:</strong> {reviewDetail.purpose}
            <br />
            {reviewDetail.description}
          </p>

          {Array.isArray(reviewDetail.fraudWarnings) && reviewDetail.fraudWarnings.length > 0 ? (
            <div className="notice-error" style={{ marginBottom: 14, flexDirection: 'column', gap: 4 }}>
              <strong>Automated Fraud &amp; Proof Warnings:</strong>
              <ul style={{ margin: '4px 0 0 18px', padding: 0 }}>
                {reviewDetail.fraudWarnings.map((w) => (
                  <li key={w}>{w}</li>
                ))}
              </ul>
            </div>
          ) : (
            <div className="notice-green" style={{ marginBottom: 14 }}>
              Automated checks passed: IDENTITY proof present and no duplicate bank/UPI/phone conflicts found.
            </div>
          )}

          {!reviewDetail.consentShareDetails && (
            <div className="notice-amber" style={{ marginBottom: 14 }}>
              <span>
                <strong>Sharing Consent is OFF:</strong> Even if you approve this campaign, Donors will see{' '}
                <strong>Details Not Shared</strong> and cannot send support until the recipient enables Contact &amp; Bank sharing consent.
              </span>
            </div>
          )}

          <div style={{ marginBottom: 16 }}>
            <h4 style={{ margin: '0 0 8px', color: 'var(--navy)' }}>Documents ({reviewDetail.documents?.length || 0})</h4>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {(reviewDetail.documents || []).map((doc) => (
                <button
                  key={doc.id}
                  type="button"
                  className="btn btn-outline btn-sm btn-rect"
                  onClick={() => setViewingDoc(doc)}
                >
                  <FileText size={14} /> {doc.docType}: {doc.fileName}
                </button>
              ))}
              {(!reviewDetail.documents || reviewDetail.documents.length === 0) && (
                <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>No documents uploaded.</span>
              )}
            </div>
          </div>

          {reviewDetail.status === 'PENDING_REVIEW' && (
            <button
              type="button"
              className="btn btn-outline btn-sm btn-rect"
              style={{ marginBottom: 16 }}
              onClick={() => handleStartReview(reviewDetail.id)}
            >
              Mark as UNDER_REVIEW
            </button>
          )}

          <form onSubmit={handleDecision} style={{ display: 'flex', flexDirection: 'column', gap: 12, borderTop: '1px solid var(--border)', paddingTop: 14 }}>
            <div className="form-group">
              <label className="form-label">Moderation Decision</label>
              <select
                className="form-select"
                value={decisionForm.action}
                onChange={(e) => setDecisionForm((f) => ({ ...f, action: e.target.value }))}
              >
                <option value="APPROVE">APPROVE</option>
                <option value="REQUEST_CHANGES">REQUEST_CHANGES (remarks required)</option>
                <option value="REJECT">REJECT (remarks required)</option>
                <option value="SUSPEND">SUSPEND</option>
                <option value="RESUME">RESUME</option>
              </select>
            </div>
            {decisionForm.action === 'APPROVE' && (
              <>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13.5, fontWeight: 600, color: 'var(--navy)' }}>
                  <input
                    type="checkbox"
                    checked={decisionForm.verifiedIdentity}
                    onChange={(e) => setDecisionForm((f) => ({ ...f, verifiedIdentity: e.target.checked }))}
                  />
                  I inspected the Recipient&apos;s IDENTITY proof and supporting documents
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13.5 }}>
                  <input
                    type="checkbox"
                    checked={decisionForm.autoActivate}
                    onChange={(e) => setDecisionForm((f) => ({ ...f, autoActivate: e.target.checked }))}
                  />
                  Auto-activate immediately (make public right away)
                </label>
              </>
            )}
            <div className="form-group">
              <label className="form-label">
                Admin Remarks {['APPROVE', 'REQUEST_CHANGES', 'REJECT'].includes(decisionForm.action) && <span className="req">*</span>}
              </label>
              <textarea
                rows={3}
                className="form-textarea"
                placeholder="Notes visible to the recipient..."
                value={decisionForm.remarks}
                onChange={(e) => setDecisionForm((f) => ({ ...f, remarks: e.target.value }))}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button type="button" className="btn btn-outline btn-rect" onClick={() => setReviewDetail(null)}>
                Close
              </button>
              <button type="submit" className="btn btn-navy btn-rect">
                Apply Decision
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Complaint Moderation Modal */}
      {complaintTarget && (
        <Modal title={`Moderate Complaint #${complaintTarget.id}`} onClose={() => setComplaintTarget(null)}>
          <form onSubmit={handleComplaintResolve} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="form-group">
              <label className="form-label">Status</label>
              <select
                className="form-select"
                value={complaintForm.status}
                onChange={(e) => setComplaintForm((f) => ({ ...f, status: e.target.value }))}
              >
                <option value="OPEN">OPEN</option>
                <option value="INVESTIGATING">INVESTIGATING</option>
                <option value="RESOLVED">RESOLVED</option>
                <option value="DISMISSED">DISMISSED</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Admin Notes</label>
              <textarea
                rows={3}
                className="form-textarea"
                value={complaintForm.adminNotes}
                onChange={(e) => setComplaintForm((f) => ({ ...f, adminNotes: e.target.value }))}
              />
            </div>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13.5, color: 'var(--red)', fontWeight: 600 }}>
              <input
                type="checkbox"
                checked={complaintForm.suspendCampaign}
                onChange={(e) => setComplaintForm((f) => ({ ...f, suspendCampaign: e.target.checked }))}
              />
              Also suspend this campaign immediately
            </label>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button type="button" className="btn btn-outline btn-rect" onClick={() => setComplaintTarget(null)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-navy btn-rect">Save Update</button>
            </div>
          </form>
        </Modal>
      )}

      {viewingDoc && <PrivateDocViewerModal doc={viewingDoc} onClose={() => setViewingDoc(null)} />}
    </DashboardShell>
  );
}
