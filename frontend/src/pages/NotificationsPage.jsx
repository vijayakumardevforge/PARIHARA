import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCircle2, AlertTriangle, Info, ArrowLeft, HeartHandshake } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
import { notificationApi } from '../api/services';
import { getApiError } from '../api/client';
import { timeAgo } from '../utils/format';

function getNotifStyle(type = '') {
  if (type.includes('APPROVED') || type.includes('ACTIVE') || type.includes('COMPLETED') || type.includes('RESUMED')) {
    return { bg: '#e8f8ee', color: '#16a34a', Icon: CheckCircle2 };
  }
  if (type.includes('CHANGES') || type.includes('SUSPENDED') || type.includes('REJECTED') || type.includes('COMPLAINT')) {
    return { bg: '#fff5e8', color: '#f5941d', Icon: AlertTriangle };
  }
  if (type.includes('SUPPORT')) {
    return { bg: '#e6f0fb', color: '#0f3a63', Icon: HeartHandshake };
  }
  return { bg: '#f3e8ff', color: '#7c3aed', Icon: Info };
}

export function NotificationsPage() {
  const { setUnreadCount, primaryDashboardPath } = useAuth();
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await notificationApi.list({ page: 0, size: 50 });
      setItems(res.items || []);
      setUnread(res.unreadCount || 0);
      setUnreadCount(res.unreadCount || 0);
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const markOne = async (n) => {
    if (n.read) return;
    try {
      await notificationApi.markRead(n.id);
      setItems((prev) => prev.map((x) => (x.id === n.id ? { ...x, read: true } : x)));
      const next = Math.max(0, unread - 1);
      setUnread(next);
      setUnreadCount(next);
    } catch {
      // ignore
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

      <div className="container" style={{ maxWidth: 680, paddingTop: 28 }}>
        <Link
          to={primaryDashboardPath()}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13.5, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 16 }}
        >
          <ArrowLeft size={16} /> Back to Dashboard
        </Link>

        <div className="card card-padded">
          <div className="section-header" style={{ marginBottom: 18 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Bell size={20} color="#0f3a63" />
              <h1 style={{ margin: 0, fontSize: 22, fontWeight: 800, color: 'var(--navy)' }}>
                Notifications
              </h1>
              {unread > 0 && <span className="badge badge-warning">{unread} unread</span>}
            </div>
            {unread > 0 && (
              <button type="button" className="btn btn-ghost btn-sm" onClick={markAll}>
                Mark all as read
              </button>
            )}
          </div>

          {error && <div className="notice-error" style={{ marginBottom: 14 }}>{error}</div>}

          {loading ? (
            <div className="empty-state"><div className="spinner" /></div>
          ) : items.length === 0 ? (
            <div className="empty-state">
              <Bell size={34} color="#94a3b8" style={{ margin: '0 auto 10px' }} />
              <p style={{ margin: 0 }}>You&apos;re all caught up — no notifications yet.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {items.map((n) => {
                const { bg, color, Icon } = getNotifStyle(n.type);
                return (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => markOne(n)}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: 14,
                      textAlign: 'left',
                      width: '100%',
                      padding: 14,
                      borderRadius: 14,
                      border: n.read ? '1px solid var(--border)' : '1.5px solid #bfdbfe',
                      background: n.read ? '#fff' : '#f4f9ff',
                      cursor: n.read ? 'default' : 'pointer',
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
                        <span style={{ fontWeight: n.read ? 600 : 700, fontSize: 14, color: 'var(--navy)' }}>
                          {n.title}
                        </span>
                        <span style={{ fontSize: 12, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                          {timeAgo(n.createdAt)}
                        </span>
                      </div>
                      <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                        {n.message}
                      </p>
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
