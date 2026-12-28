import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams, useOutletContext } from 'react-router-dom';
import {
  Search, Eye, X, Clock, MapPin, Phone, Mail, CheckCircle2, RefreshCw
} from 'lucide-react';
import { adminFetch, resolveImageUrl } from '../../config/api';
import { getSocket } from '../../config/socket';
import {
  ORDER_STATUS_LIST,
  getStatusBadgeStyle,
  getPaymentBadgeStyle,
  formatCurrency,
  formatDateTime
} from '../../constants/orderStatus';

export default function OrdersPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { refreshNotifications } = useOutletContext() || {};

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [feedback, setFeedback] = useState(null);

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [statusNote, setStatusNote] = useState('');
  const [adminNotes, setAdminNotes] = useState('');
  const [updating, setUpdating] = useState(false);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ limit: '50' });
      if (statusFilter !== 'all') qs.set('status', statusFilter);
      if (search.trim()) qs.set('search', search.trim());
      if (dateFrom) qs.set('dateFrom', dateFrom);
      if (dateTo) qs.set('dateTo', dateTo);

      const data = await adminFetch(`/api/orders/admin/all?${qs.toString()}`);
      setOrders(data.orders || []);
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Failed to load orders.' });
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search, dateFrom, dateTo]);

  useEffect(() => {
    const t = setTimeout(loadOrders, 200);
    return () => clearTimeout(t);
  }, [loadOrders]);

  // Auto-refresh orders when new order arrives via Socket.IO
  useEffect(() => {
    const socket = getSocket();
    const onNewOrder = () => {
      loadOrders();
      if (refreshNotifications) refreshNotifications();
    };
    socket.on('order:new', onNewOrder);
    return () => socket.off('order:new', onNewOrder);
  }, [loadOrders, refreshNotifications]);

  const openOrderDetail = async (order) => {
    try {
      const data = await adminFetch(`/api/orders/admin/${order._id}`);
      setSelectedOrder(data.order);
      setAdminNotes(data.order.adminNotes || '');
      setStatusNote('');
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Unable to load order details.' });
    }
  };

  const handleStatusUpdate = async (orderId, nextStatus) => {
    if (nextStatus === 'Cancelled') {
      const confirmed = window.confirm('Are you sure you want to cancel this order? Stock will be restored.');
      if (!confirmed) return;
    }

    setUpdating(true);
    try {
      const data = await adminFetch(`/api/orders/admin/${orderId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus, note: statusNote.trim() })
      });

      const emailNote = data.emailDelivery?.sent
        ? ' Email notification sent to customer.'
        : ' (Real-time update pushed; SMTP email not configured.)';

      setFeedback({
        type: 'success',
        text: `Order updated to "${nextStatus}".${emailNote}`
      });

      setSelectedOrder(data.order);
      setStatusNote('');
      loadOrders();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Status transition rejected.' });
    } finally {
      setUpdating(false);
    }
  };

  const handlePaymentUpdate = async (orderId, paymentStatus) => {
    setUpdating(true);
    try {
      const data = await adminFetch(`/api/orders/admin/${orderId}/payment`, {
        method: 'PATCH',
        body: JSON.stringify({ paymentStatus })
      });
      setSelectedOrder(data.order);
      setFeedback({ type: 'success', text: `Payment marked as "${paymentStatus}".` });
      loadOrders();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Failed to update payment.' });
    } finally {
      setUpdating(false);
    }
  };

  const handleSaveNotes = async () => {
    if (!selectedOrder) return;
    setUpdating(true);
    try {
      await adminFetch(`/api/orders/admin/${selectedOrder._id}/notes`, {
        method: 'PATCH',
        body: JSON.stringify({ adminNotes })
      });
      setFeedback({ type: 'success', text: 'Internal notes saved.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Failed to save notes.' });
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div>
      {feedback && (
        <div className={`admin-alert ${feedback.type}`}>
          <span>{feedback.text}</span>
          <button onClick={() => setFeedback(null)}><X size={15} /></button>
        </div>
      )}

      <div className="admin-card">
        <div className="admin-toolbar">
          <div className="admin-toolbar-group">
            <div className="admin-search-box">
              <Search size={16} />
              <input
                type="text"
                className="admin-input"
                placeholder="Order ID, customer, phone..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  if (searchParams.has('search')) setSearchParams({});
                }}
              />
            </div>

            <select className="admin-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="all">All Statuses</option>
              {ORDER_STATUS_LIST.map((st) => (
                <option key={st} value={st}>{st}</option>
              ))}
            </select>

            <input type="date" className="admin-input" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} title="From date" />
            <input type="date" className="admin-input" value={dateTo} onChange={(e) => setDateTo(e.target.value)} title="To date" />
          </div>

          <button className="btn-admin-ghost" onClick={loadOrders} disabled={loading}>
            <RefreshCw size={14} /> Refresh
          </button>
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
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={8} className="admin-empty">Loading orders...</td></tr>
              ) : orders.length === 0 ? (
                <tr><td colSpan={8} className="admin-empty">No orders match the current filters.</td></tr>
              ) : (
                orders.map((ord) => {
                  const st = getStatusBadgeStyle(ord.orderStatus);
                  const pay = getPaymentBadgeStyle(ord.paymentStatus);
                  return (
                    <tr key={ord._id}>
                      <td><strong style={{ color: '#d95e68' }}>#{ord.orderId}</strong></td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{ord.customerName}</div>
                        <div style={{ fontSize: '0.75rem', color: '#888' }}>{ord.customerPhone}</div>
                      </td>
                      <td>{(ord.items || []).reduce((s, i) => s + (i.quantity || 1), 0)} item(s)</td>
                      <td><strong>{formatCurrency(ord.totalAmount)}</strong></td>
                      <td>
                        <span className="admin-badge" style={{ background: pay.bg, color: pay.color, borderColor: pay.border }}>
                          {ord.paymentStatus}
                        </span>
                      </td>
                      <td>
                        <span className="admin-badge" style={{ background: st.bg, color: st.color, borderColor: st.border }}>
                          {ord.orderStatus}
                        </span>
                      </td>
                      <td style={{ fontSize: '0.78rem', color: '#666', whiteSpace: 'nowrap' }}>
                        {formatDateTime(ord.createdAt)}
                      </td>
                      <td>
                        <button className="btn-admin-secondary" onClick={() => openOrderDetail(ord)}>
                          <Eye size={14} /> Manage
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Order Detail & Status Management Modal */}
      {selectedOrder && (
        <div className="admin-modal-overlay" onClick={() => setSelectedOrder(null)}>
          <div className="admin-modal-box" style={{ maxWidth: '780px' }} onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-header">
              <div>
                <h3>Order #{selectedOrder.orderId}</h3>
                <div style={{ fontSize: '0.76rem', color: '#888' }}>
                  Placed on {formatDateTime(selectedOrder.createdAt)}
                </div>
              </div>
              <button onClick={() => setSelectedOrder(null)}><X size={20} /></button>
            </div>

            <div className="admin-modal-body">
              {/* Status Action Bar */}
              <div
                style={{
                  background: '#fff7f5',
                  border: '1px solid #f5d0d4',
                  borderRadius: '14px',
                  padding: '1rem',
                  marginBottom: '1.1rem'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.7rem' }}>
                  <div>
                    <span style={{ fontSize: '0.74rem', color: '#888', textTransform: 'uppercase', fontWeight: 700 }}>Current Status</span>
                    <div style={{ marginTop: '3px' }}>
                      {(() => {
                        const st = getStatusBadgeStyle(selectedOrder.orderStatus);
                        return (
                          <span className="admin-badge" style={{ background: st.bg, color: st.color, borderColor: st.border, fontSize: '0.8rem', padding: '0.3rem 0.8rem' }}>
                            {selectedOrder.orderStatus}
                          </span>
                        );
                      })()}
                    </div>
                  </div>
                  <div>
                    <span style={{ fontSize: '0.74rem', color: '#888', textTransform: 'uppercase', fontWeight: 700, display: 'block', marginBottom: '3px' }}>
                      Payment Status
                    </span>
                    <select
                      className="admin-select"
                      value={selectedOrder.paymentStatus}
                      disabled={updating}
                      onChange={(e) => handlePaymentUpdate(selectedOrder._id, e.target.value)}
                    >
                      <option value="Pending">Pending</option>
                      <option value="Paid">Paid</option>
                      <option value="Refunded">Refunded</option>
                      <option value="Failed">Failed</option>
                    </select>
                  </div>
                </div>

                {(selectedOrder.allowedNextStatuses || []).length > 0 ? (
                  <div>
                    <input
                      className="admin-input"
                      style={{ width: '100%', marginBottom: '0.65rem' }}
                      placeholder="Optional note / cancellation reason for this update..."
                      value={statusNote}
                      onChange={(e) => setStatusNote(e.target.value)}
                    />
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                      {selectedOrder.allowedNextStatuses.map((nextSt) => (
                        <button
                          key={nextSt}
                          disabled={updating}
                          onClick={() => handleStatusUpdate(selectedOrder._id, nextSt)}
                          className={nextSt === 'Cancelled' ? 'btn-admin-danger' : 'btn-admin-primary'}
                        >
                          <CheckCircle2 size={14} /> Move to {nextSt}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <p style={{ fontSize: '0.82rem', color: '#666', fontStyle: 'italic' }}>
                    This order is in a terminal state ({selectedOrder.orderStatus}). No further status changes are allowed.
                  </p>
                )}
              </div>

              {/* Customer & Items Grid */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1rem', marginBottom: '1rem' }}>
                <div style={{ border: '1px solid #f2e0e2', borderRadius: '12px', padding: '0.9rem' }}>
                  <h4 style={{ fontSize: '0.85rem', marginBottom: '0.6rem', color: '#2d2b2b' }}>Customer Details</h4>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', fontSize: '0.84rem' }}>
                    <strong>{selectedOrder.customerName}</strong>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#555' }}>
                      <Phone size={13} color="#d95e68" /> {selectedOrder.customerPhone}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#555' }}>
                      <Mail size={13} color="#d95e68" /> {selectedOrder.customerEmail || 'Not provided'}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '6px', color: '#555' }}>
                      <MapPin size={13} color="#d95e68" style={{ marginTop: '3px', flexShrink: 0 }} />
                      <span>{selectedOrder.deliveryAddress}</span>
                    </div>
                    {selectedOrder.customNotes && (
                      <div style={{ marginTop: '0.35rem', padding: '0.5rem 0.65rem', background: '#fff9f7', borderRadius: '8px', fontSize: '0.8rem' }}>
                        <strong>Notes:</strong> {selectedOrder.customNotes}
                      </div>
                    )}
                  </div>
                </div>

                <div style={{ border: '1px solid #f2e0e2', borderRadius: '12px', padding: '0.9rem' }}>
                  <h4 style={{ fontSize: '0.85rem', marginBottom: '0.6rem', color: '#2d2b2b' }}>Ordered Items</h4>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    {(selectedOrder.items || []).map((item, idx) => (
                      <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', fontSize: '0.83rem', paddingBottom: '0.45rem', borderBottom: '1px dashed #f3e0e2' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          {item.image && (
                            <img src={resolveImageUrl(item.image)} alt={item.name} style={{ width: '34px', height: '34px', borderRadius: '6px', objectFit: 'cover' }} />
                          )}
                          <div>
                            <div style={{ fontWeight: 600 }}>{item.name}</div>
                            <div style={{ fontSize: '0.73rem', color: '#888' }}>
                              Qty {item.quantity} × {formatCurrency(item.unitPrice)}
                              {item.customNotes ? ` • "${item.customNotes}"` : ''}
                            </div>
                          </div>
                        </div>
                        <strong>{formatCurrency(item.totalPrice)}</strong>
                      </div>
                    ))}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.65rem', fontSize: '0.95rem' }}>
                    <span>Total ({selectedOrder.paymentMethod})</span>
                    <strong style={{ color: '#d95e68' }}>{formatCurrency(selectedOrder.totalAmount)}</strong>
                  </div>
                </div>
              </div>

              {/* Status History */}
              <div style={{ border: '1px solid #f2e0e2', borderRadius: '12px', padding: '0.9rem', marginBottom: '1rem' }}>
                <h4 style={{ fontSize: '0.85rem', marginBottom: '0.65rem' }}>Status History</h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                  {(selectedOrder.statusHistory || []).slice().reverse().map((h, i) => (
                    <div key={i} style={{ display: 'flex', gap: '0.6rem', fontSize: '0.82rem' }}>
                      <div style={{ width: '9px', height: '9px', borderRadius: '999px', background: '#d95e68', marginTop: '5px', flexShrink: 0 }} />
                      <div>
                        <strong>{h.status}</strong> <span style={{ color: '#888' }}>by {h.updatedByName || 'System'}</span>
                        <div style={{ color: '#555' }}>{h.message}{h.note ? ` — "${h.note}"` : ''}</div>
                        <div style={{ fontSize: '0.72rem', color: '#999', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          <Clock size={11} /> {formatDateTime(h.timestamp)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Internal Admin Notes */}
              <div className="admin-form-group">
                <label>Internal Admin Notes (private)</label>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <input
                    className="admin-input"
                    style={{ flex: 1 }}
                    value={adminNotes}
                    onChange={(e) => setAdminNotes(e.target.value)}
                    placeholder="Packaging notes, pickup schedule, courier reference..."
                  />
                  <button className="btn-admin-secondary" onClick={handleSaveNotes} disabled={updating}>
                    Save Note
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
