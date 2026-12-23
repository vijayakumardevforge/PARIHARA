import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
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
  PlusCircle,
  Handshake,
  TrendingUp,
  Zap,
} from 'lucide-react';
import { DashboardShell } from '../components/DashboardShell';
import { CampaignCard } from '../components/CampaignCard';
import { KpiStatCard } from '../components/KpiStatCard';
import { StatusBadge } from '../components/Badges';
import { useAuth } from '../context/AuthContext';
import { campaignApi, categoryApi, donorApi, recipientApi } from '../api/services';
import { formatDate, formatINR } from '../utils/format';

export function DonorDashboard() {
  const { user, unreadCount, hasRole } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const isRecipientToo = hasRole('RECIPIENT');
  const [tab, setTab] = useState(location.state?.tab || 'overview');
  const [campaigns, setCampaigns] = useState([]);
  const [myCampaigns, setMyCampaigns] = useState([]);
  const [pendingClaimsCount, setPendingClaimsCount] = useState(0);
  const [categories, setCategories] = useState([]);
  const [supported, setSupported] = useState([]);
  const [categoryId, setCategoryId] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(0);
  const [pageMeta, setPageMeta] = useState({ number: 0, totalPages: 0, totalElements: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (location.state?.tab) setTab(location.state.tab);
  }, [location.state]);

  useEffect(() => {
    categoryApi
      .listActive()
      .then((res) => setCategories(Array.isArray(res) ? res : []))
      .catch(() => setCategories([]));
  }, []);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    Promise.all([
      campaignApi.searchPublic({
        status: 'ACTIVE',
        categoryId: categoryId || undefined,
        q: q || undefined,
        page,
        size: 12,
      }),
      donorApi.supportedCampaigns().catch(() => []),
      isRecipientToo ? campaignApi.getMy().catch(() => []) : Promise.resolve([]),
      isRecipientToo ? recipientApi.acknowledgements().catch(() => []) : Promise.resolve([]),
    ])
      .then(([campRes, supRes, myList, claimsList]) => {
        if (!mounted) return;
        const list = Array.isArray(campRes?.content) ? campRes.content : [];
        const safeSup = Array.isArray(supRes) ? supRes : [];
        const safeMy = Array.isArray(myList) ? myList : [];
        const safeClaims = Array.isArray(claimsList) ? claimsList : [];
        setCampaigns(list);
        setPageMeta({
          number: campRes?.page?.number ?? page,
          totalPages: campRes?.page?.totalPages ?? 1,
          totalElements: campRes?.page?.totalElements ?? list.length,
        });
        setSupported(safeSup);
        setMyCampaigns(safeMy);
        setPendingClaimsCount(safeClaims.filter((cl) => !cl.verified).length);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [categoryId, q, page, isRecipientToo]);

  const distinctSupported = new Set(supported.map((s) => s.campaignId)).size;

  const navItems = [
    { key: 'overview', label: 'Overview', icon: LayoutDashboard },
    { key: 'explore', label: 'Explore Campaigns', icon: Compass },
    { key: 'history', label: 'My Support History', icon: HeartHandshake },
    ...(isRecipientToo
      ? [
          { key: 'create', label: 'Create Campaign', icon: PlusCircle, to: '/recipient/campaigns/new' },
          { key: 'my_camps', label: 'My Campaigns', icon: Megaphone, to: '/recipient', state: { tab: 'campaigns' }, badge: myCampaigns.length },
          { key: 'claims', label: 'Confirm Donor Claims', icon: Handshake, to: '/recipient', state: { tab: 'claims' }, badge: pendingClaimsCount },
          { key: 'progress', label: 'Update Received Amount', icon: TrendingUp, to: '/recipient', state: { tab: 'progress' } },
        ]
      : []),
    { key: 'notif', label: 'Notifications', icon: Bell, to: '/notifications', badge: unreadCount },
    { key: 'profile', label: 'Profile & Privacy', icon: User, to: '/settings' },
  ];

  return (
    <DashboardShell
      roleLabel={isRecipientToo ? 'Donor & Recipient' : 'Donor'}
      navItems={navItems}
      activeKey={tab}
      onSelect={setTab}
      headerTitle={`Welcome, ${user?.fullName || 'Supporter'}`}
      searchValue={q}
      onSearchChange={(val) => {
        setQ(val);
        setPage(0);
      }}
      searchPlaceholder="Search active campaigns..."
    >
      {/* Hero Banner on Overview */}
      {tab === 'overview' && (
        <div className="hero-frame dash-hero-frame">
          <img
            src="/images/parihara-dashboard-hero.png"
            alt="Peaceful countryside clinic, green hills, and community homes"
            className="hero-bg-img"
          />
          <div className="hero-overlay" />

          <div className="hero-content">
            <div className="hero-eyebrow">
              <span>Welcome to Parihara</span>
              <span className="hero-eyebrow-line" />
            </div>
            <h1 className="hero-title">
              A Helping Hand
              <br />
              Can Change <span className="accent">a Life.</span>
            </h1>
            <p className="hero-subtitle" style={{ marginBottom: 20 }}>
              Discover admin-verified campaigns, connect directly off-platform, and track your
              self-reported support history transparently.
            </p>
            <div className="hero-ctas">
              <button type="button" className="btn btn-navy" onClick={() => setTab('explore')}>
                <Search size={16} /> Explore Campaigns <ArrowRight size={15} />
              </button>
              {isRecipientToo ? (
                <Link
                  to="/recipient/campaigns/new"
                  className="btn btn-outline"
                  style={{ background: 'rgba(252,249,242,0.92)' }}
                >
                  <PlusCircle size={16} /> Start a Campaign
                </Link>
              ) : (
                <button
                  type="button"
                  className="btn btn-outline"
                  style={{ background: 'rgba(252,249,242,0.92)' }}
                  onClick={() => setTab('history')}
                >
                  <HeartHandshake size={16} /> My Support History
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* KPI Cards */}
      {(tab === 'overview' || tab === 'history') && (
        <div className="kpi-grid">
          <KpiStatCard
            icon={Megaphone}
            value={pageMeta.totalElements}
            label="Active Campaigns"
            tone="sage"
            fillIcon
            badge="Verified"
            series={
              campaigns.length >= 2
                ? campaigns.slice(0, 8).map((c) => Number(c.targetAmount || 1))
                : [0, pageMeta.totalElements || 0]
            }
          />
          <KpiStatCard
            icon={CheckCircle2}
            value={distinctSupported}
            label="Supported Causes"
            tone="green"
            badge={distinctSupported > 0 ? 'Logged' : 'Ready'}
            series={
              supported.length >= 2
                ? supported.slice(0, 8).map((s) => Number(s.acknowledgedAmount || 1))
                : [0, distinctSupported]
            }
          />
          <KpiStatCard
            icon={Heart}
            value={supported.length}
            label="Support Claims"
            tone="orange"
            fillIcon
            badge={supported.length > 0 ? 'Off-Platform' : '0 Logged'}
            series={
              supported.length >= 2
                ? supported.slice(0, 8).map((_, i) => i + 1)
                : [0, supported.length]
            }
          />
          <KpiStatCard
            icon={Bell}
            value={unreadCount}
            label="Notifications"
            tone="sand"
            badge={unreadCount > 0 ? `${unreadCount} New` : 'All Clear'}
          />
        </div>
      )}

      {/* Overview Split: Active Campaigns + Quick Actions */}
      {tab === 'overview' && (
        <div className="dash-overview-split">
          <section>
            <div className="section-header">
              <h2 className="section-title section-title-accent" style={{ fontSize: 19 }}>
                Active Campaigns
              </h2>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setTab('explore')}>
                View All <ArrowRight size={14} />
              </button>
            </div>

            {loading ? (
              <div className="card empty-state"><div className="spinner" /></div>
            ) : campaigns.length === 0 ? (
              <div className="card empty-state">
                <p style={{ margin: 0 }}>No active campaigns match your filter right now.</p>
              </div>
            ) : (
              <div className="campaign-grid">
                {campaigns.slice(0, 3).map((camp) => (
                  <CampaignCard
                    key={camp.id}
                    campaign={camp}
                    imageDocId={camp.imageDocId}
                    buttonVariant="navy"
                  />
                ))}
              </div>
            )}
          </section>

          <aside className="quick-actions-card">
            <h3 className="quick-actions-title">
              <Zap size={17} color="#E88727" />
              <span>Quick Actions</span>
            </h3>
            {isRecipientToo ? (
              <Link to="/recipient/campaigns/new" className="btn btn-navy btn-block">
                <PlusCircle size={16} /> Start a Campaign
              </Link>
            ) : (
              <button type="button" className="btn btn-navy btn-block" onClick={() => setTab('explore')}>
                <Search size={16} /> Explore Campaigns
              </button>
            )}
            {isRecipientToo && (
              <button type="button" className="btn btn-outline btn-block" onClick={() => setTab('explore')}>
                <Compass size={16} /> Explore Campaigns
              </button>
            )}
            <button type="button" className="btn btn-outline btn-block" onClick={() => setTab('history')}>
              <HeartHandshake size={16} /> View My Support
            </button>
            <button type="button" className="btn btn-outline btn-block" onClick={() => navigate('/notifications')}>
              <Bell size={16} /> Notifications
            </button>
            <button type="button" className="btn btn-outline btn-block" onClick={() => navigate('/settings')}>
              <User size={16} /> Profile &amp; Roles
            </button>
          </aside>
        </div>
      )}

      {/* Recipient Quick Campaigns Block when user has Both roles */}
      {tab === 'overview' && isRecipientToo && (
        <section className="card card-padded">
          <div className="section-header" style={{ marginBottom: 12 }}>
            <div>
              <h2 className="section-title" style={{ fontSize: 18 }}>
                My Fundraising Campaigns ({myCampaigns.length})
              </h2>
              <p style={{ margin: '2px 0 0', fontSize: 13, color: 'var(--text-secondary)' }}>
                Your account has both Donor &amp; Recipient roles enabled so you can create and manage campaigns directly.
              </p>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <Link to="/recipient/campaigns/new" className="btn btn-orange btn-sm btn-rect">
                <PlusCircle size={14} /> Create Campaign
              </Link>
              <Link to="/recipient" state={{ tab: 'campaigns' }} className="btn btn-navy btn-sm btn-rect">
                Manage All <ArrowRight size={14} />
              </Link>
            </div>
          </div>

          {myCampaigns.length === 0 ? (
            <p style={{ margin: 0, fontSize: 13.5, color: 'var(--text-secondary)' }}>
              You haven&apos;t created a fundraising campaign yet. Click <strong>Create Campaign</strong> to get started.
            </p>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Campaign</th>
                    <th>Status</th>
                    <th>Target</th>
                    <th>Received</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {myCampaigns.slice(0, 4).map((mc) => (
                    <tr key={mc.id}>
                      <td>
                        <strong>{mc.title}</strong>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{mc.uniqueRef}</div>
                      </td>
                      <td><StatusBadge status={mc.status} /></td>
                      <td>{formatINR(mc.targetAmount)}</td>
                      <td style={{ color: 'var(--green-dark)', fontWeight: 700 }}>{formatINR(mc.reportedReceivedAmount)}</td>
                      <td>
                        <Link to={`/campaigns/${mc.id}`} className="btn btn-outline btn-sm btn-rect">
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

      {/* Full Explore Campaigns Tab */}
      {tab === 'explore' && (
        <section>
          <div className="section-header">
            <h2 className="section-title section-title-accent" style={{ fontSize: 20 }}>
              Explore Campaigns
            </h2>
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
                onChange={(e) => {
                  setQ(e.target.value);
                  setPage(0);
                }}
              />
            </div>
            <select
              className="form-select"
              style={{ width: 'auto', minWidth: 160 }}
              value={categoryId}
              onChange={(e) => {
                setCategoryId(e.target.value);
                setPage(0);
              }}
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
            <>
              <div className="campaign-grid">
                {campaigns.map((camp) => (
                  <CampaignCard
                    key={camp.id}
                    campaign={camp}
                    imageDocId={camp.imageDocId}
                    buttonVariant="navy"
                  />
                ))}
              </div>
              {pageMeta.totalPages > 1 && (
                <div style={{ display: 'flex', justifyContent: 'center', gap: 10, marginTop: 22 }}>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm btn-rect"
                    disabled={pageMeta.number <= 0}
                    onClick={() => setPage((p) => Math.max(0, p - 1))}
                  >
                    Previous
                  </button>
                  <span style={{ alignSelf: 'center', fontSize: 13.5, color: 'var(--text-secondary)' }}>
                    Page {pageMeta.number + 1} of {pageMeta.totalPages}
                  </span>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm btn-rect"
                    disabled={pageMeta.number + 1 >= pageMeta.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      )}

      {/* Support History Table */}
      {(tab === 'overview' || tab === 'history') && (
        <section className="card card-padded">
          <div className="section-header" style={{ marginBottom: 12 }}>
            <h2 className="section-title" style={{ fontSize: 18 }}>
              My Support History (Self-Reported)
            </h2>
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

      {/* Trust Notice Bar */}
      {tab === 'overview' && (
        <div className="trust-bottom-banner">
          <svg
            className="trust-bottom-waves"
            viewBox="0 0 360 92"
            fill="none"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path d="M55 92C95 48 152 38 220 92H55Z" fill="#7D8C78" fillOpacity="0.28" />
            <path d="M130 92C175 26 248 22 325 92H130Z" fill="#12382D" fillOpacity="0.72" />
            <path d="M235 92C274 28 320 8 360 4V92H235Z" fill="#E88727" fillOpacity="0.88" />
          </svg>

          <div style={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', gap: 16 }}>
            <Handshake size={34} color="#12382D" strokeWidth={1.9} style={{ flexShrink: 0 }} />
            <div>
              <div style={{ fontWeight: 700, fontSize: 15.5, color: '#1A241E' }}>
                Let&apos;s build a more compassionate community together.
              </div>
              <div style={{ fontSize: 13.5, color: '#3E423B', marginTop: 2 }}>
                Your support can make a real difference — Parihara does not process, hold, or transfer money.
              </div>
            </div>
          </div>

          <button
            type="button"
            className="btn"
            style={{
              position: 'relative',
              zIndex: 1,
              background: '#0E2E24',
              color: '#FFFFFF',
              padding: '10px 22px',
            }}
            onClick={() => setTab('explore')}
          >
            Explore Causes <ArrowRight size={15} />
          </button>
        </div>
      )}
    </DashboardShell>
  );
}
