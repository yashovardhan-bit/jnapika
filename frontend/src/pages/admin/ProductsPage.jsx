import React, { useState, useEffect, useCallback } from 'react';
import {
  Plus, Search, Edit3, Trash2, Upload, Star, X, Eye, EyeOff, Image as ImageIcon
} from 'lucide-react';
import { adminFetch, resolveImageUrl } from '../../config/api';
import { formatCurrency } from '../../constants/orderStatus';

const EMPTY_FORM = {
  name: '',
  categorySlug: '',
  price: '',
  discountPrice: '',
  priceNote: '',
  description: '',
  material: '',
  deliveryTime: '24-48 Hours',
  stockQuantity: 25,
  image: '',
  offerBadge: '',
  isAvailable: true,
  isFeatured: false,
  isPersonalized: true
};

export default function ProductsPage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [feedback, setFeedback] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ includeUnavailable: 'true', limit: '500' });
      if (categoryFilter !== 'all') qs.set('category', categoryFilter);
      if (search.trim()) qs.set('search', search.trim());

      const [prodData, catData] = await Promise.all([
        adminFetch(`/api/products?${qs.toString()}`),
        adminFetch('/api/categories?includeInactive=true')
      ]);
      setProducts(prodData.products || []);
      setCategories(catData.categories || []);
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Failed to load products.' });
    } finally {
      setLoading(false);
    }
  }, [categoryFilter, search]);

  useEffect(() => {
    const timer = setTimeout(loadData, 200);
    return () => clearTimeout(timer);
  }, [loadData]);

  const openCreateModal = () => {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      categorySlug: categories[0]?.slug || 'personalized'
    });
    setModalOpen(true);
  };

  const openEditModal = (p) => {
    setEditingId(p._id);
    setForm({
      name: p.name || '',
      categorySlug: p.categorySlug || p.category || '',
      price: p.price ?? '',
      discountPrice: p.discountPrice ?? '',
      priceNote: p.priceNote || '',
      description: p.description || '',
      material: p.material || '',
      deliveryTime: p.deliveryTime || '24-48 Hours',
      stockQuantity: p.stockQuantity ?? 0,
      image: p.image || '',
      offerBadge: p.offerBadge || '',
      isAvailable: p.isAvailable !== false,
      isFeatured: Boolean(p.isFeatured),
      isPersonalized: Boolean(p.isPersonalized)
    });
    setModalOpen(true);
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('image', file);
      const data = await adminFetch('/api/uploads/image', {
        method: 'POST',
        body: fd
      });
      setForm((prev) => ({ ...prev, image: data.file?.url || data.file?.path || '' }));
      setFeedback({ type: 'success', text: 'Image uploaded successfully!' });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Image upload failed.' });
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        categorySlug: form.categorySlug,
        price: Number(form.price),
        discountPrice: form.discountPrice === '' ? null : Number(form.discountPrice),
        priceNote: form.priceNote.trim(),
        description: form.description.trim(),
        material: form.material.trim(),
        deliveryTime: form.deliveryTime.trim(),
        stockQuantity: Number(form.stockQuantity) || 0,
        image: form.image.trim(),
        images: form.image.trim() ? [form.image.trim()] : [],
        offerBadge: form.offerBadge.trim(),
        isAvailable: Boolean(form.isAvailable),
        isFeatured: Boolean(form.isFeatured),
        isPersonalized: Boolean(form.isPersonalized)
      };

      if (editingId) {
        await adminFetch(`/api/products/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload)
        });
        setFeedback({ type: 'success', text: 'Product updated — changes are now live on the storefront!' });
      } else {
        await adminFetch('/api/products', {
          method: 'POST',
          body: JSON.stringify(payload)
        });
        setFeedback({ type: 'success', text: 'New product added — it is now live on the storefront!' });
      }
      setModalOpen(false);
      loadData();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Failed to save product.' });
    } finally {
      setSaving(false);
    }
  };

  const handleQuickToggle = async (product, field) => {
    try {
      await adminFetch(`/api/products/${product._id}`, {
        method: 'PUT',
        body: JSON.stringify({ [field]: !product[field] })
      });
      setProducts((prev) =>
        prev.map((p) => (p._id === product._id ? { ...p, [field]: !p[field] } : p))
      );
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Update failed.' });
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await adminFetch(`/api/products/${deleteTarget._id}`, { method: 'DELETE' });
      setFeedback({ type: 'success', text: `"${deleteTarget.name}" deleted.` });
      setDeleteTarget(null);
      loadData();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Delete failed.' });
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
                placeholder="Search products..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <select
              className="admin-select"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value="all">All Categories</option>
              {categories.map((c) => (
                <option key={c._id} value={c.slug}>{c.name}</option>
              ))}
            </select>
          </div>
          <button className="btn-admin-primary" onClick={openCreateModal}>
            <Plus size={16} /> Add Product
          </button>
        </div>

        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Category</th>
                <th>Price</th>
                <th>Stock</th>
                <th>Featured</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={7} className="admin-empty">Loading products...</td></tr>
              ) : products.length === 0 ? (
                <tr><td colSpan={7} className="admin-empty">No products found. Click "Add Product" to create one.</td></tr>
              ) : (
                products.map((p) => (
                  <tr key={p._id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                        {p.image ? (
                          <img
                            src={resolveImageUrl(p.image)}
                            alt={p.name}
                            style={{ width: '44px', height: '44px', borderRadius: '9px', objectFit: 'cover', border: '1px solid #f2dcde' }}
                          />
                        ) : (
                          <div style={{ width: '44px', height: '44px', borderRadius: '9px', background: '#fff0ed', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <ImageIcon size={18} color="#d95e68" />
                          </div>
                        )}
                        <div>
                          <div style={{ fontWeight: 600 }}>{p.name}</div>
                          {p.offerBadge && (
                            <span style={{ fontSize: '0.7rem', color: '#d95e68', fontWeight: 600 }}>{p.offerBadge}</span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td style={{ textTransform: 'capitalize', color: '#666' }}>{p.categorySlug}</td>
                    <td>
                      <div style={{ fontWeight: 700, color: '#2d2b2b' }}>
                        {formatCurrency(p.discountPrice ?? p.price)}
                      </div>
                      {typeof p.discountPrice === 'number' && p.discountPrice < p.price && (
                        <div style={{ fontSize: '0.72rem', color: '#999', textDecoration: 'line-through' }}>
                          {formatCurrency(p.price)}
                        </div>
                      )}
                    </td>
                    <td>
                      <strong style={{ color: p.stockQuantity <= 5 ? '#b45309' : '#047857' }}>
                        {p.stockQuantity}
                      </strong>
                    </td>
                    <td>
                      <button
                        onClick={() => handleQuickToggle(p, 'isFeatured')}
                        title="Toggle Featured"
                        style={{
                          padding: '4px 8px',
                          borderRadius: '8px',
                          background: p.isFeatured ? '#fef3c7' : '#f3f4f6',
                          color: p.isFeatured ? '#b45309' : '#9ca3af',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          fontSize: '0.75rem',
                          fontWeight: 700
                        }}
                      >
                        <Star size={13} fill={p.isFeatured ? '#f59e0b' : 'none'} />
                        {p.isFeatured ? 'Yes' : 'No'}
                      </button>
                    </td>
                    <td>
                      <button
                        onClick={() => handleQuickToggle(p, 'isAvailable')}
                        className="admin-badge"
                        style={{
                          background: p.isAvailable ? '#ecfdf5' : '#fef2f2',
                          color: p.isAvailable ? '#047857' : '#b91c1c',
                          borderColor: p.isAvailable ? '#a7f3d0' : '#fecaca',
                          cursor: 'pointer'
                        }}
                      >
                        {p.isAvailable ? <Eye size={12} /> : <EyeOff size={12} />}
                        {p.isAvailable ? 'Active' : 'Hidden'}
                      </button>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.4rem' }}>
                        <button className="btn-admin-ghost" onClick={() => openEditModal(p)} title="Edit">
                          <Edit3 size={14} /> Edit
                        </button>
                        <button className="btn-admin-danger" onClick={() => setDeleteTarget(p)} title="Delete">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="admin-modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="admin-modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-header">
              <h3>{editingId ? 'Edit Product' : 'Add New Product'}</h3>
              <button onClick={() => setModalOpen(false)}><X size={19} /></button>
            </div>
            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
              <div className="admin-modal-body">
                <div className="admin-form-grid">
                  <div className="admin-form-group full">
                    <label>Product Name *</label>
                    <input
                      className="admin-input"
                      required
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      placeholder="e.g. Personalized Wax-Sealed Letter"
                    />
                  </div>

                  <div className="admin-form-group">
                    <label>Category *</label>
                    <select
                      className="admin-select"
                      required
                      value={form.categorySlug}
                      onChange={(e) => setForm({ ...form, categorySlug: e.target.value })}
                    >
                      {categories.map((c) => (
                        <option key={c._id} value={c.slug}>{c.name}</option>
                      ))}
                      {!categories.some((c) => c.slug === form.categorySlug) && form.categorySlug && (
                        <option value={form.categorySlug}>{form.categorySlug}</option>
                      )}
                    </select>
                  </div>

                  <div className="admin-form-group">
                    <label>Offer Badge (optional)</label>
                    <input
                      className="admin-input"
                      value={form.offerBadge}
                      onChange={(e) => setForm({ ...form, offerBadge: e.target.value })}
                      placeholder="e.g. Bestseller, New, Hot Deal"
                    />
                  </div>

                  <div className="admin-form-group">
                    <label>Price (₹) *</label>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      required
                      className="admin-input"
                      value={form.price}
                      onChange={(e) => setForm({ ...form, price: e.target.value })}
                    />
                  </div>

                  <div className="admin-form-group">
                    <label>Discount Price (₹, optional)</label>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      className="admin-input"
                      value={form.discountPrice}
                      onChange={(e) => setForm({ ...form, discountPrice: e.target.value })}
                      placeholder="Lower than regular price"
                    />
                  </div>

                  <div className="admin-form-group">
                    <label>Stock Quantity *</label>
                    <input
                      type="number"
                      min="0"
                      required
                      className="admin-input"
                      value={form.stockQuantity}
                      onChange={(e) => setForm({ ...form, stockQuantity: e.target.value })}
                    />
                  </div>

                  <div className="admin-form-group">
                    <label>Price Note (optional)</label>
                    <input
                      className="admin-input"
                      value={form.priceNote}
                      onChange={(e) => setForm({ ...form, priceNote: e.target.value })}
                      placeholder="e.g. Per card"
                    />
                  </div>

                  <div className="admin-form-group">
                    <label>Material</label>
                    <input
                      className="admin-input"
                      value={form.material}
                      onChange={(e) => setForm({ ...form, material: e.target.value })}
                      placeholder="e.g. Parchment paper + Wax seal"
                    />
                  </div>

                  <div className="admin-form-group">
                    <label>Estimated Delivery</label>
                    <input
                      className="admin-input"
                      value={form.deliveryTime}
                      onChange={(e) => setForm({ ...form, deliveryTime: e.target.value })}
                      placeholder="24-48 Hours"
                    />
                  </div>

                  <div className="admin-form-group full">
                    <label>Product Image (upload or paste URL)</label>
                    <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center', flexWrap: 'wrap' }}>
                      <input
                        className="admin-input"
                        style={{ flex: 1, minWidth: '200px' }}
                        value={form.image}
                        onChange={(e) => setForm({ ...form, image: e.target.value })}
                        placeholder="https://... or upload an image file"
                      />
                      <label className="btn-admin-secondary" style={{ cursor: 'pointer' }}>
                        <Upload size={14} />
                        <span>{uploading ? 'Uploading...' : 'Upload Image'}</span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/gif"
                          onChange={handleImageUpload}
                          style={{ display: 'none' }}
                          disabled={uploading}
                        />
                      </label>
                    </div>
                    {form.image && (
                      <img
                        src={resolveImageUrl(form.image)}
                        alt="Preview"
                        style={{
                          width: '120px',
                          height: '96px',
                          objectFit: 'cover',
                          borderRadius: '10px',
                          marginTop: '0.5rem',
                          border: '1px solid #f2dcde'
                        }}
                      />
                    )}
                  </div>

                  <div className="admin-form-group full">
                    <label>Description</label>
                    <textarea
                      rows={3}
                      className="admin-textarea"
                      value={form.description}
                      onChange={(e) => setForm({ ...form, description: e.target.value })}
                      placeholder="Describe this handcrafted gift..."
                    />
                  </div>

                  <div className="admin-form-group full">
                    <div className="admin-toggle-row">
                      <label className="admin-checkbox">
                        <input
                          type="checkbox"
                          checked={form.isAvailable}
                          onChange={(e) => setForm({ ...form, isAvailable: e.target.checked })}
                        />
                        Available on storefront
                      </label>
                      <label className="admin-checkbox">
                        <input
                          type="checkbox"
                          checked={form.isFeatured}
                          onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
                        />
                        Featured product
                      </label>
                      <label className="admin-checkbox">
                        <input
                          type="checkbox"
                          checked={form.isPersonalized}
                          onChange={(e) => setForm({ ...form, isPersonalized: e.target.checked })}
                        />
                        Personalized gift
                      </label>
                    </div>
                  </div>
                </div>
              </div>
              <div className="admin-modal-footer">
                <button type="button" className="btn-admin-ghost" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn-admin-primary" disabled={saving || uploading}>
                  {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      {deleteTarget && (
        <div className="admin-modal-overlay" onClick={() => setDeleteTarget(null)}>
          <div className="admin-modal-box" style={{ maxWidth: '420px' }} onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-header">
              <h3>Confirm Delete</h3>
              <button onClick={() => setDeleteTarget(null)}><X size={18} /></button>
            </div>
            <div className="admin-modal-body">
              <p style={{ fontSize: '0.92rem', color: '#444' }}>
                Are you sure you want to permanently delete <strong>"{deleteTarget.name}"</strong>?
                This action cannot be undone.
              </p>
            </div>
            <div className="admin-modal-footer">
              <button className="btn-admin-ghost" onClick={() => setDeleteTarget(null)}>Cancel</button>
              <button className="btn-admin-danger" onClick={handleConfirmDelete}>
                <Trash2 size={14} /> Delete Product
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
