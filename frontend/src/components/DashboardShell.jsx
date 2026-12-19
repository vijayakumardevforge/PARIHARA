import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bell, LogOut, Menu, X } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { useAuth } from '../context/AuthContext';
import { getInitials } from '../utils/format';

export function DashboardShell({ roleLabel, navItems, activeKey, onSelect, headerTitle, children }) {
  const { user, unreadCount, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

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
            background: 'rgba(0,0,0,0.45)',
            zIndex: 55,
          }}
        />
      )}

      <aside className={`dash-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="dash-sidebar-brand" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Link to="/" onClick={() => setSidebarOpen(false)}>
            <BrandLogo dark size="sm" />
          </Link>
          <button
            type="button"
            className="mobile-menu-btn"
            onClick={() => setSidebarOpen(false)}
            style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer' }}
          >
            <X size={20} />
          </button>
        </div>

        <nav className="dash-nav">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.key}
                type="button"
                className={`dash-nav-item ${activeKey === item.key ? 'active' : ''}`}
                onClick={() => {
                  setSidebarOpen(false);
                  if (item.to) navigate(item.to);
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

        <div style={{ borderTop: '1px solid rgba(255,255,255,0.12)', paddingTop: 12, marginTop: 12 }}>
          <button type="button" className="dash-nav-item" onClick={handleLogout}>
            <span className="dash-nav-item-left">
              <LogOut size={17} />
              <span>Logout</span>
            </span>
          </button>
        </div>
      </aside>

      <div className="dash-main">
        <header className="dash-topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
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
          </div>

          <div className="nav-actions">
            <Link to="/" className="btn btn-ghost btn-sm" style={{ display: 'inline-flex' }}>
              Home
            </Link>
            <button
              type="button"
              className="icon-btn"
              onClick={() => navigate('/notifications')}
              title="Notifications"
            >
              <Bell size={17} />
              {unreadCount > 0 && <span className="notif-dot">{unreadCount > 99 ? '99+' : unreadCount}</span>}
            </button>
            <button
              type="button"
              className="avatar-btn"
              onClick={() => navigate('/settings')}
              title="Profile & Settings"
            >
              {getInitials(user?.fullName)}
            </button>
          </div>
        </header>

        <main className="dash-content">{children}</main>
      </div>
    </div>
  );
}
