import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Edit3, Trash2, Upload, X, FolderTree } from 'lucide-react';
import { adminFetch, resolveImageUrl } from '../../config/api';

const EMPTY_CAT = {
  name: '',
  slug: '',
  description: '',
  badge: '',
  image: '',
  sortOrder: 0,
  isActive: true
};

export default function CategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_CAT);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadCategories = useCallback(async () => {
    setLoading(true);
    try {
      const data = await adminFetch('/api/categories?includeInactive=true');
      setCategories(data.categories || []);
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Failed to load categories.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...EMPTY_CAT, sortOrder: categories.length + 1 });
    setModalOpen(true);
  };

  const openEdit = (cat) => {
    setEditingId(cat._id);
    setForm({
      name: cat.name || '',
      slug: cat.slug || '',
      description: cat.description || '',
      badge: cat.badge || '',
      image: cat.image || '',
      sortOrder: cat.sortOrder ?? 0,
      isActive: cat.isActive !== false
    });
    setModalOpen(true);
  };

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('image', file);
      const data = await adminFetch('/api/uploads/image', { method: 'POST', body: fd });
      setForm((prev) => ({ ...prev, image: data.file?.url || data.file?.path || '' }));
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
        slug: form.slug.trim() || undefined,
        description: form.description.trim(),
        badge: form.badge.trim(),
        image: form.image.trim(),
        sortOrder: Number(form.sortOrder) || 0,
        isActive: Boolean(form.isActive)
      };

      if (editingId) {
        await adminFetch(`/api/categories/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload)
        });
        setFeedback({ type: 'success', text: 'Category updated.' });
      } else {
        await adminFetch('/api/categories', {
          method: 'POST',
          body: JSON.stringify(payload)
        });
        setFeedback({ type: 'success', text: 'Category created.' });
      }
      setModalOpen(false);
      loadCategories();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Save failed.' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await adminFetch(`/api/categories/${deleteTarget._id}`, { method: 'DELETE' });
      setFeedback({ type: 'success', text: `Category "${deleteTarget.name}" deleted.` });
      setDeleteTarget(null);
      loadCategories();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Delete failed.' });
      setDeleteTarget(null);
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
          <p style={{ fontSize: '0.88rem', color: '#666' }}>
            Organize gifts into categories shown on the Jnapika homepage & filter bar.
          </p>
          <button className="btn-admin-primary" onClick={openCreate}>
            <Plus size={16} /> Add Category
          </button>
        </div>

        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Category</th>
                <th>Slug</th>
                <th>Products</th>
                <th>Badge</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} className="admin-empty">Loading categories...</td></tr>
              ) : categories.length === 0 ? (
                <tr><td colSpan={6} className="admin-empty">No categories yet.</td></tr>
              ) : (
                categories.map((cat) => (
                  <tr key={cat._id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                        {cat.image ? (
                          <img src={resolveImageUrl(cat.image)} alt={cat.name} style={{ width: '40px', height: '40px', borderRadius: '9px', objectFit: 'cover' }} />
                        ) : (
                          <div style={{ width: '40px', height: '40px', borderRadius: '9px', background: '#fff0ed', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <FolderTree size={16} color="#d95e68" />
                          </div>
                        )}
                        <div>
                          <div style={{ fontWeight: 700 }}>{cat.name}</div>
                          <div style={{ fontSize: '0.75rem', color: '#888' }}>{cat.description?.slice(0, 48)}</div>
                        </div>
                      </div>
                    </td>
                    <td><code>{cat.slug}</code></td>
                    <td><strong>{cat.productCount ?? 0}</strong></td>
                    <td>{cat.badge || '—'}</td>
                    <td>
                      <span
                        className="admin-badge"
                        style={{
                          background: cat.isActive ? '#ecfdf5' : '#fef2f2',
                          color: cat.isActive ? '#047857' : '#b91c1c',
                          borderColor: cat.isActive ? '#a7f3d0' : '#fecaca'
                        }}
                      >
                        {cat.isActive ? 'Active' : 'Hidden'}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.4rem' }}>
                        <button className="btn-admin-ghost" onClick={() => openEdit(cat)}><Edit3 size={14} /> Edit</button>
                        <button className="btn-admin-danger" onClick={() => setDeleteTarget(cat)}><Trash2 size={14} /></button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="admin-modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="admin-modal-box" style={{ maxWidth: '540px' }} onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-header">
              <h3>{editingId ? 'Edit Category' : 'Add Category'}</h3>
              <button onClick={() => setModalOpen(false)}><X size={18} /></button>
            </div>
            <form onSubmit={handleSave}>
              <div className="admin-modal-body">
                <div className="admin-form-grid">
                  <div className="admin-form-group">
                    <label>Name *</label>
                    <input className="admin-input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                  </div>
                  <div className="admin-form-group">
                    <label>Slug (optional)</label>
                    <input className="admin-input" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder="auto-generated" />
                  </div>
                  <div className="admin-form-group">
                    <label>Badge</label>
                    <input className="admin-input" value={form.badge} onChange={(e) => setForm({ ...form, badge: e.target.value })} placeholder="Popular, New" />
                  </div>
                  <div className="admin-form-group">
                    <label>Sort Order</label>
                    <input type="number" className="admin-input" value={form.sortOrder} onChange={(e) => setForm({ ...form, sortOrder: e.target.value })} />
                  </div>
                  <div className="admin-form-group full">
                    <label>Description</label>
                    <textarea rows={2} className="admin-textarea" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                  </div>
                  <div className="admin-form-group full">
                    <label>Cover Image</label>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <input className="admin-input" style={{ flex: 1 }} value={form.image} onChange={(e) => setForm({ ...form, image: e.target.value })} placeholder="Image URL" />
                      <label className="btn-admin-secondary" style={{ cursor: 'pointer' }}>
                        <Upload size={14} /> {uploading ? '...' : 'Upload'}
                        <input type="file" accept="image/*" onChange={handleUpload} style={{ display: 'none' }} />
                      </label>
                    </div>
                  </div>
                  <div className="admin-form-group full">
                    <label className="admin-checkbox">
                      <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />
                      Visible on storefront
                    </label>
                  </div>
                </div>
              </div>
              <div className="admin-modal-footer">
                <button type="button" className="btn-admin-ghost" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn-admin-primary" disabled={saving}>{saving ? 'Saving...' : 'Save Category'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div className="admin-modal-overlay" onClick={() => setDeleteTarget(null)}>
          <div className="admin-modal-box" style={{ maxWidth: '400px' }} onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-header">
              <h3>Delete Category</h3>
              <button onClick={() => setDeleteTarget(null)}><X size={18} /></button>
            </div>
            <div className="admin-modal-body">
              <p>Delete category <strong>"{deleteTarget.name}"</strong>?</p>
            </div>
            <div className="admin-modal-footer">
              <button className="btn-admin-ghost" onClick={() => setDeleteTarget(null)}>Cancel</button>
              <button className="btn-admin-danger" onClick={handleDelete}>Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
