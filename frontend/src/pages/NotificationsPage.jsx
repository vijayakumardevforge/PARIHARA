import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bell, CheckCircle2, AlertTriangle, Info, ArrowLeft, HeartHandshake, ArrowRight } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
import { notificationApi } from '../api/services';
import { getApiError } from '../api/client';
import { timeAgo } from '../utils/format';

function getNotifStyle(type = '') {
  if (type.includes('APPROVED') || type.includes('ACTIVE') || type.includes('COMPLETED') || type.includes('RESUMED')) {
    return { bg: 'var(--green-soft)', color: 'var(--green)', Icon: CheckCircle2 };
  }
  if (type.includes('CHANGES') || type.includes('SUSPENDED') || type.includes('REJECTED') || type.includes('COMPLAINT')) {
    return { bg: 'var(--orange-soft)', color: 'var(--orange)', Icon: AlertTriangle };
  }
  if (type.includes('SUPPORT')) {
    return { bg: 'var(--sage-soft)', color: 'var(--forest)', Icon: HeartHandshake };
  }
  return { bg: 'var(--cream)', color: 'var(--forest)', Icon: Info };
}

export function NotificationsPage() {
  const { setUnreadCount, primaryDashboardPath } = useAuth();
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await notificationApi.list({ page: 0, size: 50 });
      setItems(Array.isArray(res?.items) ? res.items : []);
      setUnread(res?.unreadCount || 0);
      setUnreadCount(res?.unreadCount || 0);
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const getActionRoute = (n) => {
    if (n.type === 'SUPPORT_ACKNOWLEDGED') {
      return { path: '/recipient', state: { tab: 'claims' }, label: 'Confirm / Review Claim' };
    }
    if (n.type === 'COMPLAINT_SUBMITTED') {
      return { path: '/admin', state: { tab: 'complaints' }, label: 'Open Moderation Queue' };
    }
    if (n.type === 'COMPLAINT_UPDATED') {
      return { path: '/donor', state: null, label: 'Go to Dashboard' };
    }
    if (n.referenceId) {
      return { path: `/campaigns/${n.referenceId}`, state: null, label: 'Open Campaign' };
    }
    return null;
  };

  const handleNotificationClick = async (n) => {
    if (!n.read) {
      try {
        await notificationApi.markRead(n.id);
        setItems((prev) => prev.map((x) => (x.id === n.id ? { ...x, read: true } : x)));
        const next = Math.max(0, unread - 1);
        setUnread(next);
        setUnreadCount(next);
      } catch {
        // ignore mark-read errors and continue navigation
      }
    }
    const target = getActionRoute(n);
    if (target) {
      navigate(target.path, target.state ? { state: target.state } : undefined);
    }
  };

  const markAll = async () => {
    try {
      await notificationApi.markAllRead();
      setItems((prev) => prev.map((x) => ({ ...x, read: true })));
      setUnread(0);
      setUnreadCount(0);
    } catch (err) {
      setError(getApiError(err));
    }
  };

  return (
    <div style={{ minHeight: '100vh', paddingBottom: 60 }}>
      <Navbar minimal />

      <div className="container" style={{ maxWidth: 720, paddingTop: 28 }}>
        <Link
          to={primaryDashboardPath()}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13.5, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 16 }}
        >
          <ArrowLeft size={16} /> Back to Dashboard
        </Link>

        <div className="card card-padded">
          <div className="section-header" style={{ marginBottom: 18 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Bell size={20} color="var(--forest)" />
              <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: 'var(--forest)' }}>
                Notifications
              </h1>
              {unread > 0 && <span className="badge badge-warning">{unread} unread</span>}
            </div>
            {unread > 0 && (
              <button type="button" className="btn btn-outline btn-sm btn-rect" onClick={markAll}>
                Mark all as read
              </button>
            )}
          </div>

          {error && <div className="notice-error" style={{ marginBottom: 14 }}>{error}</div>}

          {loading ? (
            <div className="empty-state"><div className="spinner" /></div>
          ) : items.length === 0 ? (
            <div className="empty-state">
              <Bell size={34} color="var(--text-muted)" style={{ margin: '0 auto 10px' }} />
              <p style={{ margin: 0 }}>You&apos;re all caught up — no notifications yet.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {items.map((n) => {
                const { bg, color, Icon } = getNotifStyle(n.type);
                const actionTarget = getActionRoute(n);
                return (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => handleNotificationClick(n)}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: 14,
                      textAlign: 'left',
                      width: '100%',
                      padding: 14,
                      borderRadius: 12,
                      border: n.read ? '1px solid var(--border)' : '1.5px solid var(--sage)',
                      background: n.read ? '#ffffff' : 'var(--cream)',
                      cursor: actionTarget || !n.read ? 'pointer' : 'default',
                      transition: 'border-color 0.15s ease',
                    }}
                  >
                    <div
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: '50%',
                        background: bg,
                        color,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <Icon size={18} />
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                        <span style={{ fontWeight: n.read ? 600 : 700, fontSize: 14, color: 'var(--forest)' }}>
                          {n.title}
                        </span>
                        <span style={{ fontSize: 12, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                          {timeAgo(n.createdAt)}
                        </span>
                      </div>
                      <p style={{ margin: '4px 0 0', fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                        {n.message}
                      </p>
                      {actionTarget && (
                        <div
                          style={{
                            marginTop: 8,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                            fontSize: 12.5,
                            fontWeight: 650,
                            color: 'var(--orange-hover)',
                          }}
                        >
                          {actionTarget.label} <ArrowRight size={13} />
                        </div>
                      )}
                    </div>
                    {!n.read && (
                      <span
                        style={{
                          width: 8,
                          height: 8,
                          borderRadius: '50%',
                          background: 'var(--orange)',
                          marginTop: 6,
                          flexShrink: 0,
                        }}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
