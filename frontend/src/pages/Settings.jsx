import { useState, useEffect } from 'react';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import { Store, Bell, Users, Plus, Save, Landmark, QrCode, Upload } from 'lucide-react';

const inputCls = 'w-full px-3.5 py-2.5 text-sm rounded-xl focus:outline-none';
const inputStyle = { border: '1px solid #E2E8F0', background: '#FAFAFA' };

export default function Settings() {
  useAuth();
  const [activeTab, setActiveTab] = useState('general');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [fetchError, setFetchError] = useState('');
  const [message, setMessage] = useState({ type: '', text: '' });

  const [profile, setProfile] = useState({
    businessName: '', ownerName: '', email: '', phone: '', address: '',
    gstNumber: '', upiId: '', bankName: '', accountNumber: '', ifscCode: '', paymentQrCode: '', logo: ''
  });

  const [notifs, setNotifs] = useState({ whatsapp: true, email: true, remind: false, daily: true });
  const [team] = useState([
    { name: 'Rahul Kumar', email: 'rahul@store.com', role: 'admin' },
    { name: 'Priya Mehta', email: 'priya@store.com', role: 'staff' },
  ]);

  const handleQrUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) { setMessage({ type: 'error', text: 'File exceeds 2MB limit.' }); return; }
    const reader = new FileReader();
    reader.onloadend = () => setProfile(prev => ({ ...prev, paymentQrCode: reader.result }));
    reader.readAsDataURL(file);
  };

  const handleLogoUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) { setMessage({ type: 'error', text: 'File exceeds 2MB limit.' }); return; }
    const reader = new FileReader();
    reader.onloadend = () => setProfile(prev => ({ ...prev, logo: reader.result }));
    reader.readAsDataURL(file);
  };

  useEffect(() => {
    const ac = new AbortController();
    setLoading(true);
    api.get('/stores/profile', { signal: ac.signal })
      .then(({ data }) => setProfile({
        businessName: data.businessName || '', ownerName: data.ownerName || '',
        email: data.email || '', phone: data.phone || '', address: data.address || '',
        gstNumber: data.gstNumber || '', upiId: data.upiId || '',
        bankName: data.bankName || '', accountNumber: data.accountNumber || '',
        ifscCode: data.ifscCode || '', paymentQrCode: data.paymentQrCode || '', logo: data.logo || ''
      }))
      .catch((err) => {
        if (err.name !== 'CanceledError' && err.name !== 'AbortError') {
          setFetchError('Failed to load settings');
        }
      })
      .finally(() => setLoading(false));
    return () => ac.abort();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage({ type: '', text: '' });
    try {
      const { data } = await api.put('/stores/profile', profile);
      const c = data.client;
      setProfile({
        businessName: c.businessName || '', ownerName: c.ownerName || '',
        email: c.email || '', phone: c.phone || '', address: c.address || '',
        gstNumber: c.gstNumber || '', upiId: c.upiId || '',
        bankName: c.bankName || '', accountNumber: c.accountNumber || '',
        ifscCode: c.ifscCode || '', paymentQrCode: c.paymentQrCode || '', logo: c.logo || ''
      });
      setMessage({ type: 'success', text: 'Settings saved successfully!' });
      setTimeout(() => setMessage({ type: '', text: '' }), 4000);
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Failed to save settings.' });
    } finally { setSaving(false); }
  };

  const tabs = [
    { id: 'general', label: 'General', icon: Store },
    { id: 'invoice', label: 'Invoice & Payment', icon: Landmark },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'team', label: 'Team Members', icon: Users },
  ];

  if (loading) return (
    <div className="flex items-center justify-center min-h-[400px]">
      <p className="text-sm animate-pulse" style={{ color: '#94A3B8' }}>Loading settings...</p>
    </div>
  );

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: 'var(--color-brand-dark)' }}>System Settings</h1>
        <p className="text-sm mt-0.5" style={{ color: 'var(--color-brand-muted)' }}>Manage store profile, billing, notifications and team</p>
      </div>

      {/* Error alert */}
      {fetchError && (
        <div className="text-sm p-3 rounded-xl font-medium" style={{ background: '#FEF2F2', color: 'var(--color-brand-danger)', border: '1px solid #FEE2E2' }}>
          {fetchError}
        </div>
      )}

      {/* Tabs */}
      <div className="brand-card">
        <div className="flex border-b" style={{ borderColor: 'var(--color-brand-border)' }}>
          {tabs.map(({ id, label, icon: Icon }) => (
            <button key={id} onClick={() => setActiveTab(id)} className="flex items-center gap-2 px-5 py-3.5 text-sm font-semibold cursor-pointer relative whitespace-nowrap" style={{
              color: activeTab === id ? 'var(--color-brand-primary)' : 'var(--color-brand-muted)',
              borderBottom: activeTab === id ? `2px solid var(--color-brand-primary)` : '2px solid transparent',
            }}>
              <Icon size={15} /> {label}
            </button>
          ))}
        </div>

        <div className="p-6">
          {message.text && (
            <div className="p-3 rounded-xl text-xs font-semibold mb-5" style={{
              background: message.type === 'success' ? '#ECFDF5' : '#FEF2F2',
              color: message.type === 'success' ? '#059669' : 'var(--color-brand-danger)',
              border: `1px solid ${message.type === 'success' ? '#D1FAE5' : '#FEE2E2'}`,
            }}>
              {message.text}
            </div>
          )}

          {/* GENERAL TAB */}
          {activeTab === 'general' && (
            <form onSubmit={handleSave} className="space-y-5 max-w-2xl">
              <div className="flex items-center gap-5 p-5 rounded-2xl" style={{ background: '#F8F7FF', border: '1px solid var(--color-brand-border)' }}>
                {profile.logo ? (
                  <img src={profile.logo} className="w-16 h-16 object-cover rounded-2xl" alt="Logo" style={{ border: '1px solid #E2E8F0' }} />
                ) : (
                  <div className="w-16 h-16 rounded-2xl flex items-center justify-center font-bold text-lg text-white" style={{ background: 'var(--color-brand-primary)' }}>
                    {(profile.businessName || 'G').charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="flex-1">
                  <p className="font-bold text-sm" style={{ color: 'var(--color-brand-dark)' }}>{profile.businessName || 'Your Store Name'}</p>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--color-brand-muted)' }}>{profile.email || 'Configure your details below'}</p>
                  <div className="flex gap-3 items-center mt-2">
                    <input type="file" accept="image/*" id="logo-upload" className="hidden" onChange={handleLogoUpload} />
                    <label htmlFor="logo-upload" className="flex items-center gap-1.5 text-xs font-semibold cursor-pointer" style={{ color: 'var(--color-brand-primary)' }}>
                      <Upload size={12} /> Upload Logo
                    </label>
                    {profile.logo && (
                      <button type="button" onClick={() => setProfile({ ...profile, logo: '' })} className="text-xs font-semibold cursor-pointer" style={{ color: 'var(--color-brand-danger)' }}>
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  { key: 'businessName', label: 'Business Name', req: true },
                  { key: 'ownerName', label: 'Owner Name', req: true },
                  { key: 'phone', label: 'Phone Number', req: true },
                  { key: 'email', label: 'Email Address', req: true },
                ].map(({ key, label, req }) => (
                  <div key={key}>
                    <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1.5" style={{ color: '#94A3B8' }}>{label}</label>
                    <input value={profile[key]} onChange={e => setProfile({ ...profile, [key]: e.target.value })} className={inputCls} style={inputStyle} required={req} />
                  </div>
                ))}
              </div>

              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1.5" style={{ color: '#94A3B8' }}>Store Address</label>
                <textarea value={profile.address} onChange={e => setProfile({ ...profile, address: e.target.value })} rows={3} className={inputCls + ' resize-none'} style={inputStyle} />
              </div>

              <button type="submit" disabled={saving} className="flex items-center gap-2 px-5 py-2.5 text-white text-sm font-bold rounded-xl cursor-pointer disabled:opacity-60" style={{ background: 'var(--color-brand-primary)' }}>
                <Save size={14} /> {saving ? 'Saving...' : 'Save Profile'}
              </button>
            </form>
          )}

          {/* INVOICE TAB */}
          {activeTab === 'invoice' && (
            <form onSubmit={handleSave} className="space-y-5 max-w-2xl">
              <div className="flex items-center gap-2 mb-2">
                <QrCode size={16} style={{ color: 'var(--color-brand-primary)' }} />
                <h3 className="font-semibold text-sm" style={{ color: 'var(--color-brand-dark)' }}>Tax &amp; Payment Configuration</h3>
              </div>
              <p className="text-xs" style={{ color: 'var(--color-brand-muted)' }}>These details appear on customer invoices and payment QR codes.</p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  { key: 'gstNumber', label: 'GSTIN Number', placeholder: '27ABCDE1234F1Z5', mono: true },
                  { key: 'upiId', label: 'UPI ID', placeholder: 'store@upi', mono: true },
                  { key: 'bankName', label: 'Bank Name', placeholder: 'State Bank of India' },
                  { key: 'accountNumber', label: 'Account Number', placeholder: '30012345678', mono: true },
                  { key: 'ifscCode', label: 'IFSC Code', placeholder: 'SBIN0001234', mono: true },
                ].map(({ key, label, placeholder, mono }) => (
                  <div key={key} className={key === 'ifscCode' ? 'md:col-span-2' : ''}>
                    <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1.5" style={{ color: '#94A3B8' }}>{label}</label>
                    <input value={profile[key]} placeholder={placeholder} onChange={e => setProfile({ ...profile, [key]: e.target.value })}
                      className={inputCls + (mono ? ' font-mono' : '')} style={inputStyle} />
                  </div>
                ))}
              </div>

              {/* QR Upload */}
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider mb-2" style={{ color: '#94A3B8' }}>Payment QR Image (Optional)</label>
                <div className="flex items-center gap-4 p-4 rounded-xl" style={{ border: '1px dashed #C7D2FE', background: '#F8F7FF' }}>
                  {profile.paymentQrCode ? (
                    <img src={profile.paymentQrCode} className="w-16 h-16 object-contain rounded-xl" alt="QR" style={{ border: '1px solid #E2E8F0' }} />
                  ) : (
                    <div className="w-16 h-16 rounded-xl flex items-center justify-center" style={{ background: 'var(--color-brand-primary-light)', border: '1px solid #C7D2FE' }}>
                      <QrCode size={24} style={{ color: 'var(--color-brand-primary)' }} />
                    </div>
                  )}
                  <div>
                    <input type="file" accept="image/*" id="qr-upload" className="hidden" onChange={handleQrUpload} />
                    <label htmlFor="qr-upload" className="inline-block px-4 py-2 text-xs font-bold rounded-xl cursor-pointer" style={{ background: 'var(--color-brand-primary)', color: '#fff' }}>
                      Choose QR Image
                    </label>
                    {profile.paymentQrCode && (
                      <button type="button" onClick={() => setProfile({ ...profile, paymentQrCode: '' })} className="block text-xs font-semibold mt-1.5 cursor-pointer" style={{ color: 'var(--color-brand-danger)' }}>
                        Remove
                      </button>
                    )}
                    <p className="text-[10px] mt-1" style={{ color: '#94A3B8' }}>JPG, PNG, WEBP. Max 2MB.</p>
                  </div>
                </div>
              </div>

              <button type="submit" disabled={saving} className="flex items-center gap-2 px-5 py-2.5 text-white text-sm font-bold rounded-xl cursor-pointer disabled:opacity-60" style={{ background: 'var(--color-brand-primary)' }}>
                <Save size={14} /> {saving ? 'Saving...' : 'Save Invoice Settings'}
              </button>
            </form>
          )}

          {/* NOTIFICATIONS TAB */}
          {activeTab === 'notifications' && (
            <div className="space-y-4 max-w-2xl">
              <div className="flex items-center gap-2 mb-4">
                <Bell size={16} style={{ color: 'var(--color-brand-primary)' }} />
                <h3 className="font-semibold text-sm" style={{ color: 'var(--color-brand-dark)' }}>Notification Preferences</h3>
              </div>
              {[
                { key: 'whatsapp', label: 'Sale receipt via WhatsApp', desc: 'Send PDF link to customer on invoice creation' },
                { key: 'email', label: 'Low stock alerts via Email', desc: 'Alert when inventory falls below threshold' },
                { key: 'remind', label: 'Vendor payment reminders', desc: 'Auto-remind 3 days before vendor due date' },
                { key: 'daily', label: 'Daily sales summary email', desc: 'Sent to admin address every day at 9 PM' },
              ].map(({ key, label, desc }) => (
                <div key={key} className="flex items-center justify-between p-4 rounded-xl" style={{ border: '1px solid var(--color-brand-border)' }}>
                  <div>
                    <p className="text-sm font-semibold" style={{ color: 'var(--color-brand-dark)' }}>{label}</p>
                    <p className="text-xs mt-0.5" style={{ color: 'var(--color-brand-muted)' }}>{desc}</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" checked={notifs[key]} onChange={() => setNotifs({ ...notifs, [key]: !notifs[key] })} className="sr-only" />
                    <div className="w-10 h-6 rounded-full transition-all" style={{ background: notifs[key] ? 'var(--color-brand-primary)' : '#E2E8F0' }}>
                      <div className="absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-all" style={{ left: notifs[key] ? '22px' : '4px' }} />
                    </div>
                  </label>
                </div>
              ))}
              <button onClick={() => { setMessage({ type: 'success', text: 'Notification preferences saved!' }); setTimeout(() => setMessage({ type: '', text: '' }), 4000); }}
                className="flex items-center gap-2 px-5 py-2.5 text-white text-sm font-bold rounded-xl cursor-pointer" style={{ background: 'var(--color-brand-primary)' }}>
                <Save size={14} /> Save Preferences
              </button>
            </div>
          )}

          {/* TEAM TAB */}
          {activeTab === 'team' && (
            <div className="space-y-4 max-w-2xl">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Users size={16} style={{ color: 'var(--color-brand-primary)' }} />
                  <h3 className="font-semibold text-sm" style={{ color: 'var(--color-brand-dark)' }}>Team Members</h3>
                </div>
              </div>
              <div className="divide-y rounded-2xl overflow-hidden" style={{ border: '1px solid var(--color-brand-border)' }}>
                {team.map((t, i) => (
                  <div key={i} className="flex items-center justify-between p-4 bg-white">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs text-white" style={{ background: 'var(--color-brand-primary)' }}>
                        {t.name.split(' ').map(n => n[0]).join('')}
                      </div>
                      <div>
                        <p className="text-sm font-semibold" style={{ color: 'var(--color-brand-dark)' }}>{t.name}</p>
                        <p className="text-xs" style={{ color: 'var(--color-brand-muted)' }}>{t.email} • <span className="capitalize font-semibold" style={{ color: 'var(--color-brand-primary)' }}>{t.role}</span></p>
                      </div>
                    </div>
                    <button className="px-3 py-1.5 text-xs font-bold rounded-xl cursor-pointer" style={{ border: '1px solid var(--color-brand-border)', color: 'var(--color-brand-muted)' }}>Edit</button>
                  </div>
                ))}
              </div>
              <button className="w-full flex items-center justify-center gap-2 py-3 text-sm font-bold rounded-xl cursor-pointer" style={{ border: '1px dashed #C7D2FE', color: 'var(--color-brand-primary)', background: '#F8F7FF' }}>
                <Plus size={15} /> Invite Team Member
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
