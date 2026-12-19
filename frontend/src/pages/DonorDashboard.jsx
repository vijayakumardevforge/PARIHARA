import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Compass,
  HeartHandshake,
  Bell,
  User,
  CheckCircle2,
  Megaphone,
  Heart,
  ArrowRight,
  Search,
} from 'lucide-react';
import { DashboardShell } from '../components/DashboardShell';
import { CampaignCard } from '../components/CampaignCard';
import { StatusBadge } from '../components/Badges';
import { useAuth } from '../context/AuthContext';
import { campaignApi, categoryApi, donorApi } from '../api/services';
import { formatDate, formatINR } from '../utils/format';

export function DonorDashboard() {
  const { user, unreadCount, hasRole } = useAuth();
  const [tab, setTab] = useState('overview');
  const [campaigns, setCampaigns] = useState([]);
  const [categories, setCategories] = useState([]);
  const [supported, setSupported] = useState([]);
  const [categoryId, setCategoryId] = useState('');
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    categoryApi.listActive().then(setCategories).catch(() => {});
  }, []);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    Promise.all([
      campaignApi.searchPublic({ status: 'ACTIVE', categoryId: categoryId || undefined, q: q || undefined, size: 12 }),
      donorApi.supportedCampaigns().catch(() => []),
    ])
      .then(([campRes, supRes]) => {
        if (!mounted) return;
        setCampaigns(campRes.content || []);
        setSupported(supRes || []);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [categoryId, q]);

  const distinctSupported = new Set(supported.map((s) => s.campaignId)).size;

  const navItems = [
    { key: 'overview', label: 'Overview', icon: LayoutDashboard },
    { key: 'explore', label: 'Explore Campaigns', icon: Compass },
    { key: 'history', label: 'My Support History', icon: HeartHandshake },
    ...(hasRole('RECIPIENT') ? [{ key: 'rec', label: 'Recipient View', icon: Megaphone, to: '/recipient' }] : []),
    { key: 'notif', label: 'Notifications', icon: Bell, to: '/notifications', badge: unreadCount },
    { key: 'profile', label: 'Profile', icon: User, to: '/settings' },
  ];

  return (
    <DashboardShell
      roleLabel="Donor"
      navItems={navItems}
      activeKey={tab}
      onSelect={setTab}
      headerTitle={`Welcome, ${user?.fullName || 'Supporter'}`}
    >
      {/* KPI Cards matching mockup */}
      {(tab === 'overview' || tab === 'history') && (
        <div className="kpi-grid">
          <div className="kpi-card">
            <div className="kpi-icon" style={{ background: '#e6f0fb', color: '#0f3a63' }}>
              <Megaphone size={22} />
            </div>
            <div className="kpi-value">{campaigns.length}</div>
            <div className="kpi-label">Campaigns Available</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-icon" style={{ background: '#e8f8ee', color: '#16a34a' }}>
              <CheckCircle2 size={22} />
            </div>
            <div className="kpi-value">{distinctSupported}</div>
            <div className="kpi-label">Campaigns Supported</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-icon" style={{ background: '#f3e8ff', color: '#7c3aed' }}>
              <Heart size={22} />
            </div>
            <div className="kpi-value">{supported.length}</div>
            <div className="kpi-label">Support Records</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-icon" style={{ background: '#fff5e8', color: '#f5941d' }}>
              <Bell size={22} />
            </div>
            <div className="kpi-value">{unreadCount}</div>
            <div className="kpi-label">Notifications</div>
          </div>
        </div>
      )}

      {/* Explore Campaigns Section */}
      {(tab === 'overview' || tab === 'explore') && (
        <section>
          <div className="section-header">
            <h2 className="section-title" style={{ fontSize: 19 }}>Explore Campaigns</h2>
            {tab === 'overview' && (
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setTab('explore')}>
                View All <ArrowRight size={14} />
              </button>
            )}
          </div>

          <div
            className="card"
            style={{ padding: 14, marginBottom: 18, display: 'flex', flexWrap: 'wrap', gap: 10 }}
          >
            <div className="input-wrap" style={{ flex: '1 1 240px' }}>
              <span className="input-icon">
                <Search size={16} />
              </span>
              <input
                className="form-input has-icon"
                placeholder="Search active campaigns..."
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </div>
            <select
              className="form-select"
              style={{ width: 'auto', minWidth: 160 }}
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
            >
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>

          {loading ? (
            <div className="empty-state"><div className="spinner" /></div>
          ) : campaigns.length === 0 ? (
            <div className="card empty-state">
              <p style={{ margin: 0 }}>No active campaigns match your filter right now.</p>
            </div>
          ) : (
            <div className="campaign-grid">
              {(tab === 'overview' ? campaigns.slice(0, 3) : campaigns).map((camp) => (
                <CampaignCard key={camp.id} campaign={camp} buttonVariant="navy" />
              ))}
            </div>
          )}
        </section>
      )}

      {/* Support History Table */}
      {(tab === 'overview' || tab === 'history') && (
        <section className="card card-padded">
          <div className="section-header" style={{ marginBottom: 12 }}>
            <h2 className="section-title" style={{ fontSize: 18 }}>My Support History (Self-Reported)</h2>
            <span className="badge badge-muted">Off-Platform Logs</span>
          </div>

          {supported.length === 0 ? (
            <p style={{ margin: 0, fontSize: 14, color: 'var(--text-secondary)' }}>
              You haven&apos;t recorded any direct support acknowledgements yet.
            </p>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Support Ref</th>
                    <th>Campaign</th>
                    <th>Campaign Status</th>
                    <th>Amount</th>
                    <th>Note</th>
                    <th>Recorded On</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {supported.map((s) => (
                    <tr key={s.supportRef}>
                      <td><strong>{s.supportRef}</strong></td>
                      <td>{s.campaignTitle}</td>
                      <td><StatusBadge status={s.campaignStatus} /></td>
                      <td><strong>{formatINR(s.acknowledgedAmount)}</strong></td>
                      <td style={{ color: 'var(--text-secondary)' }}>{s.acknowledgementNote || '—'}</td>
                      <td style={{ color: 'var(--text-muted)' }}>{formatDate(s.acknowledgedAt)}</td>
                      <td>
                        <Link to={`/campaigns/${s.campaignId}`} className="btn btn-outline btn-sm btn-rect">
                          View
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </DashboardShell>
  );
}
