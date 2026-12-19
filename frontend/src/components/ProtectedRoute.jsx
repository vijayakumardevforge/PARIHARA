import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function ProtectedRoute({ roles, children }) {
  const { isAuthenticated, loading, hasRole } = useAuth();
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
    return (
      <div className="container" style={{ padding: '72px 24px', textAlign: 'center' }}>
        <div className="card card-padded" style={{ maxWidth: 520, margin: '0 auto' }}>
          <h2 style={{ color: 'var(--navy)', marginTop: 0 }}>Access Restricted</h2>
          <p style={{ color: 'var(--text-secondary)' }}>
            This section requires the <strong>{roles.join(' or ')}</strong> role. You can update your Donor/Recipient roles in Profile Settings.
          </p>
          <a href="/settings" className="btn btn-navy">Open Profile & Roles</a>
        </div>
      </div>
    );
  }

  return children;
}
