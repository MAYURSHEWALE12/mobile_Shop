import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import { Plus, Truck, Phone, Mail, AlertCircle, DollarSign, ShoppingBag, X, Check, Clock, Calendar, FileText } from 'lucide-react';

const P = '#4338CA';

export default function Vendors() {
  const navigate = useNavigate();
  const [vendors, setVendors] = useState([]);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ name: '', company: '', phone: '', email: '', gstNumber: '' });
  const [error, setError] = useState('');

  // Payment states
  const [payVendor, setPayVendor] = useState(null);
  const [payForm, setPayForm] = useState({ amount: '', method: 'bank_transfer', reference: '', notes: '' });
  const [payError, setPayError] = useState('');
  const [paying, setPaying] = useState(false);

  // Payment History states
  const [showPayments, setShowPayments] = useState(false);
  const [paymentsList, setPaymentsList] = useState([]);
  const [loadingPayments, setLoadingPayments] = useState(false);

  // Vendor Details states
  const [selectedVendorDetails, setSelectedVendorDetails] = useState(null);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [detailsTab, setDetailsTab] = useState('orders'); // 'orders' | 'payments'

  useEffect(() => {
    const c = new AbortController();
    api.get('/vendors', { signal: c.signal }).then(({ data }) => setVendors(data)).catch(() => {});
    return () => c.abort();
  }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/vendors/add', form);
      setVendors([data, ...vendors]);
      setShowAdd(false);
      setForm({ name: '', company: '', phone: '', email: '', gstNumber: '' });
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add vendor');
    }
  };

  const handlePayClick = (e, vendor) => {
    e.stopPropagation(); // Prevent opening vendor details when clicking Pay Dues button
    setPayVendor(vendor);
    setPayForm({
      amount: vendor.totalDue || '',
      method: 'bank_transfer',
      reference: '',
      notes: `Settlement payment for PO dues.`
    });
    setPayError('');
  };

  const handlePaySubmit = async (e) => {
    e.preventDefault();
    if (!payForm.amount || Number(payForm.amount) <= 0) {
      setPayError('Please enter a valid payment amount.');
      return;
    }
    setPaying(true);
    setPayError('');
    try {
      const { data } = await api.post(`/vendors/${payVendor._id}/pay`, {
        amount: Number(payForm.amount),
        method: payForm.method,
        reference: payForm.reference,
        notes: payForm.notes
      });
      setVendors(prev => prev.map(v => v._id === payVendor._id ? data.vendor : v));
      // Update details view if it's currently showing for this vendor
      if (selectedVendorDetails && selectedVendorDetails.vendor._id === payVendor._id) {
        setSelectedVendorDetails(prev => ({
          ...prev,
          vendor: data.vendor
        }));
      }
      setPayVendor(null);
    } catch (err) {
      setPayError(err.response?.data?.message || 'Payment processing failed.');
    } finally {
      setPaying(false);
    }
  };

  const handleOpenPayments = () => {
    setShowPayments(true);
    setLoadingPayments(true);
    api.get('/vendors/payments')
      .then(({ data }) => {
        setPaymentsList(data || []);
      })
      .catch(() => {
        alert('Failed to load payments history');
      })
      .finally(() => {
        setLoadingPayments(false);
      });
  };

  const handleVendorClick = (vendor) => {
    setLoadingDetails(true);
    setDetailsTab('orders');
    api.get(`/vendors/${vendor._id}`)
      .then(({ data }) => {
        setSelectedVendorDetails(data);
      })
      .catch(() => {
        alert('Failed to load vendor details');
      })
      .finally(() => {
        setLoadingDetails(false);
      });
  };

  const totalDues = vendors.reduce((s, v) => s + (v.outstandingBalance || 0), 0);
  const activeVendors = vendors.filter(v => v.isActive).length;
  const activeOrders = vendors.filter(v => (v.outstandingBalance || 0) > 0).length;

  const getPaymentStatusStyle = (status) => {
    if (status === 'paid') return { background: '#ECFDF5', color: '#059669' };
    if (status === 'partial') return { background: '#FFF7ED', color: '#EA580C' };
    return { background: '#FEF2F2', color: '#DC2626' };
  };

  const getFulfillmentStatusStyle = (status) => {
    if (status === 'received') return { background: '#ECFDF5', color: '#059669' };
    if (status === 'cancelled') return { background: '#F1F5F9', color: '#64748B' };
    return { background: '#FEF3C7', color: '#D97706' }; // pending
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--color-brand-dark)' }}>Supplier Management</h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--color-brand-muted)' }}>Track vendors, dues, and purchase relationships</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={handleOpenPayments} className="flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl cursor-pointer" style={{ border: '1px solid var(--color-brand-border)', color: P, background: '#fff' }}>
            <DollarSign size={15} /> Payment History
          </button>
          <button onClick={() => navigate('/vendors/po')} className="flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl cursor-pointer" style={{ border: '1px solid var(--color-brand-border)', color: P, background: '#fff' }}>
            <ShoppingBag size={15} /> New Purchase Order
          </button>
          <button onClick={() => setShowAdd(!showAdd)} className="flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl text-white cursor-pointer" style={{ background: P }}>
            <Plus size={15} /> Add New Supplier
          </button>
        </div>
      </div>

      {error && <div className="text-sm p-3 rounded-xl font-medium" style={{ background: '#FEF2F2', color: '#DC2626', border: '1px solid #FEE2E2' }}>{error}</div>}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="brand-card p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider" style={{ color: '#94A3B8' }}>Total Vendors</p>
              <p className="text-3xl font-bold mt-1" style={{ color: 'var(--color-brand-dark)' }}>{vendors.length}</p>
              <p className="text-xs font-semibold mt-1" style={{ color: '#10B981' }}>{activeVendors} Active</p>
            </div>
            <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ background: '#EEF2FF' }}>
              <Truck size={20} style={{ color: P }} />
            </div>
          </div>
        </div>
        <div className="brand-card p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider" style={{ color: '#94A3B8' }}>Active Orders</p>
              <p className="text-3xl font-bold mt-1" style={{ color: 'var(--color-brand-dark)' }}>{activeOrders}</p>
              <p className="text-xs font-semibold mt-1" style={{ color: '#F59E0B' }}>Pending payment</p>
            </div>
            <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ background: '#FEF3C7' }}>
              <ShoppingBag size={20} style={{ color: '#D97706' }} />
            </div>
          </div>
        </div>
        <div className="brand-card p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider" style={{ color: '#94A3B8' }}>Total Dues</p>
              <p className="text-3xl font-bold mt-1" style={{ color: '#EF4444' }}>₹{totalDues.toLocaleString()}</p>
              <p className="text-xs font-semibold mt-1" style={{ color: '#EF4444' }}>Outstanding balance</p>
            </div>
            <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ background: '#FEF2F2' }}>
              <DollarSign size={20} style={{ color: '#EF4444' }} />
            </div>
          </div>
        </div>
      </div>

      {showAdd && (
        <form onSubmit={handleAdd} className="brand-card p-6 grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { key: 'name', label: 'Contact Name', req: true },
            { key: 'company', label: 'Company Name', req: false },
            { key: 'phone', label: 'Phone', req: true },
            { key: 'email', label: 'Email', req: false },
            { key: 'gstNumber', label: 'GST Number', req: false },
          ].map(({ key, label, req }) => (
            <div key={key}>
              <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1.5" style={{ color: '#94A3B8' }}>{label}</label>
              <input placeholder={label} required={req} value={form[key]} onChange={e => setForm({ ...form, [key]: e.target.value })}
                className="w-full px-3 py-2.5 text-sm rounded-xl focus:outline-none" style={{ border: '1px solid #E2E8F0' }} />
            </div>
          ))}
          <div className="flex gap-2 md:col-span-3">
            <button type="submit" className="px-5 py-2.5 text-white text-sm font-semibold rounded-xl cursor-pointer" style={{ background: P }}>Save Supplier</button>
            <button type="button" onClick={() => setShowAdd(false)} className="px-5 py-2.5 text-sm font-semibold rounded-xl cursor-pointer" style={{ border: '1px solid #E2E8F0', color: '#64748B' }}>Cancel</button>
          </div>
        </form>
      )}

      {loadingDetails && (
        <div className="text-center py-4">
          <p className="text-sm animate-pulse" style={{ color: '#94A3B8' }}>Loading supplier profile...</p>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {vendors.map((v) => (
          <div key={v._id} onClick={() => handleVendorClick(v)} className="brand-card p-5 cursor-pointer hover:shadow-md transition-all">
            <div className="flex items-start justify-between mb-4">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-sm" style={{ color: 'var(--color-brand-dark)' }}>{v.company || v.name}</h3>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full" style={{ background: v.isActive ? '#ECFDF5' : '#FEF2F2', color: v.isActive ? '#059669' : '#DC2626' }}>
                    {v.isActive ? 'Active' : 'Inactive'}
                  </span>
                </div>
                <p className="text-xs mt-0.5" style={{ color: 'var(--color-brand-muted)' }}>Contact: {v.name}</p>
              </div>
              <div className="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm" style={{ background: '#EEF2FF', color: P }}>
                {(v.company || v.name || 'V')[0]}
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-xs" style={{ color: 'var(--color-brand-muted)' }}>
                <Phone size={12} /> <span>{v.phone}</span>
              </div>
              {v.email && (
                <div className="flex items-center gap-2 text-xs" style={{ color: 'var(--color-brand-muted)' }}>
                  <Mail size={12} /> <span>{v.email}</span>
                </div>
              )}
              <div className="flex items-center gap-2">
                <AlertCircle size={12} style={{ color: '#EF4444' }} />
                <span className="text-xs font-semibold" style={{ color: '#EF4444' }}>
                  Active Dues: ₹{(v.outstandingBalance || 0).toLocaleString()}
                </span>
              </div>
            </div>

            <div className="mt-4 pt-4 flex justify-between items-center" style={{ borderTop: '1px solid #F1F0FF' }}>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: '#94A3B8' }}>Total Balance</p>
                <p className="text-sm font-bold" style={{ color: 'var(--color-brand-dark)' }}>₹{(v.totalDue || 0).toLocaleString()}</p>
              </div>
              <div className="flex gap-2">
                <button onClick={(e) => handlePayClick(e, v)} disabled={!v.totalDue} className="px-3 py-1.5 text-xs font-bold rounded-xl cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed" style={{ border: '1px solid #FEE2E2', color: '#DC2626', background: '#FEF2F2' }}>
                  Pay Dues
                </button>
                <button onClick={(e) => { e.stopPropagation(); navigate('/vendors/po'); }} className="px-3 py-1.5 text-xs font-bold rounded-xl cursor-pointer" style={{ border: '1px solid var(--color-brand-border)', color: P, background: '#EEF2FF' }}>
                  New PO
                </button>
              </div>
            </div>
          </div>
        ))}
        {vendors.length === 0 && (
          <div className="brand-card p-10 text-center md:col-span-2">
            <p className="text-sm" style={{ color: '#94A3B8' }}>No suppliers yet. Add your first supplier above.</p>
          </div>
        )}
      </div>

      {/* ── PAY DUES MODAL ────────────────────────────────────────── */}
      {payVendor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-indigo-950/30 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Pay Vendor Dues">
          <div className="bg-white rounded-2xl w-full max-w-sm flex flex-col shadow-2xl p-6" style={{ border: '1px solid var(--color-brand-border)' }}>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-bold text-sm" style={{ color: 'var(--color-brand-dark)' }}>Record Vendor Payment</h3>
                <p className="text-xs mt-0.5 text-slate-500">Supplier: <strong className="font-bold text-slate-700">{payVendor.company || payVendor.name}</strong></p>
              </div>
              <button onClick={() => setPayVendor(null)} className="p-1 rounded-lg hover:bg-slate-100 cursor-pointer" style={{ color: '#94A3B8' }}>
                <X size={16} />
              </button>
            </div>

            {payError && <div className="text-xs font-semibold p-3 rounded-xl mb-3" style={{ background: '#FEF2F2', color: '#DC2626' }}>{payError}</div>}

            <form onSubmit={handlePaySubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-3 p-3 rounded-xl text-center" style={{ background: '#F8F7FF', border: '1px solid var(--color-brand-border)' }}>
                <div>
                  <p className="text-[9px] font-semibold text-slate-400 uppercase tracking-wider">Unpaid Dues</p>
                  <p className="text-sm font-extrabold text-rose-600">₹{(payVendor.totalDue || 0).toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-[9px] font-semibold text-slate-400 uppercase tracking-wider">Remaining</p>
                  <p className="text-sm font-extrabold text-emerald-600">
                    ₹{Math.max(0, payVendor.totalDue - (Number(payForm.amount) || 0)).toLocaleString()}
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1.5" style={{ color: '#94A3B8' }}>Payment Amount (₹)</label>
                <input type="number" min="1" max={payVendor.totalDue} value={payForm.amount} onChange={e => setPayForm({ ...payForm, amount: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-xl focus:outline-none" style={{ border: '1px solid #E2E8F0' }} required />
              </div>

              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1.5" style={{ color: '#94A3B8' }}>Payment Method</label>
                <select value={payForm.method} onChange={e => setPayForm({ ...payForm, method: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-xl focus:outline-none" style={{ border: '1px solid #E2E8F0', background: '#fff' }}>
                  <option value="bank_transfer">Bank Transfer</option>
                  <option value="upi">UPI / Digital</option>
                  <option value="cash">Cash</option>
                  <option value="card">Card</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1.5" style={{ color: '#94A3B8' }}>Reference ID / Txn # (Optional)</label>
                <input placeholder="e.g. TXN10024928" value={payForm.reference} onChange={e => setPayForm({ ...payForm, reference: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-xl focus:outline-none font-mono text-xs" style={{ border: '1px solid #E2E8F0' }} />
              </div>

              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1.5" style={{ color: '#94A3B8' }}>Internal Notes (Optional)</label>
                <textarea rows={2} placeholder="Paid via bank transfer settlement" value={payForm.notes} onChange={e => setPayForm({ ...payForm, notes: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-xl focus:outline-none resize-none" style={{ border: '1px solid #E2E8F0' }} />
              </div>

              <div className="flex gap-2 pt-2">
                <button type="button" onClick={() => setPayVendor(null)} className="flex-1 py-2 text-xs font-semibold rounded-xl cursor-pointer" style={{ border: '1px solid var(--color-brand-border)', color: 'var(--color-brand-muted)' }}>
                  Cancel
                </button>
                <button type="submit" disabled={paying} className="flex-1 flex items-center justify-center gap-1.5 py-2 text-white text-xs font-bold rounded-xl cursor-pointer disabled:opacity-60" style={{ background: '#10B981' }}>
                  <Check size={13} /> {paying ? 'Paying...' : 'Record Payment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── PAYMENTS HISTORY MODAL ────────────────────────────────── */}
      {showPayments && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-indigo-950/30 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Supplier Payments History">
          <div className="bg-white rounded-2xl w-full max-w-2xl flex flex-col max-h-[85vh] shadow-2xl" style={{ border: '1px solid var(--color-brand-border)' }}>
            <div className="flex items-center justify-between px-6 py-4" style={{ borderBottom: '1px solid var(--color-brand-border)' }}>
              <div>
                <h2 className="font-bold text-base" style={{ color: 'var(--color-brand-dark)' }}>Supplier Payment History</h2>
                <p className="text-xs mt-0.5 text-slate-500">List of all outgoing supplier payments and PO transactions</p>
              </div>
              <button onClick={() => setShowPayments(false)} className="p-2 rounded-xl hover:bg-slate-50 cursor-pointer" style={{ color: '#64748B' }} aria-label="Close modal">
                <X size={18} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              {loadingPayments ? (
                <div className="text-center py-8">
                  <p className="text-sm animate-pulse" style={{ color: '#94A3B8' }}>Loading payment history...</p>
                </div>
              ) : paymentsList.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-sm text-slate-400">No payment records found.</p>
                </div>
              ) : (
                <div className="border rounded-xl overflow-hidden" style={{ borderColor: 'var(--color-brand-border)' }}>
                  <table className="w-full text-xs">
                    <thead style={{ background: '#F8F7FF' }}>
                      <tr style={{ borderBottom: '1px solid var(--color-brand-border)' }}>
                        {['Date', 'Supplier', 'Type', 'Method', 'Ref ID', 'Amount'].map(h => (
                          <th key={h} className="p-3 text-left font-semibold uppercase tracking-wider" style={{ color: 'var(--color-brand-muted)' }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {paymentsList.map((p, idx) => (
                        <tr key={p._id} style={{ borderBottom: idx < paymentsList.length - 1 ? '1px solid #F1F0FF' : 'none' }}>
                          <td className="p-3 text-slate-500 font-medium flex items-center gap-1.5">
                            <Clock size={11} className="text-slate-400" />
                            {new Date(p.paymentDate || p.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
                          </td>
                          <td className="p-3 font-semibold text-slate-800">{p.vendorName || 'Supplier'}</td>
                          <td className="p-3">
                            <span className="text-[9px] font-bold px-2 py-0.5 rounded-full capitalize" style={{
                              background: p.relatedTo === 'purchase' ? 'var(--color-brand-primary-light)' : '#FEF3C7',
                              color: p.relatedTo === 'purchase' ? 'var(--color-brand-primary)' : '#D97706'
                            }}>
                              {p.relatedTo === 'purchase' ? 'PO Advance' : 'Settlement'}
                            </span>
                          </td>
                          <td className="p-3 text-slate-600 capitalize">{p.method?.replace('_', ' ')}</td>
                          <td className="p-3 font-mono text-slate-500">{p.reference || '—'}</td>
                          <td className="p-3 font-bold text-slate-800">₹{p.amount.toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── VENDOR DETAILS MODAL ──────────────────────────────────── */}
      {selectedVendorDetails && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-indigo-950/30 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Supplier Profile Details">
          <div className="bg-white rounded-2xl w-full max-w-2xl flex flex-col max-h-[85vh] shadow-2xl" style={{ border: '1px solid var(--color-brand-border)' }}>
            <div className="flex items-center justify-between px-6 py-4" style={{ borderBottom: '1px solid var(--color-brand-border)' }}>
              <div>
                <h2 className="font-bold text-base flex items-center gap-2" style={{ color: 'var(--color-brand-dark)' }}>
                  Supplier Profile Details
                </h2>
                <p className="text-xs mt-0.5 text-slate-500">Business details and transaction history</p>
              </div>
              <button onClick={() => setSelectedVendorDetails(null)} className="p-2 rounded-xl hover:bg-slate-50 cursor-pointer" style={{ color: '#64748B' }}>
                <X size={18} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              {/* Profile Card */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-5 rounded-2xl" style={{ background: '#F8F7FF', border: '1px solid var(--color-brand-border)' }}>
                <div className="space-y-2.5">
                  <div>
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Company / Business Name</span>
                    <span className="font-bold text-sm text-slate-800">{selectedVendorDetails.vendor.company || selectedVendorDetails.vendor.name}</span>
                  </div>
                  <div>
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Contact Person</span>
                    <span className="text-xs font-semibold text-slate-700">{selectedVendorDetails.vendor.name}</span>
                  </div>
                  <div>
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">GST Number</span>
                    <span className="text-xs font-semibold text-slate-700 font-mono">{selectedVendorDetails.vendor.gstNumber || 'Not configured'}</span>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <div>
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Phone Number</span>
                    <span className="text-xs font-semibold text-slate-700">{selectedVendorDetails.vendor.phone}</span>
                  </div>
                  {selectedVendorDetails.vendor.email && (
                    <div>
                      <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Email Address</span>
                      <span className="text-xs font-semibold text-slate-700">{selectedVendorDetails.vendor.email}</span>
                    </div>
                  )}
                  {selectedVendorDetails.vendor.address && (
                    <div>
                      <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Address</span>
                      <span className="text-xs text-slate-600">{selectedVendorDetails.vendor.address}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Balances Summary */}
              <div className="grid grid-cols-3 gap-3 p-4 rounded-xl text-center border" style={{ borderColor: 'var(--color-brand-border)' }}>
                <div>
                  <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-1">Total Procurement</p>
                  <p className="text-base font-black text-slate-800">₹{((selectedVendorDetails.vendor.totalPaid || 0) + (selectedVendorDetails.vendor.totalDue || 0)).toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-1">Total Settled</p>
                  <p className="text-base font-black text-emerald-600">₹{(selectedVendorDetails.vendor.totalPaid || 0).toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-1">Unpaid Dues</p>
                  <p className="text-base font-black text-rose-600">₹{(selectedVendorDetails.vendor.totalDue || 0).toLocaleString()}</p>
                </div>
              </div>

              {/* Tabs for History */}
              <div className="flex border-b" style={{ borderColor: 'var(--color-brand-border)' }}>
                <button
                  type="button"
                  onClick={() => setDetailsTab('orders')}
                  className="px-4 py-2 text-xs font-bold border-b-2 cursor-pointer transition-all focus:outline-none"
                  style={{
                    borderColor: detailsTab === 'orders' ? P : 'transparent',
                    color: detailsTab === 'orders' ? P : '#94A3B8'
                  }}
                >
                  Purchase Orders ({selectedVendorDetails.purchases?.length || 0})
                </button>
                <button
                  type="button"
                  onClick={() => setDetailsTab('payments')}
                  className="px-4 py-2 text-xs font-bold border-b-2 cursor-pointer transition-all focus:outline-none"
                  style={{
                    borderColor: detailsTab === 'payments' ? P : 'transparent',
                    color: detailsTab === 'payments' ? P : '#94A3B8'
                  }}
                >
                  Payment History ({selectedVendorDetails.payments?.length || 0})
                </button>
              </div>

              {detailsTab === 'orders' ? (
                <div>
                  <h3 className="font-bold text-[10px] uppercase tracking-wider text-slate-400 mb-3">Recent Purchase Orders</h3>
                  {selectedVendorDetails.purchases?.length === 0 ? (
                    <p className="text-xs text-slate-400 italic">No purchase transactions recorded for this vendor.</p>
                  ) : (
                    <div className="border rounded-xl overflow-hidden" style={{ borderColor: 'var(--color-brand-border)' }}>
                      <table className="w-full text-xs">
                        <thead style={{ background: '#F8F7FF' }}>
                          <tr style={{ borderBottom: '1px solid var(--color-brand-border)' }}>
                            {['Date', 'PO Number', 'Amount', 'Payment Status', 'Fulfillment'].map(h => (
                              <th key={h} className="p-3 text-left font-semibold uppercase tracking-wider" style={{ color: 'var(--color-brand-muted)' }}>{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {selectedVendorDetails.purchases?.map((po, idx) => (
                            <tr key={po._id} style={{ borderBottom: idx < selectedVendorDetails.purchases.length - 1 ? '1px solid #F1F0FF' : 'none' }}>
                              <td className="p-3 text-slate-500 font-medium flex items-center gap-1.5">
                                <Calendar size={11} className="text-slate-400" />
                                {new Date(po.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
                              </td>
                              <td className="p-3 font-semibold text-slate-800">{po.poNumber}</td>
                              <td className="p-3 font-bold text-slate-800">₹{po.totalAmount.toLocaleString()}</td>
                              <td className="p-3">
                                <span className="text-[9px] font-bold px-2 py-0.5 rounded-full capitalize" style={getPaymentStatusStyle(po.paymentStatus)}>
                                  {po.paymentStatus}
                                </span>
                              </td>
                              <td className="p-3">
                                <span className="text-[9px] font-bold px-2 py-0.5 rounded-full capitalize" style={getFulfillmentStatusStyle(po.status)}>
                                  {po.status || 'pending'}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              ) : (
                <div>
                  <h3 className="font-bold text-[10px] uppercase tracking-wider text-slate-400 mb-3">Outgoing Payments History</h3>
                  {selectedVendorDetails.payments?.length === 0 ? (
                    <p className="text-xs text-slate-400 italic">No outgoing payments recorded for this vendor.</p>
                  ) : (
                    <div className="border rounded-xl overflow-hidden" style={{ borderColor: 'var(--color-brand-border)' }}>
                      <table className="w-full text-xs">
                        <thead style={{ background: '#F8F7FF' }}>
                          <tr style={{ borderBottom: '1px solid var(--color-brand-border)' }}>
                            {['Date', 'Type', 'Method', 'Ref ID', 'Amount'].map(h => (
                              <th key={h} className="p-3 text-left font-semibold uppercase tracking-wider" style={{ color: 'var(--color-brand-muted)' }}>{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {selectedVendorDetails.payments?.map((p, idx) => (
                            <tr key={p._id} style={{ borderBottom: idx < selectedVendorDetails.payments.length - 1 ? '1px solid #F1F0FF' : 'none' }}>
                              <td className="p-3 text-slate-500 font-medium flex items-center gap-1.5">
                                <Clock size={11} className="text-slate-400" />
                                {new Date(p.paymentDate || p.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
                              </td>
                              <td className="p-3">
                                <span className="text-[9px] font-bold px-2 py-0.5 rounded-full capitalize" style={{
                                  background: p.relatedTo === 'purchase' ? 'var(--color-brand-primary-light)' : '#FEF3C7',
                                  color: p.relatedTo === 'purchase' ? 'var(--color-brand-primary)' : '#D97706'
                                }}>
                                  {p.relatedTo === 'purchase' ? 'PO Advance' : 'Settlement'}
                                </span>
                              </td>
                              <td className="p-3 text-slate-600 capitalize">{p.method?.replace('_', ' ')}</td>
                              <td className="p-3 font-mono text-slate-500">{p.reference || '—'}</td>
                              <td className="p-3 font-bold text-slate-800">₹{p.amount.toLocaleString()}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
