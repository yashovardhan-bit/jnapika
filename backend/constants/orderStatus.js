const ORDER_STATUSES = Object.freeze({
  PLACED: "Order Placed",
  CONFIRMED: "Order Confirmed",
  PREPARING: "Preparing",
  READY: "Ready for Pickup / Ready for Delivery",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled"
});

const ORDER_STATUS_LIST = Object.freeze([
  ORDER_STATUSES.PLACED,
  ORDER_STATUSES.CONFIRMED,
  ORDER_STATUSES.PREPARING,
  ORDER_STATUSES.READY,
  ORDER_STATUSES.COMPLETED,
  ORDER_STATUSES.CANCELLED
]);

const ORDER_TIMELINE_STEPS = Object.freeze([
  ORDER_STATUSES.PLACED,
  ORDER_STATUSES.CONFIRMED,
  ORDER_STATUSES.PREPARING,
  ORDER_STATUSES.READY,
  ORDER_STATUSES.COMPLETED
]);

// Strict valid state transitions
const ALLOWED_TRANSITIONS = Object.freeze({
  [ORDER_STATUSES.PLACED]: [ORDER_STATUSES.CONFIRMED, ORDER_STATUSES.CANCELLED],
  [ORDER_STATUSES.CONFIRMED]: [ORDER_STATUSES.PREPARING, ORDER_STATUSES.CANCELLED],
  [ORDER_STATUSES.PREPARING]: [ORDER_STATUSES.READY, ORDER_STATUSES.CANCELLED],
  [ORDER_STATUSES.READY]: [ORDER_STATUSES.COMPLETED, ORDER_STATUSES.CANCELLED],
  [ORDER_STATUSES.COMPLETED]: [],
  [ORDER_STATUSES.CANCELLED]: []
});

const CUSTOMER_STATUS_MESSAGES = Object.freeze({
  [ORDER_STATUSES.PLACED]: "Your order has been received!",
  [ORDER_STATUSES.CONFIRMED]: "Your order has been confirmed.",
  [ORDER_STATUSES.PREPARING]: "Your gift is being prepared.",
  [ORDER_STATUSES.READY]: "Your order is ready for pickup!",
  [ORDER_STATUSES.COMPLETED]: "Your order has been completed.",
  [ORDER_STATUSES.CANCELLED]: "Your order has been cancelled."
});

const PAYMENT_STATUSES = Object.freeze(["Pending", "Paid", "Refunded", "Failed"]);
const PAYMENT_METHODS = Object.freeze(["Pay on Pickup / Delivery", "UPI", "Card", "Cash", "Other"]);

function canTransition(fromStatus, toStatus) {
  const allowed = ALLOWED_TRANSITIONS[fromStatus];
  if (!allowed) return false;
  return allowed.includes(toStatus);
}

function getAllowedNextStatuses(currentStatus) {
  return ALLOWED_TRANSITIONS[currentStatus] || [];
}

function getCustomerMessage(status, customNote = "") {
  if (status === ORDER_STATUSES.CANCELLED && customNote) {
    return `Your order has been cancelled. Reason: ${customNote}`;
  }
  return CUSTOMER_STATUS_MESSAGES[status] || "Order status updated.";
}

module.exports = {
  ORDER_STATUSES,
  ORDER_STATUS_LIST,
  ORDER_TIMELINE_STEPS,
  ALLOWED_TRANSITIONS,
  CUSTOMER_STATUS_MESSAGES,
  PAYMENT_STATUSES,
  PAYMENT_METHODS,
  canTransition,
  getAllowedNextStatuses,
  getCustomerMessage
};
