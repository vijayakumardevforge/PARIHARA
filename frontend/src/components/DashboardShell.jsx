import React, { useEffect, useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bell, ChevronDown, LogOut, Menu, Search, User, X } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { useAuth } from '../context/AuthContext';
import { getInitials } from '../utils/format';

export function DashboardShell({
  roleLabel,
  navItems,
  activeKey,
  onSelect,
  headerTitle,
  searchValue,
  onSearchChange,
  searchPlaceholder = 'Search campaigns, categories...',
  children,
}) {
  const { user, unreadCount, logout, primaryDashboardPath } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [menuOpen]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="dash-shell">
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(13, 41, 34, 0.48)',
            zIndex: 55,
          }}
        />
      )}

      <aside className={`dash-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div
          className="dash-sidebar-brand"
          style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}
        >
          <Link to={primaryDashboardPath()} onClick={() => setSidebarOpen(false)}>
            <BrandLogo dark size="md" showTagline />
          </Link>
          <button
            type="button"
            className="mobile-menu-btn"
            onClick={() => setSidebarOpen(false)}
            style={{ background: 'none', border: 'none', color: '#F7F2E8', cursor: 'pointer' }}
            aria-label="Close navigation"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="dash-nav" aria-label="Dashboard navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.key}
                type="button"
                className={`dash-nav-item ${activeKey === item.key ? 'active' : ''}`}
                onClick={() => {
                  setSidebarOpen(false);
                  if (item.to) navigate(item.to, item.state ? { state: item.state } : undefined);
                  else onSelect(item.key);
                }}
              >
                <span className="dash-nav-item-left">
                  <Icon size={17} />
                  <span>{item.label}</span>
                </span>
                {item.badge > 0 && <span className="dash-nav-badge">{item.badge}</span>}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-trust-box">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0, marginTop: 1 }} aria-hidden="true">
            <path d="M12 2L4 5.5V11.5C4 16.8 7.4 21.5 12 23C16.6 21.5 20 16.8 20 11.5V5.5L12 2Z" fill="#FFFFFF" />
            <path d="M12 3.8L5.6 6.6V11.4C5.6 15.7 8.3 19.6 12 21C15.7 19.6 18.4 15.7 18.4 11.4V6.6L12 3.8Z" fill="#258653" />
            <path d="M9.2 12.2L11.1 14.1L15 10.1" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <div>
            <div style={{ fontSize: 12.5, fontWeight: 650, color: '#F7F2E8', lineHeight: 1.25 }}>
              Safe &amp; Transparent
            </div>
            <div style={{ fontSize: 11.5, color: 'rgba(203, 216, 197, 0.78)', lineHeight: 1.38, marginTop: 3 }}>
              No money is processed on our platform.
            </div>
          </div>
        </div>

        <div className="dash-sidebar-footer" style={{ borderTop: '1px solid rgba(203, 216, 197, 0.12)', paddingTop: 10 }}>
          <button type="button" className="dash-nav-item" onClick={handleLogout}>
            <span className="dash-nav-item-left">
              <LogOut size={17} />
              <span>Logout</span>
            </span>
          </button>
        </div>

        {/* Subtle Botanical Leaf & Hill Watermark at Bottom */}
        <svg
          className="dash-sidebar-leaf"
          viewBox="0 0 248 124"
          fill="none"
          aria-hidden="true"
        >
          {/* Soft rolling hill on bottom-left */}
          <path
            d="M0 90C52 74 104 86 150 124H0V90Z"
            fill="#CBD8C5"
            fillOpacity="0.06"
          />
          {/* Left pointed botanical leaf */}
          <path
            d="M174 88C158 68 134 62 114 68C124 88 148 96 174 88Z"
            fill="#CBD8C5"
            fillOpacity="0.085"
          />
          <path
            d="M172 87C154 78 136 73 118 69"
            stroke="#0C271E"
            strokeOpacity="0.55"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          {/* Tall main sprouting leaf */}
          <path
            d="M180 96C174 62 190 36 218 22C226 52 212 82 180 96Z"
            fill="#CBD8C5"
            fillOpacity="0.095"
          />
          <path
            d="M181 94C188 68 198 46 216 25"
            stroke="#0C271E"
            strokeOpacity="0.55"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          {/* Small lower-right accent leaf */}
          <path
            d="M192 106C206 94 224 92 238 98C226 112 208 114 192 106Z"
            fill="#CBD8C5"
            fillOpacity="0.07"
          />
          <path
            d="M194 105C208 101 222 99 235 98"
            stroke="#0C271E"
            strokeOpacity="0.5"
            strokeWidth="1.3"
            strokeLinecap="round"
          />
          {/* Graceful stem connecting into bottom-right */}
          <path
            d="M173 124C175 108 179 96 184 86"
            stroke="#CBD8C5"
            strokeOpacity="0.11"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
        </svg>
      </aside>

      <div className="dash-main">
        <header className="dash-topbar">
          <div className="dash-topbar-left">
            <button
              type="button"
              className="icon-btn mobile-menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={18} />
            </button>

            <div className="dash-topbar-title">
              <span>{headerTitle || `Welcome, ${user?.fullName || 'User'}`}</span>
              {roleLabel && <span className="badge badge-category">{roleLabel}</span>}
            </div>

            {onSearchChange && (
              <div className="topbar-search">
                <span className="topbar-search-icon">
                  <Search size={15} />
                </span>
                <input
                  type="text"
                  value={searchValue ?? ''}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder={searchPlaceholder}
                  aria-label={searchPlaceholder}
                />
              </div>
            )}
          </div>

          <div className="nav-actions">
            <button
              type="button"
              className="icon-btn"
              onClick={() => navigate('/notifications')}
              title="Notifications"
            >
              <Bell size={17} />
              {unreadCount > 0 && <span className="notif-dot">{unreadCount > 99 ? '99+' : unreadCount}</span>}
            </button>

            <div style={{ width: 1, height: 24, background: 'var(--border)' }} />

            <div className="user-menu-wrap" ref={menuRef}>
              <button
                type="button"
                className="user-menu-btn"
                onClick={() => setMenuOpen((o) => !o)}
                aria-expanded={menuOpen}
                title="Account menu"
              >
                <span className="avatar-btn" style={{ width: 34, height: 34, fontSize: 12.5 }}>
                  {getInitials(user?.fullName)}
                </span>
                <span className="user-name-label">{user?.fullName || 'Account'}</span>
                <ChevronDown size={15} color="var(--text-muted)" />
              </button>

              {menuOpen && (
                <div className="user-dropdown">
                  <div style={{ padding: '6px 12px 8px', borderBottom: '1px solid var(--border)', marginBottom: 4 }}>
                    <div style={{ fontSize: 13, fontWeight: 650, color: 'var(--forest)' }}>{user?.fullName}</div>
                    <div style={{ fontSize: 11.5, color: 'var(--text-muted)', wordBreak: 'break-all' }}>
                      {user?.email}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="user-dropdown-item"
                    onClick={() => {
                      setMenuOpen(false);
                      navigate('/settings');
                    }}
                  >
                    <User size={15} /> Profile &amp; Privacy
                  </button>
                  <button
                    type="button"
                    className="user-dropdown-item"
                    onClick={() => {
                      setMenuOpen(false);
                      navigate('/notifications');
                    }}
                  >
                    <Bell size={15} /> Notifications
                  </button>
                  <button
                    type="button"
                    className="user-dropdown-item"
                    style={{ color: 'var(--red)' }}
                    onClick={() => {
                      setMenuOpen(false);
                      handleLogout();
                    }}
                  >
                    <LogOut size={15} /> Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="dash-content">{children}</main>
      </div>
    </div>
  );
}
