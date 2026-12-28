import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Package, ShoppingBag, Clock, CheckCircle2, IndianRupee,
  AlertTriangle, Sparkles, ArrowRight, RefreshCw
} from 'lucide-react';
import { adminFetch, resolveImageUrl } from '../../config/api';
import { getSocket } from '../../config/socket';
import {
  getStatusBadgeStyle,
  getPaymentBadgeStyle,
  formatCurrency,
  formatDateTime
} from '../../constants/orderStatus';

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminFetch('/api/admin/dashboard');
      setData(res);
    } catch (err) {
      setError(err.message || 'Failed to load dashboard overview.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
    const socket = getSocket();
    const onNewOrder = () => loadDashboard();
    socket.on('order:new', onNewOrder);
    return () => {
      socket.off('order:new', onNewOrder);
    };
  }, [loadDashboard]);

  if (loading && !data) {
    return <div className="admin-card admin-empty">Loading dashboard overview...</div>;
  }

  if (error && !data) {
    return (
      <div className="admin-alert error">
        <span>{error}</span>
        <button className="btn-admin-secondary" onClick={loadDashboard}>Retry</button>
      </div>
    );
  }

  const s = data?.stats || {};
  const recentOrders = data?.recentOrders || [];
  const statusBreakdown = data?.statusBreakdown || [];
  const lowStock = data?.lowStockProducts || [];
  const totalForBar = Math.max(s.totalOrders || 0, 1);

  const KPI_CARDS = [
    {
      label: 'Total Products',
      value: s.totalProducts ?? 0,
      sub: `${s.availableProducts ?? 0} active in store`,
      icon: Package,
      bg: '#fff0ed',
      color: '#d95e68'
    },
    {
      label: 'Total Orders',
      value: s.totalOrders ?? 0,
      sub: `${s.cancelledOrders ?? 0} cancelled`,
      icon: ShoppingBag,
      bg: '#eff6ff',
      color: '#1d4ed8'
    },
    {
      label: 'New Orders',
      value: s.newOrders ?? 0,
      sub: 'Awaiting confirmation',
      icon: Sparkles,
      bg: '#fce7f3',
      color: '#be185d'
    },
    {
      label: 'Pending Orders',
      value: s.pendingOrders ?? 0,
      sub: 'Active in progress',
      icon: Clock,
      bg: '#fef3c7',
      color: '#b45309'
    },
    {
      label: 'Completed Orders',
      value: s.completedOrders ?? 0,
      sub: 'Delivered & picked up',
      icon: CheckCircle2,
      bg: '#ecfdf5',
      color: '#047857'
    },
    {
      label: 'Total Revenue',
      value: formatCurrency(s.totalRevenue ?? 0),
      sub: `${formatCurrency(s.paidRevenue ?? 0)} marked paid`,
      icon: IndianRupee,
      bg: '#f3e8ff',
      color: '#7e22ce'
    }
  ];

  return (
    <div>
      <div className="admin-toolbar">
        <div>
          <p style={{ fontSize: '0.88rem', color: '#777' }}>
            Live overview of your Jnapika store performance and incoming orders.
          </p>
        </div>
        <button className="btn-admin-ghost" onClick={loadDashboard} disabled={loading}>
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      {/* KPI Grid */}
      <div className="admin-stats-grid">
        {KPI_CARDS.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="admin-stat-card">
              <div>
                <div className="admin-stat-label">{card.label}</div>
                <div className="admin-stat-value">{card.value}</div>
                <div className="admin-stat-sub">{card.sub}</div>
              </div>
              <div className="admin-stat-icon" style={{ background: card.bg, color: card.color }}>
                <Icon size={20} />
              </div>
            </div>
          );
        })}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))', gap: '1.1rem', marginBottom: '1.25rem' }}>
        {/* Order Status Breakdown */}
        <div className="admin-card">
          <div className="admin-card-header">
            <h2 className="admin-card-title">Order Statistics by Status</h2>
            <Link to="/admin/analytics" style={{ fontSize: '0.8rem', color: '#d95e68', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
              Analytics <ArrowRight size={13} />
            </Link>
          </div>
          {statusBreakdown.length === 0 ? (
            <div className="admin-empty" style={{ padding: '1.5rem' }}>No order data yet.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {statusBreakdown.map((row) => {
                const badge = getStatusBadgeStyle(row.status);
                const pct = Math.round((row.count / totalForBar) * 100);
                return (
                  <div key={row.status}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: '4px' }}>
                      <span style={{ fontWeight: 600 }}>{row.status}</span>
                      <span style={{ color: '#666' }}>
                        <strong>{row.count}</strong> ({pct}%) • {formatCurrency(row.amount)}
                      </span>
                    </div>
                    <div style={{ height: '8px', background: '#f5ecee', borderRadius: '999px', overflow: 'hidden' }}>
                      <div style={{ width: `${Math.max(pct, 4)}%`, height: '100%', background: badge.color, borderRadius: '999px' }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Low Stock & Integration Health */}
        <div className="admin-card">
          <div className="admin-card-header">
            <h2 className="admin-card-title">Store Alerts & Status</h2>
            <Link to="/admin/settings" style={{ fontSize: '0.8rem', color: '#d95e68', fontWeight: 700 }}>
              Settings
            </Link>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '1rem' }}>
            <span
              className="admin-badge"
              style={{
                background: data?.integrations?.emailConfigured ? '#ecfdf5' : '#fef3c7',
                color: data?.integrations?.emailConfigured ? '#047857' : '#92400e',
                borderColor: data?.integrations?.emailConfigured ? '#a7f3d0' : '#fde68a'
              }}
            >
              Email SMTP: {data?.integrations?.emailConfigured ? 'Connected' : 'Not configured'}
            </span>
            <span
              className="admin-badge"
              style={{
                background: data?.integrations?.googleSheetsConfigured ? '#ecfdf5' : '#f3f4f6',
                color: data?.integrations?.googleSheetsConfigured ? '#047857' : '#4b5563',
                borderColor: data?.integrations?.googleSheetsConfigured ? '#a7f3d0' : '#e5e7eb'
              }}
            >
              Sheets Backup: {data?.integrations?.googleSheetsConfigured ? 'Active' : 'Optional / Off'}
            </span>
          </div>

          <h4 style={{ fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.04em', color: '#888', marginBottom: '0.55rem', display: 'flex', alignItems: 'center', gap: '5px' }}>
            <AlertTriangle size={14} color="#d97706" /> Low Stock Products (≤ 5)
          </h4>
          {lowStock.length === 0 ? (
            <p style={{ fontSize: '0.84rem', color: '#047857', background: '#ecfdf5', padding: '0.65rem 0.85rem', borderRadius: '10px' }}>
              All active products are well stocked!
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {lowStock.map((p) => (
                <div key={p._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.5rem 0.7rem', background: '#fff9f5', border: '1px solid #fde68a', borderRadius: '10px', fontSize: '0.84rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                    {p.image && (
                      <img src={resolveImageUrl(p.image)} alt={p.name} style={{ width: '32px', height: '32px', borderRadius: '6px', objectFit: 'cover' }} />
                    )}
                    <span style={{ fontWeight: 600 }}>{p.name}</span>
                  </div>
                  <strong style={{ color: '#b45309' }}>{p.stockQuantity} left</strong>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Orders */}
      <div className="admin-card">
        <div className="admin-card-header">
          <h2 className="admin-card-title">Recent Orders</h2>
          <Link to="/admin/orders" className="btn-admin-secondary">
            Manage All Orders <ArrowRight size={14} />
          </Link>
        </div>

        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Order ID</th>
                <th>Customer</th>
                <th>Items</th>
                <th>Total</th>
                <th>Payment</th>
                <th>Status</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {recentOrders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="admin-empty">
                    No orders received yet. New customer orders will appear here automatically.
                  </td>
                </tr>
              ) : (
                recentOrders.map((o) => {
                  const st = getStatusBadgeStyle(o.orderStatus);
                  const pay = getPaymentBadgeStyle(o.paymentStatus);
                  return (
                    <tr key={o._id}>
                      <td>
                        <Link to={`/admin/orders?search=${encodeURIComponent(o.orderId)}`} style={{ fontWeight: 700, color: '#d95e68' }}>
                          #{o.orderId}
                        </Link>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{o.customerName}</div>
                        <div style={{ fontSize: '0.75rem', color: '#888' }}>{o.customerPhone}</div>
                      </td>
                      <td>{(o.items || []).reduce((acc, i) => acc + (i.quantity || 1), 0)} item(s)</td>
                      <td><strong>{formatCurrency(o.totalAmount)}</strong></td>
                      <td>
                        <span className="admin-badge" style={{ background: pay.bg, color: pay.color, borderColor: pay.border }}>
                          {o.paymentStatus}
                        </span>
                      </td>
                      <td>
                        <span className="admin-badge" style={{ background: st.bg, color: st.color, borderColor: st.border }}>
                          {o.orderStatus}
                        </span>
                      </td>
                      <td style={{ fontSize: '0.78rem', color: '#666', whiteSpace: 'nowrap' }}>
                        {formatDateTime(o.createdAt)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
