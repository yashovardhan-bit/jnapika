import React, { useState, useEffect, useCallback } from 'react';
import { TrendingUp, Award, PieChart } from 'lucide-react';
import { adminFetch } from '../../config/api';
import { formatCurrency, getStatusBadgeStyle } from '../../constants/orderStatus';

export default function AnalyticsPage() {
  const [days, setDays] = useState(14);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminFetch(`/api/admin/analytics?days=${days}`);
      setData(res);
    } catch (_err) {
      // handled silently
    } finally {
      setLoading(false);
    }
  }, [days]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const daily = data?.dailyTrend || [];
  const topProducts = data?.topProducts || [];
  const statuses = data?.statusDistribution || [];
  const maxRevenue = Math.max(...daily.map((d) => d.revenue), 1);
  const maxProdRev = Math.max(...topProducts.map((p) => p.revenue), 1);
  const totalOrders = Math.max(statuses.reduce((s, x) => s + x.count, 0), 1);

  return (
    <div>
      <div className="admin-toolbar">
        <p style={{ fontSize: '0.88rem', color: '#666' }}>
          Sales trends, top-selling gifts, and order fulfillment distribution.
        </p>
        <select className="admin-select" value={days} onChange={(e) => setDays(Number(e.target.value))}>
          <option value={7}>Last 7 Days</option>
          <option value={14}>Last 14 Days</option>
          <option value={30}>Last 30 Days</option>
          <option value={90}>Last 90 Days</option>
        </select>
      </div>

      {/* Daily Revenue Chart */}
      <div className="admin-card" style={{ marginBottom: '1.15rem' }}>
        <div className="admin-card-header">
          <h2 className="admin-card-title" style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <TrendingUp size={18} color="#d95e68" /> Daily Revenue Trend ({days} days)
          </h2>
        </div>

        {loading ? (
          <div className="admin-empty">Loading chart...</div>
        ) : daily.length === 0 ? (
          <div className="admin-empty">No non-cancelled orders in this period yet.</div>
        ) : (
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: '0.6rem', height: '210px', padding: '1rem 0.5rem 0', overflowX: 'auto' }}>
            {daily.map((d) => {
              const heightPct = Math.max(Math.round((d.revenue / maxRevenue) * 100), 6);
              return (
                <div
                  key={d.date}
                  style={{ flex: '1 0 46px', display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', justifyContent: 'flex-end' }}
                  title={`${d.date}: ${formatCurrency(d.revenue)} (${d.orders} orders)`}
                >
                  <span style={{ fontSize: '0.68rem', color: '#777', marginBottom: '4px', fontWeight: 600 }}>
                    {formatCurrency(d.revenue)}
                  </span>
                  <div
                    style={{
                      width: '100%',
                      maxWidth: '40px',
                      height: `${heightPct}%`,
                      borderRadius: '8px 8px 3px 3px',
                      background: 'linear-gradient(180deg, #d95e68 0%, #f19ba2 100%)'
                    }}
                  />
                  <span style={{ fontSize: '0.66rem', color: '#888', marginTop: '6px' }}>
                    {d.date.slice(5)}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.1rem' }}>
        {/* Top Products */}
        <div className="admin-card">
          <div className="admin-card-header">
            <h2 className="admin-card-title" style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <Award size={18} color="#d95e68" /> Top Selling Products
            </h2>
          </div>
          {topProducts.length === 0 ? (
            <div className="admin-empty">No sales data yet.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
              {topProducts.map((p) => {
                const pct = Math.round((p.revenue / maxProdRev) * 100);
                return (
                  <div key={p.name}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.83rem', marginBottom: '4px' }}>
                      <strong style={{ color: '#2d2b2b' }}>{p.name}</strong>
                      <span style={{ color: '#666' }}>
                        {p.quantitySold} sold • <strong>{formatCurrency(p.revenue)}</strong>
                      </span>
                    </div>
                    <div style={{ height: '8px', background: '#f5ecee', borderRadius: '999px', overflow: 'hidden' }}>
                      <div style={{ width: `${Math.max(pct, 4)}%`, height: '100%', background: '#d95e68', borderRadius: '999px' }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Status Distribution */}
        <div className="admin-card">
          <div className="admin-card-header">
            <h2 className="admin-card-title" style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <PieChart size={18} color="#d95e68" /> Order Status Distribution
            </h2>
          </div>
          {statuses.length === 0 ? (
            <div className="admin-empty">No orders recorded yet.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {statuses.map((s) => {
                const badge = getStatusBadgeStyle(s.status);
                const pct = Math.round((s.count / totalOrders) * 100);
                return (
                  <div key={s.status} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', padding: '0.6rem 0.75rem', borderRadius: '10px', background: badge.bg, border: `1px solid ${badge.border}` }}>
                    <span style={{ fontWeight: 700, fontSize: '0.83rem', color: badge.color }}>{s.status}</span>
                    <strong style={{ fontSize: '0.85rem', color: badge.color }}>{s.count} ({pct}%)</strong>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
