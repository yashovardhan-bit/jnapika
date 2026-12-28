import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { X, User, CheckCircle2, Edit3, LogOut, Package, ExternalLink } from 'lucide-react';
import { API_BASE_URL, customerFetch, getCustomerToken } from '../config/api';
import { getStatusBadgeStyle, formatCurrency } from '../constants/orderStatus';
import './AuthModal.css';

const DEFAULT_AVATARS = [
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=200&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=200&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1494790108377-be9c29b29330?q=80&w=200&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?q=80&w=200&auto=format&fit=crop'
];

export default function AuthModal({ isOpen, onClose, user, onLoginSuccess, onLogout, orderHistory = [] }) {
  const [isEditing, setIsEditing] = useState(false);
  const [isSignup, setIsSignup] = useState(false);
  const [activeTab, setActiveTab] = useState('profile'); // 'profile' | 'orders'
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [remoteOrders, setRemoteOrders] = useState([]);

  const [formData, setFormData] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    password: '',
    avatar: user?.avatar || DEFAULT_AVATARS[0]
  });

  useEffect(() => {
    if (user) {
      setFormData((prev) => ({
        ...prev,
        name: user.name || '',
        email: user.email || '',
        phone: user.phone || '',
        avatar: user.avatar || DEFAULT_AVATARS[0]
      }));
    }
  }, [user]);

  useEffect(() => {
    if (isOpen && user && activeTab === 'orders' && getCustomerToken()) {
      customerFetch('/api/orders/my-orders')
        .then((data) => {
          if (Array.isArray(data.orders)) setRemoteOrders(data.orders);
        })
        .catch(() => {});
    }
  }, [isOpen, user, activeTab]);

  if (!isOpen) return null;

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    if (!formData.email) {
      setError('Please enter your email address.');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/customer-auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          email: formData.email.trim(),
          password: formData.password || undefined
        })
      });

      const data = await response.json();
      if (!response.ok || !data.success) {
        setError(data.message || 'Login failed. Please check your details.');
        return;
      }

      onLoginSuccess(data.user, data.accessToken);
      setMessage('Logged in successfully!');
      setTimeout(() => {
        setMessage('');
        onClose();
      }, 700);
    } catch (_err) {
      setError('Could not connect to server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSignupSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    if (!formData.name || !formData.email || !formData.phone) {
      setError('Please fill in your Name, Email, and Phone number.');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/customer-auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          name: formData.name.trim(),
          email: formData.email.trim(),
          phone: formData.phone.trim(),
          password: formData.password || undefined,
          avatar: formData.avatar
        })
      });

      const data = await response.json();
      if (!response.ok || !data.success) {
        setError(data.message || 'Signup failed.');
        return;
      }

      onLoginSuccess(data.user, data.accessToken);
      setMessage('Account created successfully!');
      setTimeout(() => {
        setMessage('');
        onClose();
      }, 700);
    } catch (_err) {
      setError('Could not connect to server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const updatedPayload = {
        name: formData.name.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim(),
        avatar: formData.avatar
      };

      let data;
      if (getCustomerToken()) {
        data = await customerFetch('/api/customer-auth/me', {
          method: 'PUT',
          body: JSON.stringify(updatedPayload)
        });
        onLoginSuccess(data.user);
      } else {
        const res = await fetch(`${API_BASE_URL}/updateProfile`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(updatedPayload)
        });
        data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Failed to update profile');
        onLoginSuccess({ ...user, ...updatedPayload });
      }
      setIsEditing(false);
      setMessage('Profile updated successfully!');
    } catch (err) {
      setError(err.message || 'Something went wrong');
    } finally {
      setLoading(false);
      setTimeout(() => setMessage(''), 1800);
    }
  };

  // Merge remote authenticated orders with locally tracked orders for seamless UX
  const combinedOrders = (() => {
    const map = new Map();
    orderHistory.forEach((o) => {
      const id = o.orderId || o.id;
      if (id) map.set(id, o);
    });
    remoteOrders.forEach((o) => {
      const existing = map.get(o.orderId);
      map.set(o.orderId, { ...existing, ...o, id: o.orderId });
    });
    return Array.from(map.values());
  })();

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="auth-dialog-box" onClick={(e) => e.stopPropagation()} style={{ maxWidth: user && activeTab === 'orders' ? '520px' : undefined }}>
        <div className="auth-modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <div className="auth-header-icon-bg">
              <User size={18} color="#d95e68" />
            </div>
            <h3 className="auth-modal-title">
              {user ? 'My Account' : isSignup ? 'Create Account' : 'Login'}
            </h3>
          </div>
          <button onClick={onClose} className="auth-btn-close" title="Close modal">
            <X size={18} />
          </button>
        </div>

        <div className="auth-modal-body">
          {message && (
            <div className="auth-alert-success">
              <CheckCircle2 size={16} color="#10B981" />
              <span>{message}</span>
            </div>
          )}

          {error && (
            <div style={{ background: '#fef2f2', color: '#b91c1c', border: '1px solid #fecaca', padding: '0.6rem 0.85rem', borderRadius: '10px', fontSize: '0.83rem', marginBottom: '0.75rem' }}>
              {error}
            </div>
          )}

          {user ? (
            <div>
              {/* Profile / My Orders Tabs */}
              <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem', background: '#fff0ed', padding: '4px', borderRadius: '10px' }}>
                <button
                  type="button"
                  onClick={() => setActiveTab('profile')}
                  style={{
                    flex: 1,
                    padding: '0.45rem',
                    borderRadius: '8px',
                    fontWeight: 600,
                    fontSize: '0.85rem',
                    background: activeTab === 'profile' ? '#ffffff' : 'transparent',
                    color: activeTab === 'profile' ? '#d95e68' : '#666'
                  }}
                >
                  Profile
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('orders')}
                  style={{
                    flex: 1,
                    padding: '0.45rem',
                    borderRadius: '8px',
                    fontWeight: 600,
                    fontSize: '0.85rem',
                    background: activeTab === 'orders' ? '#ffffff' : 'transparent',
                    color: activeTab === 'orders' ? '#d95e68' : '#666',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.35rem'
                  }}
                >
                  <Package size={14} /> My Orders ({combinedOrders.length})
                </button>
              </div>

              {activeTab === 'orders' ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', maxHeight: '340px', overflowY: 'auto' }}>
                  {combinedOrders.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '2rem 1rem', color: '#888', fontSize: '0.88rem' }}>
                      No orders yet. Explore our handcrafted gifts!
                    </div>
                  ) : (
                    combinedOrders.map((ord) => {
                      const oid = ord.orderId || ord.id;
                      const badge = getStatusBadgeStyle(ord.orderStatus || 'Order Placed');
                      const trackUrl = ord.trackingToken
                        ? `/track?orderId=${encodeURIComponent(oid)}&token=${encodeURIComponent(ord.trackingToken)}`
                        : `/track?orderId=${encodeURIComponent(oid)}`;
                      return (
                        <div
                          key={oid}
                          style={{
                            border: '1px solid #fce8e6',
                            borderRadius: '12px',
                            padding: '0.8rem',
                            background: '#fff9f7'
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                            <strong style={{ color: '#2d2b2b', fontSize: '0.9rem' }}>#{oid}</strong>
                            <span
                              style={{
                                fontSize: '0.72rem',
                                fontWeight: 700,
                                padding: '2px 8px',
                                borderRadius: '999px',
                                background: badge.bg,
                                color: badge.color,
                                border: `1px solid ${badge.border}`
                              }}
                            >
                              {ord.orderStatus || 'Order Placed'}
                            </span>
                          </div>
                          <div style={{ fontSize: '0.8rem', color: '#666', marginBottom: '0.45rem' }}>
                            {formatCurrency(ord.totalAmount ?? ord.totalPrice)} • {(ord.items || []).length} item(s)
                          </div>
                          <Link
                            to={trackUrl}
                            onClick={onClose}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              fontSize: '0.78rem',
                              fontWeight: 700,
                              color: '#d95e68'
                            }}
                          >
                            <ExternalLink size={12} /> Track Live Status
                          </Link>
                        </div>
                      );
                    })
                  )}
                </div>
              ) : (
                <div className="profile-container">
                  <div className="profile-avatar-wrapper">
                    <img
                      src={formData.avatar || DEFAULT_AVATARS[0]}
                      alt={user.name}
                      className="profile-avatar-image"
                    />
                    {isEditing && (
                      <div className="avatar-picker-row">
                        <span className="avatar-picker-label">Choose Avatar:</span>
                        <div className="avatar-options-grid">
                          {DEFAULT_AVATARS.map((img, idx) => (
                            <img
                              key={idx}
                              src={img}
                              alt="avatar option"
                              className={`avatar-option-thumb ${formData.avatar === img ? 'selected' : ''}`}
                              onClick={() => setFormData({ ...formData, avatar: img })}
                            />
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {!isEditing ? (
                    <div className="profile-details-card">
                      <h4 className="profile-user-name">{user.name}</h4>
                      <div className="profile-info-row">
                        <span className="profile-info-label">Email:</span>
                        <span className="profile-info-value">{user.email}</span>
                      </div>
                      <div className="profile-info-row">
                        <span className="profile-info-label">Phone:</span>
                        <span className="profile-info-value">{user.phone}</span>
                      </div>
                      <div className="profile-actions-row">
                        <button type="button" onClick={() => setIsEditing(true)} className="btn-edit-profile">
                          <Edit3 size={15} />
                          <span>Edit Profile</span>
                        </button>
                        <button type="button" onClick={onLogout} className="btn-logout-minimal">
                          <LogOut size={15} />
                          <span>Logout</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <form onSubmit={handleProfileSave} className="profile-edit-form">
                      <div>
                        <label className="auth-form-label">Full Name</label>
                        <input
                          type="text"
                          required
                          value={formData.name}
                          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                          className="auth-form-input"
                        />
                      </div>
                      <div>
                        <label className="auth-form-label">Phone Number</label>
                        <input
                          type="tel"
                          required
                          value={formData.phone}
                          onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                          className="auth-form-input"
                        />
                      </div>
                      <div className="profile-edit-actions">
                        <button type="submit" className="auth-btn-submit" disabled={loading}>
                          Save Changes
                        </button>
                        <button type="button" onClick={() => setIsEditing(false)} className="auth-btn-cancel">
                          Cancel
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              )}
            </div>
          ) : isSignup ? (
            <form onSubmit={handleSignupSubmit} className="auth-login-form">
              <div>
                <label className="auth-form-label">Full Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Ananya Sharma"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="auth-form-input"
                />
              </div>
              <div>
                <label className="auth-form-label">Email Address</label>
                <input
                  type="email"
                  required
                  placeholder="student@college.edu"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="auth-form-input"
                />
              </div>
              <div>
                <label className="auth-form-label">Phone Number</label>
                <input
                  type="tel"
                  required
                  placeholder="9876543210"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="auth-form-input"
                />
              </div>
              <div>
                <label className="auth-form-label">Password (recommended for order privacy)</label>
                <input
                  type="password"
                  minLength={6}
                  placeholder="At least 6 characters"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="auth-form-input"
                />
              </div>
              <button type="submit" className="auth-btn-submit" disabled={loading}>
                {loading ? 'Creating...' : 'Sign Up'}
              </button>
              <p style={{ fontSize: '0.85rem', textAlign: 'center' }}>
                Already have an account?{' '}
                <button type="button" style={{ textDecoration: 'underline', color: '#d95e68', fontWeight: 600 }} onClick={() => { setIsSignup(false); setError(''); }}>
                  Login
                </button>
              </p>
            </form>
          ) : (
            <form onSubmit={handleLoginSubmit} className="auth-login-form">
              <div>
                <label className="auth-form-label">Email Address</label>
                <input
                  type="email"
                  required
                  placeholder="student@college.edu"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="auth-form-input"
                />
              </div>
              <div>
                <label className="auth-form-label">Password</label>
                <input
                  type="password"
                  placeholder="Enter your password"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="auth-form-input"
                />
              </div>
              <button type="submit" className="auth-btn-submit" disabled={loading}>
                {loading ? 'Signing in...' : 'Login'}
              </button>
              <p style={{ fontSize: '0.85rem', textAlign: 'center' }}>
                Don't have an account?{' '}
                <button type="button" style={{ textDecoration: 'underline', color: '#d95e68', fontWeight: 600 }} onClick={() => { setIsSignup(true); setError(''); }}>
                  Sign up
                </button>
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
