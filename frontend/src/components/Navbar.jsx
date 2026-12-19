import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Bell, Search } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { useAuth } from '../context/AuthContext';
import { getInitials } from '../utils/format';

export function Navbar({ minimal = false }) {
  const { isAuthenticated, user, unreadCount, primaryDashboardPath } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" aria-label="Parihara Home">
          <BrandLogo />
        </Link>

        <nav className="nav-links" aria-label="Primary">
          <Link to="/" className={`nav-link ${location.pathname === '/' ? 'active' : ''}`}>
            Home
          </Link>
          <a href="/#explore" className="nav-link">
            Explore Campaigns
          </a>
          <a href="/#how-it-works" className="nav-link">
            How It Works
          </a>
          <a href="/#about" className="nav-link">
            About Us
          </a>
        </nav>

        <div className="nav-actions">
          {!minimal && (
            <button
              type="button"
              className="icon-btn"
              title="Search campaigns"
              onClick={() => navigate('/#explore')}
            >
              <Search size={17} />
            </button>
          )}

          {isAuthenticated ? (
            <>
              <button
                type="button"
                className="icon-btn"
                title="Notifications"
                onClick={() => navigate('/notifications')}
              >
                <Bell size={17} />
                {unreadCount > 0 && <span className="notif-dot">{unreadCount > 99 ? '99+' : unreadCount}</span>}
              </button>
              <button
                type="button"
                className="avatar-btn"
                title={`${user?.fullName} — Go to dashboard`}
                onClick={() => navigate(primaryDashboardPath())}
              >
                {getInitials(user?.fullName)}
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-ghost btn-sm">
                Login
              </Link>
              <Link to="/register" className="btn btn-outline btn-sm">
                Register
              </Link>
              <Link to="/recipient/campaigns/new" className="btn btn-orange btn-sm">
                Start a Campaign
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
