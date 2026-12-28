import React, { useState, useEffect, useCallback } from 'react';
import { NavLink, Outlet, useLocation, useNavigate, Link } from 'react-router-dom';
import {
  LayoutDashboard, Package, FolderTree, ShoppingBag, Users,
  BarChart3, Settings, LogOut, Gift, Bell, Menu, X, ExternalLink
} from 'lucide-react';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { adminFetch, getAdminToken } from '../../config/api';
import { getSocket } from '../../config/socket';
import { formatDateTime } from '../../constants/orderStatus';
import './Admin.css';

const NAV_ITEMS = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/products', label: 'Products', icon: Package },
  { to: '/admin/categories', label: 'Categories', icon: FolderTree },
  { to: '/admin/orders', label: 'Orders', icon: ShoppingBag, showOrderBadge: true },
  { to: '/admin/customers', label: 'Customers', icon: Users },
  { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/admin/settings', label: 'Settings', icon: Settings }
];

const TITLE_MAP = {
  '/admin/dashboard': 'Dashboard Overview',
  '/admin/products': 'Product Management',
  '/admin/categories': 'Category Management',
  '/admin/orders': 'Order Management',
  '/admin/customers': 'Customers',
  '/admin/analytics': 'Sales Analytics',
  '/admin/settings': 'Store Settings'
};

export default function AdminLayout() {
  const { admin, logout } = useAdminAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [liveToast, setLiveToast] = useState(null);

  const loadNotifications = useCallback(async () => {
    try {
      const data = await adminFetch('/api/admin/notifications?limit=25');
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch (_err) {
      // non-fatal
    }
  }, []);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  // Real-time Socket.IO listener for new orders + polling fallback
  useEffect(() => {
    const socket = getSocket();

    const joinAdminRoom = () => {
      const token = getAdminToken();
      if (token) {
        socket.emit('admin:join', { token });
      }
    };

    const handleNewOrder = (payload) => {
      if (payload?.notification) {
        setNotifications((prev) => [payload.notification, ...prev.slice(0, 29)]);
        setUnreadCount((c) => c + 1);
        setLiveToast({
          title: payload.notification.title,
          message: payload.notification.message,
          orderId: payload.order?.orderId
        });
        setTimeout(() => setLiveToast(null), 6000);
      }
    };

    if (socket.connected) joinAdminRoom();
    socket.on('connect', joinAdminRoom);
    socket.on('order:new', handleNewOrder);

    const poll = setInterval(loadNotifications, 25000);

    return () => {
      socket.emit('admin:leave');
      socket.off('connect', joinAdminRoom);
      socket.off('order:new', handleNewOrder);
      clearInterval(poll);
    };
  }, [loadNotifications]);

  const handleMarkRead = async (notif) => {
    if (!notif.isRead) {
      try {
        await adminFetch(`/api/admin/notifications/${notif._id}/read`, { method: 'PATCH' });
        setNotifications((prev) =>
          prev.map((n) => (n._id === notif._id ? { ...n, isRead: true } : n))
        );
        setUnreadCount((c) => Math.max(0, c - 1));
      } catch (_err) {
        // ignore
      }
    }
    setNotifOpen(false);
    if (notif.orderId) {
      navigate(`/admin/orders?search=${encodeURIComponent(notif.orderId)}`);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await adminFetch('/api/admin/notifications/read-all', { method: 'PATCH' });
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch (_err) {
      // ignore
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login', { replace: true });
  };

  const pageTitle = TITLE_MAP[location.pathname] || 'Admin Panel';

  return (
    <div className="admin-shell">
      {sidebarOpen && (
        <div className="admin-sidebar-backdrop" onClick={() => setSidebarOpen(false)} />
      )}

      <aside className={`admin-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="admin-sidebar-brand">
          <div className="admin-brand-logo">
            <div className="admin-brand-icon">
              <Gift size={20} />
            </div>
            <div>
              <div className="admin-brand-text">Jnapika</div>
              <div className="admin-brand-sub">Admin Studio</div>
            </div>
          </div>
          <button
            className="admin-menu-btn"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close menu"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="admin-nav">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) => `admin-nav-link ${isActive ? 'active' : ''}`}
              >
                <Icon size={18} />
                <span>{item.label}</span>
                {item.showOrderBadge && unreadCount > 0 && (
                  <span className="admin-nav-badge">{unreadCount}</span>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="admin-sidebar-footer">
          <button onClick={handleLogout} className="admin-logout-btn">
            <LogOut size={17} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <div className="admin-topbar-left">
            <button
              className="admin-menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={20} />
            </button>
            <h1 className="admin-topbar-title">{pageTitle}</h1>
          </div>

          <div className="admin-topbar-right">
            <Link to="/" className="admin-store-link" target="_blank" rel="noreferrer">
              <span>View Store</span>
              <ExternalLink size={13} />
            </Link>

            <div className="admin-notif-wrap">
              <button
                className="admin-notif-btn"
                onClick={() => setNotifOpen((o) => !o)}
                title="Notifications"
              >
                <Bell size={18} />
                {unreadCount > 0 && (
                  <span className="admin-notif-badge">{unreadCount > 99 ? '99+' : unreadCount}</span>
                )}
              </button>

              {notifOpen && (
                <div className="admin-notif-dropdown">
                  <div className="admin-notif-head">
                    <strong style={{ fontSize: '0.88rem' }}>
                      Notifications ({unreadCount} new)
                    </strong>
                    {unreadCount > 0 && (
                      <button
                        onClick={handleMarkAllRead}
                        style={{ fontSize: '0.75rem', color: '#d95e68', fontWeight: 700 }}
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="admin-notif-list">
                    {notifications.length === 0 ? (
                      <div style={{ padding: '1.5rem', textAlign: 'center', color: '#888', fontSize: '0.85rem' }}>
                        No notifications yet.
                      </div>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n._id}
                          className={`admin-notif-item ${!n.isRead ? 'unread' : ''}`}
                          onClick={() => handleMarkRead(n)}
                        >
                          <div style={{ fontWeight: 700, fontSize: '0.83rem', color: '#2d2b2b' }}>
                            {n.title}
                          </div>
                          <div style={{ fontSize: '0.78rem', color: '#555', margin: '2px 0' }}>
                            {n.message}
                          </div>
                          <div style={{ fontSize: '0.7rem', color: '#999' }}>
                            {formatDateTime(n.createdAt)}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="admin-user-chip">
              <div className="admin-user-avatar">
                {admin?.name ? admin.name.charAt(0).toUpperCase() : 'A'}
              </div>
              <div className="admin-user-meta">
                <span className="admin-user-name">{admin?.name || 'Admin'}</span>
                <span className="admin-user-role">{admin?.role || 'admin'}</span>
              </div>
            </div>
          </div>
        </header>

        <main className="admin-content">
          <Outlet context={{ refreshNotifications: loadNotifications, unreadCount }} />
        </main>
      </div>

      {liveToast && (
        <div
          className="admin-live-toast"
          onClick={() => {
            if (liveToast.orderId) {
              navigate(`/admin/orders?search=${encodeURIComponent(liveToast.orderId)}`);
            }
            setLiveToast(null);
          }}
          style={{ cursor: 'pointer' }}
        >
          <Bell size={20} color="#f8a1a8" />
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>{liveToast.title}</div>
            <div style={{ fontSize: '0.78rem', opacity: 0.88 }}>{liveToast.message}</div>
          </div>
        </div>
      )}
    </div>
  );
}
