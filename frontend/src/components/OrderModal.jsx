import React, { useEffect, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { X, CheckCircle2, Sparkles, ShoppingBag, Truck, Copy, Check, ExternalLink } from 'lucide-react';
import confetti from 'canvas-confetti';
import { API_BASE_URL, getCustomerToken } from '../config/api';
import './OrderModal.css';

function createIdempotencyKey() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `ord-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export default function OrderModal({ product, cart, isOpen, onClose, onOrderPlaced, onClearCart, user }) {
  const [formData, setFormData] = useState({
    customerName: user ? user.name : '',
    phone: user ? user.phone : '',
    email: user ? user.email : '',
    hostelAddress: user?.hostelAddress || '',
    quantity: 1,
    selectedColor: product && product.availableColors?.length
      ? product.availableColors[0]
      : 'Default',
    customNotes: product?.customNotes || ''
  });

  const idempotencyKeyRef = useRef(createIdempotencyKey());
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [createdOrder, setCreatedOrder] = useState(null);
  const [copiedKey, setCopiedKey] = useState('');
  const [wasCartOrder, setWasCartOrder] = useState(false);

  useEffect(() => {
    if (isOpen) {
      idempotencyKeyRef.current = createIdempotencyKey();
      setErrorMsg('');
    }
  }, [isOpen, product]);

  useEffect(() => {
    if (user) {
      setFormData((prev) => ({
        ...prev,
        customerName: prev.customerName || user.name || '',
        phone: prev.phone || user.phone || '',
        email: prev.email || user.email || '',
        hostelAddress: prev.hostelAddress || user.hostelAddress || ''
      }));
    }
  }, [user]);

  useEffect(() => {
    if (product?.customNotes) {
      setFormData((prev) => ({ ...prev, customNotes: product.customNotes }));
    }
  }, [product]);

  if (!isOpen) return null;

  const isCartOrder = !product && cart && cart.length > 0;
  if (!isSubmitted && !product && !isCartOrder) return null;

  const totalPrice = isCartOrder
    ? cart.reduce((sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 1), 0)
    : product
    ? Number(product.price || 0) * Number(formData.quantity || 1)
    : 0;

  const handleCopy = (value, key) => {
    navigator.clipboard?.writeText(value).then(() => {
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(''), 1800);
    });
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;
    setErrorMsg('');

    if (!formData.customerName.trim() || !formData.phone.trim() || !formData.hostelAddress.trim()) {
      setErrorMsg('Please fill in your Name, Phone Number, and Hostel/Address so we can contact you!');
      return;
    }

    setIsSubmitting(true);

    try {
      const payload = {
        customerName: formData.customerName.trim(),
        phone: formData.phone.trim(),
        email: formData.email.trim() || '',
        hostelAddress: formData.hostelAddress.trim(),
        customNotes: formData.customNotes.trim() || '',
        paymentMethod: 'Pay on Pickup / Delivery',
        idempotencyKey: idempotencyKeyRef.current
      };

      if (isCartOrder) {
        payload.items = cart.map((item) => ({
          id: item.id,
          productId: item._id || undefined,
          product: item.name,
          image: item.image || '',
          quantity: Number(item.quantity) || 1,
          price: Number(item.price) || 0,
          selectedColor: item.selectedColor || item.color || 'Default',
          customNotes: item.customNotes || formData.customNotes || ''
        }));
      } else {
        payload.items = [
          {
            id: product.id,
            productId: product._id || undefined,
            product: product.name,
            image: product.image || '',
            quantity: Number(formData.quantity) || 1,
            price: Number(product.price) || 0,
            selectedColor: formData.selectedColor || 'Default',
            customNotes: formData.customNotes || ''
          }
        ];
      }

      const customerToken = getCustomerToken();
      const response = await fetch(`${API_BASE_URL}/api/orders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(customerToken ? { Authorization: `Bearer ${customerToken}` } : {})
        },
        credentials: 'include',
        body: JSON.stringify(payload)
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        setErrorMsg(result.message || 'Unable to place order. Please try again.');
        return;
      }

      const trackingLink = `/track?orderId=${encodeURIComponent(result.orderId)}&token=${encodeURIComponent(result.trackingToken || '')}`;

      const orderRecord = {
        id: result.orderId,
        orderId: result.orderId,
        trackingToken: result.trackingToken || '',
        trackingLink,
        customerName: formData.customerName.trim(),
        phone: formData.phone.trim(),
        email: formData.email.trim() || 'N/A',
        hostelAddress: formData.hostelAddress.trim(),
        customNotes: formData.customNotes.trim() || 'None',
        totalPrice: result.order?.totalAmount ?? totalPrice,
        orderStatus: result.order?.orderStatus || 'Order Placed',
        date: new Date().toLocaleString('en-IN'),
        items: (result.order?.items || payload.items).map((item) => ({
          name: item.name || item.product,
          quantity: item.quantity,
          price: item.unitPrice ?? item.price
        }))
      };

      setWasCartOrder(isCartOrder);
      setCreatedOrder(orderRecord);

      try {
        confetti({ particleCount: 120, spread: 95, origin: { y: 0.5 } });
      } catch (_err) {
        // non-fatal
      }

      setIsSubmitted(true);

      if (onOrderPlaced) {
        onOrderPlaced(orderRecord);
      }
    } catch (err) {
      console.error('Order submit error:', err);
      setErrorMsg(`Failed to connect to server (${API_BASE_URL}). Please make sure the backend is running.`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCloseConfirmation = () => {
    // Only clear cart if this was actually a cart checkout!
    if (wasCartOrder && onClearCart) {
      onClearCart();
    }
    setIsSubmitted(false);
    setCreatedOrder(null);
    setWasCartOrder(false);
    setErrorMsg('');
    onClose();
  };

  if (isSubmitted && createdOrder) {
    return (
      <div className="modal-overlay">
        <div className="modal-dialog-box" style={{ animation: 'pinkCardPop 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275)' }}>
          <div className="modal-header-gradient" style={{ background: '#ecfdf5', borderBottom: '1.5px solid #a7f3d0' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <CheckCircle2 size={22} color="#059669" />
              <h3 className="modal-header-title" style={{ color: '#047857' }}>
                Order Received!
              </h3>
            </div>
            <button onClick={handleCloseConfirmation} className="btn-close-modal">
              <X size={20} />
            </button>
          </div>

          <div className="modal-body-scroll" style={{ textAlign: 'center', padding: '1.5rem' }}>
            <div className="pink-success-checkmark" style={{ margin: '0 auto 0.9rem auto' }}>
              <CheckCircle2 size={46} />
            </div>

            <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.35rem', fontWeight: 800, color: '#059669', margin: '0 0 0.4rem 0' }}>
              Your order has been received!
            </h3>

            <p style={{ fontSize: '0.86rem', color: '#374151', lineHeight: '1.5', margin: '0 0 1.1rem 0' }}>
              Save your Order ID and Tracking Code below to follow live updates as your gift is crafted.
            </p>

            {/* Secure Tracking Credential Card */}
            <div
              style={{
                background: '#fff9f7',
                border: '1.5px solid #f8c8cb',
                borderRadius: '14px',
                padding: '0.85rem 1rem',
                marginBottom: '1rem',
                textAlign: 'left'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.45rem' }}>
                <div>
                  <div style={{ fontSize: '0.7rem', color: '#888', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Order ID</div>
                  <div style={{ fontSize: '1rem', fontWeight: 800, color: '#d95e68' }}>{createdOrder.orderId}</div>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy(createdOrder.orderId, 'id')}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '5px 10px', borderRadius: '8px', background: '#fff0ed', color: '#d95e68', fontSize: '0.75rem', fontWeight: 600 }}
                >
                  {copiedKey === 'id' ? <Check size={13} /> : <Copy size={13} />}
                  {copiedKey === 'id' ? 'Copied' : 'Copy'}
                </button>
              </div>

              {createdOrder.trackingToken && (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '0.45rem', borderTop: '1px dashed #f8c8cb' }}>
                  <div style={{ overflow: 'hidden', paddingRight: '0.5rem' }}>
                    <div style={{ fontSize: '0.7rem', color: '#888', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Private Tracking Code</div>
                    <div style={{ fontSize: '0.78rem', fontWeight: 600, color: '#2d2b2b', wordBreak: 'break-all' }}>
                      {createdOrder.trackingToken}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy(createdOrder.trackingToken, 'token')}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '5px 10px', borderRadius: '8px', background: '#fff0ed', color: '#d95e68', fontSize: '0.75rem', fontWeight: 600, flexShrink: 0 }}
                  >
                    {copiedKey === 'token' ? <Check size={13} /> : <Copy size={13} />}
                    {copiedKey === 'token' ? 'Copied' : 'Copy'}
                  </button>
                </div>
              )}
            </div>

            <div className="pink-order-details-box">
              <div className="pink-details-header">
                <span>Order Summary</span>
                <span>{createdOrder.orderStatus}</span>
              </div>

              <div style={{ marginBottom: '0.6rem', borderBottom: '1px dashed #fbcfe8', paddingBottom: '0.4rem' }}>
                {createdOrder.items.map((item, idx) => (
                  <div key={idx} className="pink-detail-row">
                    <span className="pink-detail-label">{item.name} (×{item.quantity})</span>
                    <span className="pink-detail-value">₹{Number(item.price) * Number(item.quantity)}</span>
                  </div>
                ))}
              </div>

              <div className="pink-detail-row" style={{ fontSize: '0.9rem', fontWeight: 700 }}>
                <span className="pink-detail-label" style={{ color: '#d95e68', fontWeight: 700 }}>Total Order Amount</span>
                <span className="pink-detail-value" style={{ color: '#d95e68', fontWeight: 800 }}>₹{createdOrder.totalPrice}</span>
              </div>

              <div className="pink-detail-row" style={{ marginTop: '0.4rem' }}>
                <span className="pink-detail-label">Customer</span>
                <span className="pink-detail-value">{createdOrder.customerName} ({createdOrder.phone})</span>
              </div>

              <div className="pink-detail-row">
                <span className="pink-detail-label">Delivery Address</span>
                <span className="pink-detail-value">{createdOrder.hostelAddress}</span>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.65rem', marginTop: '1rem' }}>
              <Link
                to={createdOrder.trackingLink}
                onClick={handleCloseConfirmation}
                className="btn-pink-done"
                style={{
                  flex: 1,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.4rem',
                  textDecoration: 'none'
                }}
              >
                <ExternalLink size={15} />
                <span>Track Order</span>
              </Link>
              <button
                onClick={handleCloseConfirmation}
                style={{
                  padding: '0.75rem 1.1rem',
                  borderRadius: '999px',
                  border: '1.5px solid #e5e7eb',
                  color: '#374151',
                  fontWeight: 600,
                  fontSize: '0.88rem',
                  background: '#fff'
                }}
              >
                Continue
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="modal-overlay">
      <div className="modal-dialog-box">
        <div className="modal-header-gradient">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <ShoppingBag size={20} color="#d95e68" />
            <h3 className="modal-header-title">
              {isCartOrder ? 'Confirm Your Cart Order' : 'Place Your Handicraft Order'}
            </h3>
          </div>
          <button onClick={onClose} className="btn-close-modal">
            <X size={20} />
          </button>
        </div>

        <div className="modal-body-scroll">
          <form onSubmit={handleFormSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
            {errorMsg && (
              <div
                style={{
                  background: '#fef2f2',
                  border: '1px solid #fecaca',
                  color: '#b91c1c',
                  padding: '0.65rem 0.85rem',
                  borderRadius: '10px',
                  fontSize: '0.83rem',
                  fontWeight: 500
                }}
              >
                {errorMsg}
              </div>
            )}

            {isCartOrder ? (
              <div style={{ background: '#fff0ed', border: '1.5px solid #fce8e6', borderRadius: '16px', padding: '0.85rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                  <h4 style={{ fontFamily: 'var(--font-serif)', fontSize: '0.9rem', fontWeight: 700, margin: 0 }}>
                    Cart Items ({cart.reduce((sum, item) => sum + (item.quantity || 1), 0)})
                  </h4>
                  <span style={{ fontSize: '0.75rem', color: '#047857', display: 'flex', alignItems: 'center', gap: '0.2rem' }}>
                    <Truck size={12} /> Pay on Delivery / Pickup
                  </span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', maxHeight: '130px', overflowY: 'auto', paddingRight: '0.2rem' }}>
                  {cart.map((item) => (
                    <div key={item.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#ffffff', padding: '0.4rem 0.6rem', borderRadius: '8px', border: '1px solid #f1f5f9', fontSize: '0.825rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <img src={item.image} alt={item.name} style={{ width: '2rem', height: '2rem', borderRadius: '6px', objectFit: 'cover' }} />
                        <span style={{ fontWeight: 600, color: '#2d2b2b' }}>
                          {item.name} <span style={{ color: '#888', fontWeight: 400 }}>× {item.quantity}</span>
                        </span>
                      </div>
                      <span style={{ fontWeight: 700, color: '#d95e68' }}>₹{Number(item.price) * Number(item.quantity)}</span>
                    </div>
                  ))}
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.6rem', paddingTop: '0.4rem', borderTop: '1px dashed #fbcfe8' }}>
                  <span style={{ fontSize: '0.875rem', fontWeight: 700 }}>Total Order Amount:</span>
                  <span style={{ fontSize: '1.1rem', fontWeight: 800, color: '#d95e68' }}>₹{totalPrice}</span>
                </div>
              </div>
            ) : (
              <div className="product-snippet-card">
                <img src={product.image} alt={product.name} className="snippet-img" />
                <div style={{ flex: 1 }}>
                  <h4 style={{ fontFamily: 'var(--font-serif)', fontSize: '0.9rem', fontWeight: 700 }}>{product.name}</h4>
                  <div style={{ fontSize: '0.8rem', color: '#d95e68', fontWeight: 700 }}>
                    ₹{product.price} × {formData.quantity} = <strong>₹{totalPrice}</strong>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginTop: '0.35rem' }}>
                    <label style={{ fontSize: '0.72rem', color: '#666' }}>Qty:</label>
                    <input
                      type="number"
                      min={1}
                      max={product.stockQuantity || 50}
                      value={formData.quantity}
                      onChange={(e) =>
                        setFormData({ ...formData, quantity: Math.max(1, Number(e.target.value) || 1) })
                      }
                      style={{
                        width: '60px',
                        padding: '2px 6px',
                        borderRadius: '6px',
                        border: '1px solid #f0cfd2',
                        fontSize: '0.8rem'
                      }}
                    />
                    <span style={{ fontSize: '0.68rem', color: '#047857', display: 'flex', alignItems: 'center', gap: '0.2rem' }}>
                      <Truck size={11} /> Pay on Pickup / Delivery
                    </span>
                  </div>
                </div>
              </div>
            )}

            <div>
              <label className="form-label">Full Name *</label>
              <input
                type="text"
                required
                placeholder="e.g. Ananya Sharma"
                value={formData.customerName}
                onChange={(e) => setFormData({ ...formData, customerName: e.target.value })}
                className="form-input-text"
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              <div>
                <label className="form-label">WhatsApp Phone *</label>
                <input
                  type="tel"
                  required
                  placeholder="9876543210"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="form-input-text"
                />
              </div>

              <div>
                <label className="form-label">Email (for order updates)</label>
                <input
                  type="email"
                  placeholder="ananya@college.edu"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="form-input-text"
                />
              </div>
            </div>

            <div>
              <label className="form-label">Hostel / Campus Address *</label>
              <input
                type="text"
                required
                placeholder="e.g. Gargi Hostel, Room 304"
                value={formData.hostelAddress}
                onChange={(e) => setFormData({ ...formData, hostelAddress: e.target.value })}
                className="form-input-text"
              />
            </div>

            <div>
              <label className="form-label">Customization Notes / Text / Photo Drive Link</label>
              <textarea
                rows={2}
                placeholder="Engrave text, photo link or special instructions..."
                value={formData.customNotes}
                onChange={(e) => setFormData({ ...formData, customNotes: e.target.value })}
                className="form-input-text"
              />
            </div>

            <button type="submit" className="btn-submit-order" disabled={isSubmitting}>
              <Sparkles size={16} />
              <span>{isSubmitting ? 'Placing Order...' : `Confirm Order (₹${totalPrice})`}</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
