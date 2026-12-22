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

  const goToSection = (sectionId) => {
    if (location.pathname === '/') {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
    } else {
      navigate(`/#${sectionId}`);
    }
  };

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to={isAuthenticated ? primaryDashboardPath() : '/'} aria-label="Parihara Home">
          <BrandLogo />
        </Link>

        {isAuthenticated ? (
          <nav className="nav-links" aria-label="Primary">
            <Link to={primaryDashboardPath()} className="nav-link active">
              Dashboard
            </Link>
          </nav>
        ) : (
          <nav className="nav-links" aria-label="Primary">
            <Link to="/" className={`nav-link ${location.pathname === '/' ? 'active' : ''}`}>
              Home
            </Link>
            <a
              href="/#explore"
              className="nav-link"
              onClick={(e) => {
                e.preventDefault();
                goToSection('explore');
              }}
            >
              Explore Campaigns
            </a>
            <a
              href="/#how-it-works"
              className="nav-link"
              onClick={(e) => {
                e.preventDefault();
                goToSection('how-it-works');
              }}
            >
              How It Works
            </a>
            <a
              href="/#about"
              className="nav-link"
              onClick={(e) => {
                e.preventDefault();
                goToSection('about');
              }}
            >
              About Us
            </a>
          </nav>
        )}

        <div className="nav-actions">
          {!minimal && !isAuthenticated && (
            <button
              type="button"
              className="icon-btn"
              title="Search campaigns"
              onClick={() => goToSection('explore')}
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
              <Link to="/recipient/campaigns/new" className="btn btn-navy btn-sm">
                Start a Campaign
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
