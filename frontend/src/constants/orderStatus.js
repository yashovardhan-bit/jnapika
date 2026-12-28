export const ORDER_STATUSES = {
  PLACED: 'Order Placed',
  CONFIRMED: 'Order Confirmed',
  PREPARING: 'Preparing',
  READY: 'Ready for Pickup / Ready for Delivery',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled'
};

export const ORDER_STATUS_LIST = [
  ORDER_STATUSES.PLACED,
  ORDER_STATUSES.CONFIRMED,
  ORDER_STATUSES.PREPARING,
  ORDER_STATUSES.READY,
  ORDER_STATUSES.COMPLETED,
  ORDER_STATUSES.CANCELLED
];

export const ORDER_TIMELINE_STEPS = [
  { key: ORDER_STATUSES.PLACED, short: 'Placed', description: 'Your order has been received!' },
  { key: ORDER_STATUSES.CONFIRMED, short: 'Confirmed', description: 'Your order has been confirmed.' },
  { key: ORDER_STATUSES.PREPARING, short: 'Preparing', description: 'Your gift is being prepared.' },
  { key: ORDER_STATUSES.READY, short: 'Ready', description: 'Your order is ready for pickup!' },
  { key: ORDER_STATUSES.COMPLETED, short: 'Completed', description: 'Your order has been completed.' }
];

export const STATUS_BADGE_STYLES = {
  [ORDER_STATUSES.PLACED]: { bg: '#fff0ed', color: '#c84d57', border: '#f8c8cb' },
  [ORDER_STATUSES.CONFIRMED]: { bg: '#eff6ff', color: '#1d4ed8', border: '#bfdbfe' },
  [ORDER_STATUSES.PREPARING]: { bg: '#fef3c7', color: '#b45309', border: '#fde68a' },
  [ORDER_STATUSES.READY]: { bg: '#f3e8ff', color: '#7e22ce', border: '#e9d5ff' },
  [ORDER_STATUSES.COMPLETED]: { bg: '#ecfdf5', color: '#047857', border: '#a7f3d0' },
  [ORDER_STATUSES.CANCELLED]: { bg: '#fef2f2', color: '#b91c1c', border: '#fecaca' }
};

export const PAYMENT_BADGE_STYLES = {
  Pending: { bg: '#fef3c7', color: '#92400e', border: '#fde68a' },
  Paid: { bg: '#ecfdf5', color: '#047857', border: '#a7f3d0' },
  Refunded: { bg: '#f3f4f6', color: '#4b5563', border: '#e5e7eb' },
  Failed: { bg: '#fef2f2', color: '#b91c1c', border: '#fecaca' }
};

export function getStatusBadgeStyle(status) {
  return STATUS_BADGE_STYLES[status] || { bg: '#f3f4f6', color: '#374151', border: '#e5e7eb' };
}

export function getPaymentBadgeStyle(status) {
  return PAYMENT_BADGE_STYLES[status] || { bg: '#f3f4f6', color: '#374151', border: '#e5e7eb' };
}

export function formatCurrency(amount) {
  const num = Number(amount) || 0;
  return `₹${num.toLocaleString('en-IN')}`;
}

export function formatDateTime(dateInput) {
  if (!dateInput) return '—';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return String(dateInput);
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}
