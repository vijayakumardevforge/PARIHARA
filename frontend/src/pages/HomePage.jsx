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
    categoryApi.listActive().then(setCategories).catch(() => {});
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
        setCampaigns(res.content || []);
        setPageMeta({
          number: res.page?.number ?? 0,
          totalPages: res.page?.totalPages ?? 1,
          totalElements: res.page?.totalElements ?? (res.content?.length || 0),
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

      {/* Hero Banner */}
      <section className="hero">
        <img src="/images/hero-hands.jpg" alt="Hands clasping in support" className="hero-bg-img" />
        <div className="hero-overlay" />

        <div className="container" style={{ position: 'relative' }}>
          <div className="hero-content">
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
                <Search size={18} /> Explore Campaigns
              </a>
              <Link to="/recipient/campaigns/new" className="btn btn-orange btn-lg">
                <Plus size={18} /> Start a Campaign
              </Link>
            </div>
          </div>
        </div>

        <div className="hero-script">
          Together,
          <br />
          We Can Make
          <br />a Difference.
        </div>
      </section>

      {/* Floating Platform Stats Bar */}
      <div className="container">
        <div className="stats-bar">
          <div className="stat-bar-item">
            <div className="stat-bar-icon" style={{ background: '#e6f0fb', color: '#0f3a63' }}>
              <HeartHandshake size={22} />
            </div>
            <div>
              <div className="stat-bar-value">{pageMeta.totalElements || 0}</div>
              <div className="stat-bar-label">Listed Campaigns</div>
            </div>
          </div>
          <div className="stat-bar-item">
            <div className="stat-bar-icon" style={{ background: '#e8f8ee', color: '#16a34a' }}>
              <ShieldCheck size={22} />
            </div>
            <div>
              <div className="stat-bar-value">100%</div>
              <div className="stat-bar-label">Admin-Verified First</div>
            </div>
          </div>
          <div className="stat-bar-item">
            <div className="stat-bar-icon" style={{ background: '#f3e8ff', color: '#7c3aed' }}>
              <Users size={22} />
            </div>
            <div>
              <div className="stat-bar-value">Direct</div>
              <div className="stat-bar-label">Donor–Recipient Connect</div>
            </div>
          </div>
          <div className="stat-bar-item">
            <div className="stat-bar-icon" style={{ background: '#fff5e8', color: '#f5941d' }}>
              <IndianRupee size={22} />
            </div>
            <div>
              <div className="stat-bar-value">0% Fee</div>
              <div className="stat-bar-label">Off-Platform Support</div>
            </div>
          </div>
        </div>
      </div>

      {/* Zero-Payment Boundary Banner */}
      <div className="container" style={{ marginTop: 28 }}>
        <div className="notice-info">
          <Info size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <span>
            <strong>Zero-Payment Information Platform:</strong> Parihara does not process, hold, or
            transfer money. No payment gateway, UPI option, or payout system is used. All support is
            arranged directly off-platform using recipient-consented details, and all amounts shown
            are self-reported.
          </span>
        </div>
      </div>

      {/* Featured / Explore Campaigns */}
      <section id="explore" className="container" style={{ paddingTop: 48 }}>
        <div style={{ textAlign: 'center', marginBottom: 26 }}>
          <h2 className="section-title" style={{ fontSize: 28 }}>
            Featured Campaigns
          </h2>
          <p style={{ margin: '8px 0 0', color: 'var(--text-secondary)', fontSize: 15 }}>
            Browse genuine, admin-verified fundraising requests across India.
          </p>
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
            <HeartHandshake size={38} color="#94a3b8" style={{ margin: '0 auto 12px' }} />
            <h3 style={{ margin: '0 0 6px', color: 'var(--navy)' }}>No campaigns found</h3>
            <p style={{ margin: 0 }}>
              {query || selectedCategory
                ? 'Try clearing your search or category filter.'
                : 'Be the first to start a verified campaign on Parihara.'}
            </p>
            {(query || selectedCategory) && (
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
                <CampaignCard key={camp.id} campaign={camp} buttonVariant="orange" />
              ))}
            </div>

            {pageMeta.totalPages > 1 && (
              <div style={{ display: 'flex', justifyContent: 'center', gap: 10, marginTop: 28 }}>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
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
                  className="btn btn-outline btn-sm"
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
      <section id="how-it-works" className="container" style={{ paddingTop: 64 }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <h2 className="section-title" style={{ fontSize: 28 }}>
            How Parihara Works
          </h2>
          <p style={{ margin: '8px 0 0', color: 'var(--text-secondary)' }}>
            Simple, transparent, and privacy-first in three verified steps.
          </p>
        </div>

        <div className="campaign-grid">
          <div className="card card-padded">
            <div className="kpi-icon" style={{ background: '#e6f0fb', color: '#0f3a63', marginBottom: 14 }}>
              <FileCheck2 size={22} />
            </div>
            <h3 style={{ margin: '0 0 8px', color: 'var(--navy)' }}>1. Submit & Verify</h3>
            <p style={{ margin: 0, fontSize: 14, color: 'var(--text-secondary)' }}>
              Recipients submit a campaign draft with supporting documents. Admins review and verify
              identity before anything becomes public.
            </p>
          </div>
          <div className="card card-padded">
            <div className="kpi-icon" style={{ background: '#e8f8ee', color: '#16a34a', marginBottom: 14 }}>
              <Lock size={22} />
            </div>
            <h3 style={{ margin: '0 0 8px', color: 'var(--navy)' }}>2. Triple-Gate Privacy</h3>
            <p style={{ margin: 0, fontSize: 14, color: 'var(--text-secondary)' }}>
              Contact and bank details are revealed only when a campaign is Approved/Active, the
              viewer is logged in, and the recipient grants consent.
            </p>
          </div>
          <div className="card card-padded">
            <div className="kpi-icon" style={{ background: '#fff5e8', color: '#f5941d', marginBottom: 14 }}>
              <HeartHandshake size={22} />
            </div>
            <h3 style={{ margin: '0 0 8px', color: 'var(--navy)' }}>3. Direct Support & Logs</h3>
            <p style={{ margin: 0, fontSize: 14, color: 'var(--text-secondary)' }}>
              Supporters connect directly outside the platform. Both sides can log self-reported
              acknowledgements while keeping donor PII private.
            </p>
          </div>
        </div>
      </section>

      {/* About / Footer */}
      <footer id="about" className="site-footer">
        <div className="container">
          <div className="footer-grid">
            <div>
              <BrandLogo dark size="sm" />
              <p style={{ marginTop: 14, fontSize: 13.5, maxWidth: 340, lineHeight: 1.6 }}>
                Parihara connects individuals seeking genuine financial help directly with
                supporters through admin-verified campaigns while keeping all transfers strictly
                off-platform.
              </p>
            </div>
            <div>
              <h4 style={{ color: '#fff', marginTop: 0, marginBottom: 12, fontSize: 14 }}>Platform</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13.5 }}>
                <a href="#explore">Explore Campaigns</a>
                <a href="#how-it-works">How It Works</a>
                <Link to="/register">Start a Campaign</Link>
              </div>
            </div>
            <div>
              <h4 style={{ color: '#fff', marginTop: 0, marginBottom: 12, fontSize: 14 }}>Account</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13.5 }}>
                <Link to="/login">Login</Link>
                <Link to="/register">Create Account</Link>
                <Link to="/donor">Donor Dashboard</Link>
                <Link to="/recipient">Recipient Dashboard</Link>
              </div>
            </div>
            <div>
              <h4 style={{ color: '#fff', marginTop: 0, marginBottom: 12, fontSize: 14 }}>Transparency</h4>
              <p style={{ fontSize: 12.5, lineHeight: 1.55, margin: 0 }}>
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
          <div style={{ paddingTop: 20, fontSize: 12.5, color: 'rgba(255,255,255,0.6)', textAlign: 'center' }}>
            © 2026 PARIHARA — Direct Donor-Recipient Fundraising Information Platform.
          </div>
        </div>
      </footer>
    </div>
  );
}
