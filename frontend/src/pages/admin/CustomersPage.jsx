import React, { useState, useEffect, useCallback } from 'react';
import { Search, History, X, User } from 'lucide-react';
import { adminFetch } from '../../config/api';
import { getStatusBadgeStyle, formatCurrency, formatDateTime } from '../../constants/orderStatus';

export default function CustomersPage() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [customerOrders, setCustomerOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(false);

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    try {
      const qs = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
      const data = await adminFetch(`/api/admin/customers${qs}`);
      setCustomers(data.customers || []);
    } catch (_err) {
      // handled silently
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    const t = setTimeout(loadCustomers, 220);
    return () => clearTimeout(t);
  }, [loadCustomers]);

  const openHistory = async (cust) => {
    setSelectedCustomer(cust);
    setLoadingOrders(true);
    try {
      const data = await adminFetch(`/api/admin/customers/${encodeURIComponent(cust._id)}/orders`);
      setCustomerOrders(data.orders || []);
    } catch (_err) {
      setCustomerOrders([]);
    } finally {
      setLoadingOrders(false);
    }
  };

  return (
    <div>
      <div className="admin-card">
        <div className="admin-toolbar">
          <div className="admin-search-box">
            <Search size={16} />
            <input
              type="text"
              className="admin-input"
              placeholder="Search customers by name, email, phone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <span style={{ fontSize: '0.84rem', color: '#777' }}>{customers.length} customer(s)</span>
        </div>

        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Customer</th>
                <th>Phone</th>
                <th>Orders</th>
                <th>Total Spent</th>
                <th>Last Order</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} className="admin-empty">Loading customers...</td></tr>
              ) : customers.length === 0 ? (
                <tr><td colSpan={6} className="admin-empty">No customers found.</td></tr>
              ) : (
                customers.map((c) => (
                  <tr key={c._id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                        <div style={{ width: '36px', height: '36px', borderRadius: '999px', background: '#fff0ed', color: '#d95e68', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700 }}>
                          {c.name ? c.name.charAt(0).toUpperCase() : <User size={15} />}
                        </div>
                        <div>
                          <div style={{ fontWeight: 600 }}>
                            {c.name}{' '}
                            {c.isGuest && (
                              <span className="admin-badge" style={{ background: '#f3f4f6', color: '#6b7280', marginLeft: '4px' }}>Guest</span>
                            )}
                          </div>
                          <div style={{ fontSize: '0.75rem', color: '#888' }}>{c.email}</div>
                        </div>
                      </div>
                    </td>
                    <td>{c.phone}</td>
                    <td><strong>{c.orderCount || 0}</strong></td>
                    <td><strong>{formatCurrency(c.totalSpent || 0)}</strong></td>
                    <td style={{ fontSize: '0.78rem', color: '#666' }}>{c.lastOrderAt ? formatDateTime(c.lastOrderAt) : '—'}</td>
                    <td>
                      <button className="btn-admin-secondary" onClick={() => openHistory(c)}>
                        <History size={14} /> Order History
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selectedCustomer && (
        <div className="admin-modal-overlay" onClick={() => setSelectedCustomer(null)}>
          <div className="admin-modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-header">
              <div>
                <h3>{selectedCustomer.name}'s Orders</h3>
                <div style={{ fontSize: '0.76rem', color: '#888' }}>
                  {selectedCustomer.email} • {selectedCustomer.phone}
                </div>
              </div>
              <button onClick={() => setSelectedCustomer(null)}><X size={18} /></button>
            </div>
            <div className="admin-modal-body">
              {loadingOrders ? (
                <div className="admin-empty">Loading order history...</div>
              ) : customerOrders.length === 0 ? (
                <div className="admin-empty">This customer has no orders yet.</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {customerOrders.map((ord) => {
                    const st = getStatusBadgeStyle(ord.orderStatus);
                    return (
                      <div key={ord._id} style={{ border: '1px solid #f2e0e2', borderRadius: '12px', padding: '0.9rem', background: '#fffaf9' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                          <strong style={{ color: '#d95e68' }}>#{ord.orderId}</strong>
                          <span className="admin-badge" style={{ background: st.bg, color: st.color, borderColor: st.border }}>
                            {ord.orderStatus}
                          </span>
                        </div>
                        <div style={{ fontSize: '0.82rem', color: '#555' }}>
                          {(ord.items || []).map((i) => `${i.name} (×${i.quantity})`).join(', ')}
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.45rem', fontSize: '0.8rem', color: '#777' }}>
                          <span>{formatDateTime(ord.createdAt)}</span>
                          <strong style={{ color: '#2d2b2b' }}>{formatCurrency(ord.totalAmount)}</strong>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
