import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  Plus,
  HeartHandshake,
  ShieldCheck,
  Users,
  IndianRupee,
  FileCheck2,
  Lock,
  ArrowRight,
  Info,
} from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { BrandLogo } from '../components/BrandLogo';
import { CampaignCard } from '../components/CampaignCard';
import { KpiStatCard } from '../components/KpiStatCard';
import { campaignApi, categoryApi } from '../api/services';
import { getApiError } from '../api/client';

export function HomePage() {
  const [categories, setCategories] = useState([]);
  const [campaigns, setCampaigns] = useState([]);
  const [pageMeta, setPageMeta] = useState({ number: 0, totalPages: 0, totalElements: 0 });
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('ACTIVE');
  const [query, setQuery] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    categoryApi
      .listActive()
      .then((res) => setCategories(Array.isArray(res) ? res : []))
      .catch(() => setCategories([]));
  }, []);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setError('');
    campaignApi
      .searchPublic({
        categoryId: selectedCategory || undefined,
        q: query || undefined,
        status: selectedStatus || 'ACTIVE',
        page: pageMeta.number,
        size: 9,
      })
      .then((res) => {
        if (!mounted) return;
        const list = Array.isArray(res?.content) ? res.content : Array.isArray(res) ? res : [];
        setCampaigns(list);
        setPageMeta({
          number: res?.page?.number ?? 0,
          totalPages: res?.page?.totalPages ?? 1,
          totalElements: res?.page?.totalElements ?? list.length,
        });
      })
      .catch((err) => {
        if (mounted) setError(getApiError(err, 'Unable to load campaigns right now.'));
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [selectedCategory, selectedStatus, query, pageMeta.number]);

  const handleSearch = (e) => {
    e.preventDefault();
    setPageMeta((p) => ({ ...p, number: 0 }));
    setQuery(searchInput.trim());
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Navbar />

      {/* Humanitarian Hero Section (Full Width) */}
      <section className="hero-frame home-hero-frame">
        <img
          src="/images/parihara-home-hero.png"
          alt="Caring hands cradling a verified heart shield among green hills and community homes"
          className="hero-bg-img"
        />
        <div className="hero-overlay" />

        <div className="container" style={{ position: 'relative', zIndex: 2 }}>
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
            <p className="hero-subtitle">
              Discover admin-verified causes, connect directly with people in need, and make a
              meaningful difference with complete transparency — zero platform fees.
            </p>
            <div className="hero-ctas">
              <a href="#explore" className="btn btn-navy btn-lg">
                <Search size={17} /> Explore Campaigns <ArrowRight size={16} />
              </a>
              <Link to="/recipient/campaigns/new" className="btn btn-outline btn-lg" style={{ background: 'rgba(252,249,242,0.92)' }}>
                <Plus size={17} /> Start a Campaign
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Platform Stats Cards */}
      <div className="container" style={{ position: 'relative', zIndex: 4, marginTop: -38 }}>
        <div className="stats-grid-4">
          <KpiStatCard
            icon={HeartHandshake}
            value={pageMeta.totalElements || 0}
            label="Listed Campaigns"
            tone="sage"
            badge="Active"
            series={
              campaigns.length >= 2
                ? campaigns.slice(0, 8).map((c) => Number(c.reportedReceivedAmount || 1))
                : [0, pageMeta.totalElements || 0]
            }
          />
          <KpiStatCard
            icon={ShieldCheck}
            value="100%"
            label="Admin Verified"
            tone="green"
            badge="Checked"
            series={[1, 1, 1, 1, 1]}
          />
          <KpiStatCard
            icon={Users}
            value="Direct"
            label="Donor Connect"
            tone="orange"
            fillIcon
            badge="Zero Fee"
            series={
              campaigns.length >= 2
                ? campaigns.slice(0, 8).map((c) => Number(c.supporterCount || 0))
                : [0, 1]
            }
          />
          <KpiStatCard
            icon={IndianRupee}
            value="0% Fee"
            label="Off-Platform Aid"
            tone="sand"
            badge="Transparent"
          />
        </div>
      </div>

      {/* Zero-Payment Boundary Banner */}
      <div className="container" style={{ marginTop: 20 }}>
        <div className="notice-info">
          <Info size={18} style={{ flexShrink: 0, marginTop: 2, color: 'var(--forest)' }} />
          <span>
            <strong>Zero-Payment Information Platform:</strong> Parihara does not process, hold, or
            transfer money. No payment gateway, UPI option, or payout system is used. All support is
            arranged directly off-platform using recipient-consented details, and all amounts shown
            are self-reported.
          </span>
        </div>
      </div>

      {/* Featured / Explore Campaigns */}
      <section id="explore" className="container" style={{ paddingTop: 44 }}>
        <div className="section-header" style={{ flexWrap: 'wrap' }}>
          <div>
            <h2 className="section-title section-title-accent" style={{ fontSize: 25 }}>
              Active &amp; Featured Campaigns
            </h2>
            <p style={{ margin: '6px 0 0', color: 'var(--text-secondary)', fontSize: 14.5 }}>
              Browse genuine, admin-verified fundraising requests across India.
            </p>
          </div>
        </div>

        {/* Search & Filter Toolbar */}
        <div
          className="card"
          style={{
            padding: 16,
            marginBottom: 24,
            display: 'flex',
            flexWrap: 'wrap',
            gap: 12,
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <form
            onSubmit={handleSearch}
            style={{ display: 'flex', gap: 10, flex: '1 1 280px', maxWidth: 460 }}
          >
            <div className="input-wrap" style={{ flex: 1 }}>
              <span className="input-icon">
                <Search size={16} />
              </span>
              <input
                type="text"
                className="form-input has-icon"
                placeholder="Search campaigns by title, purpose..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
            </div>
            <button type="submit" className="btn btn-navy btn-rect">
              Search
            </button>
          </form>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
            <select
              className="form-select"
              style={{ width: 'auto', minWidth: 160 }}
              value={selectedCategory}
              onChange={(e) => {
                setPageMeta((p) => ({ ...p, number: 0 }));
                setSelectedCategory(e.target.value);
              }}
            >
              <option value="">All Categories</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>

            <select
              className="form-select"
              style={{ width: 'auto', minWidth: 140 }}
              value={selectedStatus}
              onChange={(e) => {
                setPageMeta((p) => ({ ...p, number: 0 }));
                setSelectedStatus(e.target.value);
              }}
            >
              <option value="ACTIVE">Active</option>
              <option value="COMPLETED">Completed</option>
              <option value="EXPIRED">Expired</option>
            </select>
          </div>
        </div>

        {/* Results */}
        {loading ? (
          <div className="empty-state">
            <div className="spinner" />
            <p style={{ marginTop: 12 }}>Loading verified campaigns...</p>
          </div>
        ) : error ? (
          <div className="notice-error">{error}</div>
        ) : campaigns.length === 0 ? (
          <div className="card empty-state">
            <HeartHandshake size={38} color="var(--text-muted)" style={{ margin: '0 auto 12px' }} />
            <h3 style={{ margin: '0 0 6px', color: 'var(--forest)' }}>No campaigns found</h3>
            <p style={{ margin: 0 }}>
              {query || selectedCategory || selectedStatus !== 'ACTIVE'
                ? 'Try clearing your search or category filter.'
                : 'Be the first to start a verified campaign on Parihara.'}
            </p>
            {(query || selectedCategory || selectedStatus !== 'ACTIVE') && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                style={{ marginTop: 16 }}
                onClick={() => {
                  setQuery('');
                  setSearchInput('');
                  setSelectedCategory('');
                  setSelectedStatus('ACTIVE');
                }}
              >
                Reset Filters
              </button>
            )}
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
              <div style={{ display: 'flex', justifyContent: 'center', gap: 10, marginTop: 28 }}>
                <button
                  type="button"
                  className="btn btn-outline btn-sm btn-rect"
                  disabled={pageMeta.number <= 0}
                  onClick={() => setPageMeta((p) => ({ ...p, number: p.number - 1 }))}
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
                  onClick={() => setPageMeta((p) => ({ ...p, number: p.number + 1 }))}
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="container" style={{ paddingTop: 58 }}>
        <div style={{ marginBottom: 26 }}>
          <h2 className="section-title section-title-accent" style={{ fontSize: 25 }}>
            How Parihara Works
          </h2>
          <p style={{ margin: '6px 0 0', color: 'var(--text-secondary)', fontSize: 14.5 }}>
            Simple, transparent, and privacy-first in three verified steps.
          </p>
        </div>

        <div className="campaign-grid">
          <div className="card card-padded">
            <div className="kpi-icon" style={{ background: 'var(--sage-soft)', color: 'var(--forest)', marginBottom: 14 }}>
              <FileCheck2 size={21} />
            </div>
            <h3 style={{ margin: '0 0 8px', fontSize: 17, color: 'var(--forest)' }}>1. Submit &amp; Verify</h3>
            <p style={{ margin: 0, fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.55 }}>
              Recipients submit a campaign draft with supporting documents. Admins review and verify
              identity before anything becomes public.
            </p>
          </div>
          <div className="card card-padded">
            <div className="kpi-icon" style={{ background: 'var(--green-soft)', color: 'var(--green)', marginBottom: 14 }}>
              <Lock size={21} />
            </div>
            <h3 style={{ margin: '0 0 8px', fontSize: 17, color: 'var(--forest)' }}>2. Triple-Gate Privacy</h3>
            <p style={{ margin: 0, fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.55 }}>
              Contact and bank details are revealed only when a campaign is Approved/Active, the
              viewer is logged in, and the recipient grants consent.
            </p>
          </div>
          <div className="card card-padded">
            <div className="kpi-icon" style={{ background: 'var(--orange-soft)', color: 'var(--orange)', marginBottom: 14 }}>
              <HeartHandshake size={21} />
            </div>
            <h3 style={{ margin: '0 0 8px', fontSize: 17, color: 'var(--forest)' }}>3. Direct Support &amp; Logs</h3>
            <p style={{ margin: 0, fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.55 }}>
              Supporters connect directly outside the platform. Both sides can log self-reported
              acknowledgements while keeping donor PII private.
            </p>
          </div>
        </div>
      </section>

      {/* Bottom Trust Callout */}
      <div className="container" style={{ marginTop: 42 }}>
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
            <HeartHandshake size={34} color="#12382D" strokeWidth={1.9} style={{ flexShrink: 0 }} />
            <div>
              <div style={{ fontWeight: 700, fontSize: 15.5, color: '#1A241E' }}>
                Let&apos;s build a more compassionate community together.
              </div>
              <div style={{ fontSize: 13.5, color: '#3E423B', marginTop: 2 }}>
                Your support can make a real difference — 100% transparent, 0% platform fees.
              </div>
            </div>
          </div>

          <Link
            to="/register"
            className="btn"
            style={{
              position: 'relative',
              zIndex: 1,
              background: '#0E2E24',
              color: '#FFFFFF',
              padding: '10px 22px',
            }}
          >
            Get Started <ArrowRight size={15} />
          </Link>
        </div>
      </div>

      {/* About / Footer */}
      <footer id="about" className="site-footer">
        <div className="container">
          <div className="footer-grid">
            <div>
              <BrandLogo dark size="sm" showTagline />
              <p style={{ marginTop: 14, fontSize: 13.5, maxWidth: 340, lineHeight: 1.6, color: 'rgba(247,242,232,0.78)' }}>
                Parihara connects individuals seeking genuine financial help directly with
                supporters through admin-verified campaigns while keeping all transfers strictly
                off-platform.
              </p>
            </div>
            <div>
              <h4 style={{ color: '#F7F2E8', marginTop: 0, marginBottom: 12, fontSize: 14 }}>Platform</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13.5 }}>
                <a href="#explore">Explore Campaigns</a>
                <a href="#how-it-works">How It Works</a>
                <Link to="/register">Start a Campaign</Link>
              </div>
            </div>
            <div>
              <h4 style={{ color: '#F7F2E8', marginTop: 0, marginBottom: 12, fontSize: 14 }}>Account</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13.5 }}>
                <Link to="/login">Login</Link>
                <Link to="/register">Create Account</Link>
                <Link to="/donor">Donor Dashboard</Link>
                <Link to="/recipient">Recipient Dashboard</Link>
              </div>
            </div>
            <div>
              <h4 style={{ color: '#F7F2E8', marginTop: 0, marginBottom: 12, fontSize: 14 }}>Transparency</h4>
              <p style={{ fontSize: 12.5, lineHeight: 1.55, margin: 0, color: 'rgba(247,242,232,0.78)' }}>
                No payment gateways, no UPI collection, no escrow, no platform fees, and no OTP
                requirements.
              </p>
              <Link
                to="/register"
                className="btn btn-orange btn-sm"
                style={{ marginTop: 14, display: 'inline-flex' }}
              >
                Join Parihara <ArrowRight size={14} />
              </Link>
            </div>
          </div>
          <div style={{ paddingTop: 20, fontSize: 12.5, color: 'rgba(203, 216, 197, 0.68)', textAlign: 'center' }}>
            © 2026 PARIHARA — Direct Donor-Recipient Fundraising Information Platform.
          </div>
        </div>
      </footer>
    </div>
  );
}
