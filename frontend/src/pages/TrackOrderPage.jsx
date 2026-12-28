import React, { useState, useEffect, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Gift, Search, CheckCircle2, Clock, Package, Sparkles, XCircle,
  ArrowLeft, ShieldCheck, RefreshCw, MapPin, Truck
} from 'lucide-react';
import { API_BASE_URL, getCustomerToken } from '../config/api';
import { getSocket } from '../config/socket';
import {
  ORDER_STATUSES,
  ORDER_TIMELINE_STEPS,
  getStatusBadgeStyle,
  formatCurrency,
  formatDateTime
} from '../constants/orderStatus';
import './TrackOrderPage.css';

const STEP_ICONS = {
  [ORDER_STATUSES.PLACED]: Package,
  [ORDER_STATUSES.CONFIRMED]: CheckCircle2,
  [ORDER_STATUSES.PREPARING]: Sparkles,
  [ORDER_STATUSES.READY]: Truck,
  [ORDER_STATUSES.COMPLETED]: Gift
};

export default function TrackOrderPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [orderIdInput, setOrderIdInput] = useState(searchParams.get('orderId') || '');
  const [tokenInput, setTokenInput] = useState(searchParams.get('token') || '');
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [liveConnected, setLiveConnected] = useState(false);
  const [lastUpdatedAt, setLastUpdatedAt] = useState(null);

  const fetchOrder = useCallback(async (oid, tok, silent = false) => {
    const cleanId = String(oid || '').trim().toUpperCase();
    const cleanTok = String(tok || '').trim();
    if (!cleanId) return;

    if (!silent) {
      setLoading(true);
      setError('');
    }

    try {
      const qs = new URLSearchParams({ orderId: cleanId });
      if (cleanTok) qs.set('token', cleanTok);

      const customerToken = getCustomerToken();
      const res = await fetch(`${API_BASE_URL}/api/orders/track?${qs.toString()}`, {
        headers: customerToken ? { Authorization: `Bearer ${customerToken}` } : {},
        credentials: 'include'
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        if (!silent) {
          setOrder(null);
          setError(data.message || 'Unable to locate this order with the provided details.');
        }
        return;
      }

      setOrder(data.order);
      setLastUpdatedAt(new Date());
      setError('');
    } catch (_err) {
      if (!silent) {
        setError('Unable to reach server right now. Please try again in a moment.');
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  // Auto-load when URL contains orderId (+ token)
  useEffect(() => {
    const urlId = searchParams.get('orderId');
    const urlTok = searchParams.get('token') || '';
    if (urlId) {
      setOrderIdInput(urlId);
      setTokenInput(urlTok);
      fetchOrder(urlId, urlTok);
    }
  }, [searchParams, fetchOrder]);

  // Real-time Socket.IO updates + polling fallback every 15s
  useEffect(() => {
    if (!order?.orderId) return;

    const currentToken = searchParams.get('token') || tokenInput;
    const socket = getSocket();

    const joinRoom = () => {
      socket.emit(
        'order:track:join',
        {
          orderId: order.orderId,
          trackingToken: currentToken,
          customerToken: getCustomerToken() || ''
        },
        (ack) => {
          setLiveConnected(Boolean(ack?.ok));
        }
      );
    };

    const handleStatusUpdate = (payload) => {
      if (payload?.orderId === order.orderId) {
        setOrder((prev) =>
          prev
            ? {
                ...prev,
                orderStatus: payload.orderStatus,
                statusMessage: payload.message || prev.statusMessage,
                statusHistory: payload.statusHistory || prev.statusHistory,
                cancelledReason: payload.cancelledReason || prev.cancelledReason,
                paymentStatus: payload.paymentStatus || prev.paymentStatus,
                updatedAt: payload.updatedAt || new Date().toISOString()
              }
            : prev
        );
        setLastUpdatedAt(new Date());
      }
    };

    if (socket.connected) joinRoom();
    socket.on('connect', joinRoom);
    socket.on('disconnect', () => setLiveConnected(false));
    socket.on('order:statusUpdated', handleStatusUpdate);

    // Reliable polling fallback when WebSocket is unavailable
    const pollInterval = setInterval(() => {
      fetchOrder(order.orderId, currentToken, true);
    }, 15000);

    return () => {
      socket.emit('order:track:leave', { orderId: order.orderId });
      socket.off('connect', joinRoom);
      socket.off('order:statusUpdated', handleStatusUpdate);
      clearInterval(pollInterval);
    };
  }, [order?.orderId, searchParams, tokenInput, fetchOrder]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleanId = orderIdInput.trim().toUpperCase();
    const cleanTok = tokenInput.trim();
    if (!cleanId) {
      setError('Please enter your Order ID.');
      return;
    }
    const next = new URLSearchParams({ orderId: cleanId });
    if (cleanTok) next.set('token', cleanTok);
    setSearchParams(next);
  };

  const isCancelled = order?.orderStatus === ORDER_STATUSES.CANCELLED;
  const activeStepIndex = order
    ? ORDER_TIMELINE_STEPS.findIndex((s) => s.key === order.orderStatus)
    : -1;
  const badge = order ? getStatusBadgeStyle(order.orderStatus) : null;

  return (
    <div className="track-page">
      <header className="track-header">
        <div className="track-header-inner">
          <Link to="/" className="track-brand">
            <span className="track-brand-name">Jnapika</span>
            <Gift size={20} color="#d95e68" />
          </Link>
          <Link to="/" className="track-back-link">
            <ArrowLeft size={16} />
            <span>Back to Shop</span>
          </Link>
        </div>
      </header>

      <main className="track-container">
        <div className="track-hero">
          <span className="track-pill">
            <ShieldCheck size={14} /> Private Order Tracking
          </span>
          <h1>Track Your Handcrafted Gift</h1>
          <p>
            Enter your Order ID and the private Tracking Code from your confirmation message
            to follow live updates.
          </p>
        </div>

        {/* Lookup Form */}
        <form onSubmit={handleSubmit} className="track-lookup-card">
          <div className="track-form-grid">
            <div className="track-field">
              <label>Order ID *</label>
              <input
                type="text"
                placeholder="e.g. JNP-20261228-001"
                value={orderIdInput}
                onChange={(e) => setOrderIdInput(e.target.value)}
                required
              />
            </div>
            <div className="track-field">
              <label>Private Tracking Code</label>
              <input
                type="text"
                placeholder="Paste tracking code (or sign in)"
                value={tokenInput}
                onChange={(e) => setTokenInput(e.target.value)}
              />
            </div>
            <button type="submit" className="track-submit-btn" disabled={loading}>
              <Search size={17} />
              <span>{loading ? 'Checking...' : 'Track Order'}</span>
            </button>
          </div>
          <p className="track-security-note">
            For customer privacy, orders cannot be viewed using an Order ID alone unless you are signed into the account that placed the order.
          </p>
        </form>

        {error && (
          <div className="track-error-box">
            <XCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        {order && (
          <div className="track-result-card">
            {/* Top Summary Banner */}
            <div className="track-result-top">
              <div>
                <div className="track-order-id">Order #{order.orderId}</div>
                <div className="track-placed-date">Placed on {formatDateTime(order.createdAt)}</div>
              </div>
              <div className="track-top-right">
                <span
                  className="track-status-badge"
                  style={{ background: badge.bg, color: badge.color, borderColor: badge.border }}
                >
                  {order.orderStatus}
                </span>
                <div className="track-live-indicator">
                  <span className={`live-dot ${liveConnected ? 'on' : ''}`} />
                  <span>{liveConnected ? 'Live updates active' : 'Auto-refreshing'}</span>
                  <button
                    type="button"
                    onClick={() => fetchOrder(order.orderId, tokenInput || searchParams.get('token'))}
                    className="track-refresh-btn"
                    title="Refresh status"
                  >
                    <RefreshCw size={13} />
                  </button>
                </div>
              </div>
            </div>

            {/* Friendly Customer Message */}
            <div className={`track-message-banner ${isCancelled ? 'cancelled' : ''}`}>
              {isCancelled ? <XCircle size={22} /> : <Sparkles size={22} />}
              <div>
                <div className="track-message-title">{order.statusMessage}</div>
                {lastUpdatedAt && (
                  <div className="track-message-sub">
                    Last checked: {lastUpdatedAt.toLocaleTimeString('en-IN')}
                  </div>
                )}
              </div>
            </div>

            {/* Progress Timeline */}
            {!isCancelled ? (
              <div className="track-timeline">
                {ORDER_TIMELINE_STEPS.map((step, idx) => {
                  const Icon = STEP_ICONS[step.key] || Package;
                  const isDone = idx <= activeStepIndex;
                  const isCurrent = idx === activeStepIndex;
                  return (
                    <div
                      key={step.key}
                      className={`track-step ${isDone ? 'done' : ''} ${isCurrent ? 'current' : ''}`}
                    >
                      <div className="track-step-circle">
                        <Icon size={18} />
                      </div>
                      <div className="track-step-label">{step.short}</div>
                      {idx < ORDER_TIMELINE_STEPS.length - 1 && (
                        <div className={`track-step-line ${idx < activeStepIndex ? 'done' : ''}`} />
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="track-cancelled-box">
                <XCircle size={20} />
                <div>
                  <strong>Order Cancelled</strong>
                  <p>{order.cancelledReason || 'This order was cancelled. Please contact Jnapika if you have any questions.'}</p>
                </div>
              </div>
            )}

            {/* Order Items & Delivery Grid */}
            <div className="track-details-grid">
              <div className="track-detail-panel">
                <h3>Ordered Gifts</h3>
                <div className="track-items-list">
                  {(order.items || []).map((item, i) => (
                    <div key={i} className="track-item-row">
                      <div className="track-item-info">
                        {item.image && <img src={item.image} alt={item.name} className="track-item-img" />}
                        <div>
                          <div className="track-item-name">{item.name}</div>
                          <div className="track-item-meta">
                            Qty: {item.quantity} • {formatCurrency(item.unitPrice)} each
                          </div>
                        </div>
                      </div>
                      <div className="track-item-price">{formatCurrency(item.totalPrice)}</div>
                    </div>
                  ))}
                </div>
                <div className="track-total-row">
                  <span>Total Amount ({order.paymentStatus})</span>
                  <strong>{formatCurrency(order.totalAmount)}</strong>
                </div>
              </div>

              <div className="track-detail-panel">
                <h3>Delivery & Updates</h3>
                <div className="track-address-box">
                  <MapPin size={16} color="#d95e68" />
                  <div>
                    <div className="track-address-name">{order.customerName}</div>
                    <div className="track-address-text">{order.deliveryAddress}</div>
                  </div>
                </div>

                <h4 className="track-history-heading">Status History</h4>
                <div className="track-history-list">
                  {(order.statusHistory || [])
                    .slice()
                    .reverse()
                    .map((entry, idx) => (
                      <div key={idx} className="track-history-item">
                        <div className="track-history-dot" />
                        <div>
                          <div className="track-history-status">{entry.status}</div>
                          <div className="track-history-msg">{entry.message}</div>
                          <div className="track-history-time">
                            <Clock size={11} /> {formatDateTime(entry.timestamp)}
                          </div>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
