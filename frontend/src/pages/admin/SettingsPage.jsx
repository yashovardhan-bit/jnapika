import React, { useState, useEffect } from 'react';
import { Save, Shield, X } from 'lucide-react';
import { adminFetch } from '../../config/api';
import { useAdminAuth } from '../../context/AdminAuthContext';

export default function SettingsPage() {
  const { admin, updateProfile } = useAdminAuth();

  const [settings, setSettings] = useState({
    storeName: 'Jnapika',
    tagline: '',
    ownerPhone: '',
    ownerWhatsApp: '',
    ownerEmail: '',
    pickupAddress: '',
    deliveryFee: 0,
    freeDeliveryThreshold: 0,
    enableEmailNotifications: true,
    enableGoogleSheetsSync: true,
    lowStockThreshold: 5,
    orderConfirmationMessage: ''
  });
  const [integrations, setIntegrations] = useState({});
  const [feedback, setFeedback] = useState(null);
  const [saving, setSaving] = useState(false);

  const [profileForm, setProfileForm] = useState({
    name: admin?.name || '',
    currentPassword: '',
    newPassword: ''
  });
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    adminFetch('/api/admin/settings')
      .then((data) => {
        if (data.settings) setSettings((prev) => ({ ...prev, ...data.settings }));
        if (data.integrations) setIntegrations(data.integrations);
      })
      .catch((err) => setFeedback({ type: 'error', text: err.message }));
  }, []);

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const data = await adminFetch('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify({
          storeName: settings.storeName,
          tagline: settings.tagline,
          ownerPhone: settings.ownerPhone,
          ownerWhatsApp: settings.ownerWhatsApp,
          ownerEmail: settings.ownerEmail,
          pickupAddress: settings.pickupAddress,
          deliveryFee: Number(settings.deliveryFee) || 0,
          freeDeliveryThreshold: Number(settings.freeDeliveryThreshold) || 0,
          enableEmailNotifications: Boolean(settings.enableEmailNotifications),
          enableGoogleSheetsSync: Boolean(settings.enableGoogleSheetsSync),
          lowStockThreshold: Number(settings.lowStockThreshold) || 0,
          orderConfirmationMessage: settings.orderConfirmationMessage
        })
      });
      setSettings((prev) => ({ ...prev, ...data.settings }));
      setFeedback({ type: 'success', text: 'Store settings saved successfully!' });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Failed to save settings.' });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await updateProfile({
        name: profileForm.name.trim(),
        currentPassword: profileForm.currentPassword || undefined,
        newPassword: profileForm.newPassword || undefined
      });
      setProfileForm((prev) => ({ ...prev, currentPassword: '', newPassword: '' }));
      setFeedback({ type: 'success', text: 'Admin profile updated successfully!' });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Failed to update admin profile.' });
    } finally {
      setSavingProfile(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', maxWidth: '880px' }}>
      {feedback && (
        <div className={`admin-alert ${feedback.type}`}>
          <span>{feedback.text}</span>
          <button onClick={() => setFeedback(null)}><X size={15} /></button>
        </div>
      )}

      {/* Store Settings */}
      <form onSubmit={handleSaveSettings} className="admin-card">
        <div className="admin-card-header">
          <h2 className="admin-card-title">Store Configuration</h2>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <span className="admin-badge" style={{ background: integrations.emailConfigured ? '#ecfdf5' : '#fef3c7', color: integrations.emailConfigured ? '#047857' : '#92400e' }}>
              SMTP: {integrations.emailConfigured ? 'Active' : 'Not configured'}
            </span>
            <span className="admin-badge" style={{ background: integrations.googleSheetsConfigured ? '#ecfdf5' : '#f3f4f6', color: integrations.googleSheetsConfigured ? '#047857' : '#555' }}>
              Sheets: {integrations.googleSheetsConfigured ? 'Connected' : 'Off'}
            </span>
          </div>
        </div>

        <div className="admin-form-grid">
          <div className="admin-form-group">
            <label>Store Name</label>
            <input className="admin-input" value={settings.storeName} onChange={(e) => setSettings({ ...settings, storeName: e.target.value })} />
          </div>
          <div className="admin-form-group">
            <label>Owner Email (for new order alerts)</label>
            <input type="email" className="admin-input" value={settings.ownerEmail} onChange={(e) => setSettings({ ...settings, ownerEmail: e.target.value })} />
          </div>
          <div className="admin-form-group">
            <label>Phone Number</label>
            <input className="admin-input" value={settings.ownerPhone} onChange={(e) => setSettings({ ...settings, ownerPhone: e.target.value })} />
          </div>
          <div className="admin-form-group">
            <label>WhatsApp Number (digits only)</label>
            <input className="admin-input" value={settings.ownerWhatsApp} onChange={(e) => setSettings({ ...settings, ownerWhatsApp: e.target.value })} />
          </div>
          <div className="admin-form-group full">
            <label>Pickup / Store Address</label>
            <input className="admin-input" value={settings.pickupAddress} onChange={(e) => setSettings({ ...settings, pickupAddress: e.target.value })} />
          </div>
          <div className="admin-form-group">
            <label>Delivery Fee (₹)</label>
            <input type="number" min="0" className="admin-input" value={settings.deliveryFee} onChange={(e) => setSettings({ ...settings, deliveryFee: e.target.value })} />
          </div>
          <div className="admin-form-group">
            <label>Free Delivery Threshold (₹, 0 = always free)</label>
            <input type="number" min="0" className="admin-input" value={settings.freeDeliveryThreshold} onChange={(e) => setSettings({ ...settings, freeDeliveryThreshold: e.target.value })} />
          </div>
          <div className="admin-form-group full">
            <label>Order Confirmation Message</label>
            <textarea rows={2} className="admin-textarea" value={settings.orderConfirmationMessage} onChange={(e) => setSettings({ ...settings, orderConfirmationMessage: e.target.value })} />
          </div>
          <div className="admin-form-group full">
            <div className="admin-toggle-row">
              <label className="admin-checkbox">
                <input type="checkbox" checked={settings.enableEmailNotifications} onChange={(e) => setSettings({ ...settings, enableEmailNotifications: e.target.checked })} />
                Enable email notifications (requires SMTP env vars)
              </label>
              <label className="admin-checkbox">
                <input type="checkbox" checked={settings.enableGoogleSheetsSync} onChange={(e) => setSettings({ ...settings, enableGoogleSheetsSync: e.target.checked })} />
                Mirror new orders to Google Sheets backup
              </label>
            </div>
          </div>
        </div>

        <div style={{ marginTop: '1.1rem', display: 'flex', justifyContent: 'flex-end' }}>
          <button type="submit" className="btn-admin-primary" disabled={saving}>
            <Save size={15} /> {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </form>

      {/* Admin Account Security */}
      <form onSubmit={handleSaveProfile} className="admin-card">
        <div className="admin-card-header">
          <h2 className="admin-card-title" style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <Shield size={18} color="#d95e68" /> Admin Account Security
          </h2>
        </div>

        <div className="admin-form-grid">
          <div className="admin-form-group">
            <label>Admin Name</label>
            <input className="admin-input" required value={profileForm.name} onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })} />
          </div>
          <div className="admin-form-group">
            <label>Email (read-only)</label>
            <input className="admin-input" disabled value={admin?.email || ''} style={{ background: '#f9f5f5', color: '#777' }} />
          </div>
          <div className="admin-form-group">
            <label>Current Password (to change password)</label>
            <input type="password" className="admin-input" value={profileForm.currentPassword} onChange={(e) => setProfileForm({ ...profileForm, currentPassword: e.target.value })} />
          </div>
          <div className="admin-form-group">
            <label>New Password (min 8 chars)</label>
            <input type="password" minLength={8} className="admin-input" value={profileForm.newPassword} onChange={(e) => setProfileForm({ ...profileForm, newPassword: e.target.value })} />
          </div>
        </div>

        <div style={{ marginTop: '1.1rem', display: 'flex', justifyContent: 'flex-end' }}>
          <button type="submit" className="btn-admin-primary" disabled={savingProfile}>
            <Save size={15} /> {savingProfile ? 'Updating...' : 'Update Profile'}
          </button>
        </div>
      </form>
    </div>
  );
}
