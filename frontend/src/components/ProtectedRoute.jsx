import React from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function ProtectedRoute({ roles, children }) {
  const { isAuthenticated, loading, hasRole, primaryDashboardPath } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div className="spinner" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (roles && roles.length > 0 && !roles.some((r) => hasRole(r))) {
    const dashboardRoutes = ['/donor', '/recipient', '/admin'];
    const targetDash = primaryDashboardPath();
    if (dashboardRoutes.includes(location.pathname) || hasRole('ADMIN')) {
      return <Navigate to={targetDash} replace />;
    }
    return (
      <div className="container" style={{ padding: '72px 24px', textAlign: 'center' }}>
        <div className="card card-padded" style={{ maxWidth: 520, margin: '0 auto' }}>
          <h2 style={{ color: 'var(--navy)', marginTop: 0 }}>Role Update Needed</h2>
          <p style={{ color: 'var(--text-secondary)' }}>
            This section requires the <strong>{roles.join(' or ')}</strong> role. Enable it in Profile Settings or return to your dashboard.
          </p>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link to={targetDash} className="btn btn-outline">Go to My Dashboard</Link>
            <Link to="/settings" className="btn btn-navy">Open Profile &amp; Roles</Link>
          </div>
        </div>
      </div>
    );
  }

  return children;
}
