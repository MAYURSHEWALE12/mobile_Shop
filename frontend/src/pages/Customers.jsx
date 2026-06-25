import { useState, useEffect, useMemo } from 'react';
import api from '../api';
import StatusBadge from '../components/StatusBadge';
import EmptyState from '../components/EmptyState';
import { Plus, Search, FileText, Download, X, Check, ArrowLeft, Printer, Users, Star, TrendingUp } from 'lucide-react';
import { initials, getTier, avatarColors, fmt } from '../utils/helpers';

const P = '#4338CA';

export default function Customers() {
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ name: '', phone: '', email: '', address: '' });
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [invoices, setInvoices] = useState([]);
  const [loadingInvoices, setLoadingInvoices] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [storeInfo, setStoreInfo] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const c1 = new AbortController();
    const c2 = new AbortController();
    api.get('/customers', { signal: c1.signal }).then(({ data }) => setCustomers(data.items || [])).catch(() => {});
    api.get('/stores/profile', { signal: c2.signal }).then(({ data }) => setStoreInfo(data)).catch(() => {});
    return () => { c1.abort(); c2.abort(); };
  }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/customers/add', form);
      setCustomers([data, ...customers]);
      setShowAdd(false);
      setForm({ name: '', phone: '', email: '', address: '' });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add customer');
    }
  };

  const handleOpenInvoices = async (customer) => {
    setSelectedCustomer(customer);
    setLoadingInvoices(true);
    setInvoices([]);
    try {
      const { data } = await api.get(`/customers/${customer._id}/history`);
      setInvoices(data.purchases || []);
    } finally { setLoadingInvoices(false); }
  };

  const handleDownloadInvoice = async (invoiceId) => {
    try {
      const { data } = await api.get(`/billing/pdf/${invoiceId}`, { responseType: 'blob' });
      const blob = new Blob([data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url; link.setAttribute('download', `Invoice-${invoiceId}.pdf`);
      document.body.appendChild(link); link.click(); link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError('Failed to download invoice PDF');
    }
  };

  const filtered = useMemo(() => customers.filter(c =>
    !search || c.name?.toLowerCase().includes(search.toLowerCase()) || c.phone?.includes(search) ||
    c.invoiceNumbers?.some(invNum => invNum.toLowerCase().includes(search.toLowerCase()))
  ), [customers, search]);

  const totalSpent = customers.reduce((s, c) => s + (c.totalAmount || 0), 0);
  const activeThisMonth = customers.filter(c => c.lastPurchaseDate && new Date(c.lastPurchaseDate) > new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)).length;

  const numberToWords = (num) => {
    const a = ['','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Eleven','Twelve','Thirteen','Fourteen','Fifteen','Sixteen','Seventeen','Eighteen','Nineteen'];
    const b = ['','','Twenty','Thirty','Forty','Fifty','Sixty','Seventy','Eighty','Ninety'];
    const translate = (n) => {
      let word = '';
      if (n >= 100) { word += a[Math.floor(n/100)] + ' Hundred '; n %= 100; }
      if (n >= 20) { word += b[Math.floor(n/10)] + ' '; n %= 10; }
      if (n > 0) { word += a[n] + ' '; }
      return word.trim();
    };
    const val = Math.round(num);
    if (val === 0) return 'Zero Rupees Only';
    let result = '', temp = val;
    if (temp >= 100000) { result += translate(Math.floor(temp/100000)) + ' Lakh '; temp %= 100000; }
    if (temp >= 1000) { result += translate(Math.floor(temp/1000)) + ' Thousand '; temp %= 1000; }
    if (temp > 0) { result += translate(temp); }
    return result.trim() + ' Rupees Only';
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--color-brand-dark)' }}>Customer Directory</h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--color-brand-muted)' }}>Manage customer relationships and purchase history</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => alert('CSV export coming soon')} className="flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl cursor-pointer" style={{ border: '1px solid var(--color-brand-border)', color: P, background: '#fff' }}>
            <Download size={15} /> Export CSV
          </button>
          <button onClick={() => setShowAdd(!showAdd)} className="flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl text-white cursor-pointer" style={{ background: P }}>
            <Plus size={15} /> Add Customer
          </button>
        </div>
      </div>

      {error && <div className="text-sm p-3 rounded-xl font-medium" style={{ background: '#FEF2F2', color: '#DC2626', border: '1px solid #FEE2E2' }}>{error}</div>}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="brand-card p-5">
          <div className="flex items-start justify-between mb-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: '#EEF2FF' }}><Users size={18} style={{ color: P }} /></div>
          </div>
          <p className="text-xs font-medium uppercase tracking-wider" style={{ color: '#94A3B8' }}>Total Customers</p>
          <p className="text-2xl font-bold mt-1" style={{ color: 'var(--color-brand-dark)' }}>{customers.length}</p>
          <p className="text-xs font-semibold mt-1" style={{ color: '#10B981' }}>All time registered</p>
        </div>
        <div className="brand-card p-5">
          <div className="flex items-start justify-between mb-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: '#ECFDF5' }}><TrendingUp size={18} style={{ color: '#10B981' }} /></div>
          </div>
          <p className="text-xs font-medium uppercase tracking-wider" style={{ color: '#94A3B8' }}>Active This Month</p>
          <p className="text-2xl font-bold mt-1" style={{ color: 'var(--color-brand-dark)' }}>{activeThisMonth}</p>
          <p className="text-xs font-semibold mt-1" style={{ color: '#10B981' }}>Within last 30 days</p>
        </div>
        <div className="brand-card p-5">
          <div className="flex items-start justify-between mb-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: '#FEF3C7' }}><Star size={18} style={{ color: '#D97706' }} /></div>
          </div>
          <p className="text-xs font-medium uppercase tracking-wider" style={{ color: '#94A3B8' }}>Average LTV</p>
          <p className="text-2xl font-bold mt-1" style={{ color: 'var(--color-brand-dark)' }}>
            ₹{customers.length > 0 ? Math.round(totalSpent / customers.length).toLocaleString() : '0'}
          </p>
          <p className="text-xs font-semibold mt-1" style={{ color: '#D97706' }}>Lifetime value avg.</p>
        </div>
        <div className="brand-card p-5">
          <div className="flex items-start justify-between mb-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: '#EDE9FE' }}><Star size={18} style={{ color: '#7C3AED' }} /></div>
          </div>
          <p className="text-xs font-medium uppercase tracking-wider" style={{ color: '#94A3B8' }}>Top Tier Growth</p>
          <p className="text-2xl font-bold mt-1" style={{ color: 'var(--color-brand-dark)' }}>+24%</p>
          <p className="text-xs font-semibold mt-1" style={{ color: '#7C3AED' }}>Gold tier customers</p>
        </div>
      </div>

      {showAdd && (
        <form onSubmit={handleAdd} className="brand-card p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          {['Name', 'Phone', 'Email', 'Address'].map((f, i) => (
            <div key={f}>
              <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1.5" style={{ color: '#94A3B8' }}>{f}</label>
              <input placeholder={f} required={i < 2} value={form[f.toLowerCase()]} onChange={e => setForm({ ...form, [f.toLowerCase()]: e.target.value })}
                className="w-full px-3 py-2.5 text-sm rounded-xl focus:outline-none" style={{ border: '1px solid #E2E8F0' }} />
            </div>
          ))}
          <div className="flex gap-2 md:col-span-2">
            <button type="submit" className="px-5 py-2.5 text-white text-sm font-semibold rounded-xl cursor-pointer" style={{ background: P }}>Save</button>
            <button type="button" onClick={() => setShowAdd(false)} className="px-5 py-2.5 text-sm font-semibold rounded-xl cursor-pointer" style={{ border: '1px solid #E2E8F0', color: '#64748B' }}>Cancel</button>
          </div>
        </form>
      )}

      <div className="brand-card p-4 flex gap-4">
        <div className="flex-1 relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: '#94A3B8' }} />
          <input placeholder="Search by name or phone number..." value={search} onChange={e => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-sm rounded-xl focus:outline-none" style={{ border: '1px solid #E2E8F0' }} aria-label="Search customers" />
        </div>
      </div>

      <div className="brand-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[800px]">
            <thead style={{ background: '#F8F7FF' }}>
              <tr>
                {['Customer','Contact','Purchases','Total Spent','Last Active',''].map(h => (
                  <th key={h} className="text-left px-6 py-3.5 text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--color-brand-muted)' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((c, i) => {
                const tier = getTier(c.totalAmount || 0);
                return (
                  <tr key={c._id} style={{ borderTop: '1px solid #F1F0FF' }}>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0" style={{ background: avatarColors[i % avatarColors.length] }}>
                          {initials(c.name)}
                        </div>
                        <div>
                          <p className="font-semibold text-sm" style={{ color: 'var(--color-brand-dark)' }}>{c.name}</p>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full" style={{ background: tier.bg, color: tier.color }}>{tier.label}</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-xs font-medium" style={{ color: 'var(--color-brand-dark)' }}>{c.phone}</p>
                      <p className="text-xs mt-0.5" style={{ color: '#94A3B8' }}>{c.email || '\u2014'}</p>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-sm font-bold" style={{ color: 'var(--color-brand-dark)' }}>{c.totalPurchases || 0}</span>
                      <span className="text-xs ml-1" style={{ color: '#94A3B8' }}>orders</span>
                    </td>
                    <td className="px-6 py-4 font-semibold text-sm" style={{ color: 'var(--color-brand-dark)' }}>₹{(c.totalAmount || 0).toLocaleString()}</td>
                    <td className="px-6 py-4 text-xs" style={{ color: 'var(--color-brand-muted)' }}>{c.lastPurchaseDate ? new Date(c.lastPurchaseDate).toLocaleDateString() : 'Never'}</td>
                    <td className="px-6 py-4">
                      <button onClick={() => handleOpenInvoices(c)} className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl cursor-pointer" style={{ border: '1px solid var(--color-brand-border)', color: P, background: '#F8F7FF' }}>
                        <FileText size={12} /> INVOICES
                      </button>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr><td colSpan="6" className="py-10 text-center text-xs" style={{ color: '#94A3B8' }}>No customers found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="px-6 py-3 text-xs" style={{ color: '#94A3B8', borderTop: '1px solid #F1F0FF' }}>
          Showing {filtered.length} of {customers.length} customers
        </div>
      </div>

      {selectedCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(30,27,75,0.4)' }} role="dialog" aria-modal="true" aria-label="Invoice history">
          <div className="bg-white rounded-2xl w-full max-w-2xl flex flex-col max-h-[85vh] shadow-2xl" style={{ border: '1px solid var(--color-brand-border)' }}>
            <div className="flex items-center justify-between px-6 py-4" style={{ borderBottom: '1px solid var(--color-brand-border)' }}>
              <div>
                <h2 className="font-bold text-base" style={{ color: 'var(--color-brand-dark)' }}>Invoice History</h2>
                <p className="text-xs mt-0.5" style={{ color: 'var(--color-brand-muted)' }}>Customer: {selectedCustomer.name}</p>
              </div>
              <button onClick={() => setSelectedCustomer(null)} className="p-2 rounded-xl hover:bg-slate-50 cursor-pointer" style={{ color: '#64748B' }} aria-label="Close modal">
                <X size={18} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6">
              {loadingInvoices ? (
                <p className="text-center text-sm py-8" style={{ color: '#94A3B8' }}>Loading...</p>
              ) : invoices.length === 0 ? (
                <p className="text-center text-sm py-8" style={{ color: '#94A3B8' }}>No purchases recorded.</p>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr style={{ borderBottom: '1px solid #F1F0FF' }}>
                      {['Invoice #','Date','Total','Status',''].map(h => (
                        <th key={h} className="text-left pb-3 text-xs font-semibold uppercase tracking-wider" style={{ color: '#94A3B8' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {invoices.map(inv => (
                      <tr key={inv._id} style={{ borderBottom: '1px solid #F8F7FF' }}>
                        <td className="py-3.5 font-semibold" style={{ color: P }}>{inv.invoiceNumber}</td>
                        <td className="py-3.5 text-xs" style={{ color: 'var(--color-brand-muted)' }}>{new Date(inv.createdAt).toLocaleDateString()}</td>
                        <td className="py-3.5 font-bold" style={{ color: 'var(--color-brand-dark)' }}>₹{inv.totalAmount.toFixed(2)}</td>
                        <td className="py-3.5"><StatusBadge status={inv.paymentStatus} /></td>
                        <td className="py-3.5">
                          <button onClick={() => setSelectedInvoice(inv)} className="px-3 py-1.5 text-xs font-bold rounded-xl cursor-pointer" style={{ background: '#EEF2FF', color: P }}>Preview</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}

      {selectedInvoice && (() => {
        const subtotal = selectedInvoice.subtotal || 0;
        const discount = selectedInvoice.discount || 0;
        const taxableAmount = subtotal - discount;
        const cgst = Math.round(taxableAmount * 0.09);
        const sgst = Math.round(taxableAmount * 0.09);
        const grandTotal = taxableAmount + cgst + sgst;

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(30,27,75,0.4)' }} role="dialog" aria-modal="true" aria-label="Invoice preview">
            <div className="bg-white rounded-2xl w-full max-w-4xl flex flex-col max-h-[95vh] shadow-2xl" style={{ border: '1px solid var(--color-brand-border)' }}>
              <div className="flex items-center justify-between px-6 py-4 bg-white" style={{ borderBottom: '1px solid var(--color-brand-border)' }}>
                <button onClick={() => setSelectedInvoice(null)} className="flex items-center gap-2 text-sm font-semibold cursor-pointer" style={{ color: 'var(--color-brand-muted)' }}>
                  <ArrowLeft size={16} /> Back
                </button>
                <div className="flex gap-2">
                  <button onClick={() => window.print()} className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl cursor-pointer" style={{ border: '1px solid #E2E8F0', color: '#64748B' }}><Printer size={13} /> Print</button>
                  <button onClick={() => handleDownloadInvoice(selectedInvoice._id)} className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl cursor-pointer" style={{ border: '1px solid #E2E8F0', color: '#64748B' }}><Download size={13} /> PDF</button>
                </div>
              </div>
              <div className="flex-1 overflow-y-auto p-6 space-y-4" style={{ background: '#F8F7FF' }}>
                <div className="bg-white rounded-2xl p-6 space-y-5 shadow-sm" style={{ border: '1px solid var(--color-brand-border)' }}>
                  <div className="flex justify-between items-start">
                    <div className="flex items-center gap-3">
                      {storeInfo?.logo ? (
                        <img src={storeInfo.logo} className="w-12 h-12 object-cover rounded-xl" alt="Store Logo" style={{ border: '1px solid #E2E8F0' }} />
                      ) : (
                        <div className="w-12 h-12 rounded-xl flex items-center justify-center font-extrabold text-sm text-white" style={{ background: P }}>
                          {initials(storeInfo?.businessName || 'GS')}
                        </div>
                      )}
                      <div>
                        <h2 className="text-lg font-extrabold" style={{ color: 'var(--color-brand-dark)' }}>{storeInfo?.businessName || 'GlassStore'}</h2>
                        <p className="text-xs mt-0.5" style={{ color: 'var(--color-brand-muted)' }}>{storeInfo?.address || 'Pune, Maharashtra'}</p>
                        <p className="text-[10px] font-bold mt-1" style={{ color: '#94A3B8' }}>GSTIN: {storeInfo?.gstNumber || '27ABCDE1234F1Z5'}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="text-xs font-bold px-3 py-1 rounded-full" style={{ background: '#EEF2FF', color: P }}>TAX INVOICE</span>
                      <p className="text-xl font-bold mt-2" style={{ color: P }}>{selectedInvoice.invoiceNumber}</p>
                      <p className="text-xs mt-0.5" style={{ color: 'var(--color-brand-muted)' }}>{new Date(selectedInvoice.createdAt).toLocaleDateString()}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 p-4 rounded-xl" style={{ background: '#F8F7FF', border: '1px solid var(--color-brand-border)' }}>
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider mb-1" style={{ color: '#94A3B8' }}>Bill To</p>
                      <p className="font-semibold text-sm" style={{ color: 'var(--color-brand-dark)' }}>{selectedInvoice.customerName || 'Walk-in'}</p>
                      <p className="text-xs" style={{ color: 'var(--color-brand-muted)' }}>{selectedInvoice.customerPhone}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider mb-1" style={{ color: '#94A3B8' }}>Payment</p>
                      <p className="font-semibold text-sm capitalize" style={{ color: 'var(--color-brand-dark)' }}>{selectedInvoice.paymentMethod}</p>
                    </div>
                  </div>

                  <table className="w-full text-xs" style={{ borderCollapse: 'collapse' }}>
                    <thead style={{ background: '#F8F7FF', borderBottom: '1px solid var(--color-brand-border)' }}>
                      <tr>
                        {['#','Item','IMEI','Qty','Price','Tax','Amount'].map(h => (
                          <th key={h} className="p-3 text-left font-semibold uppercase tracking-wider" style={{ color: 'var(--color-brand-muted)' }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {selectedInvoice.items?.map((item, idx) => (
                        <tr key={idx} style={{ borderBottom: '1px solid #F1F0FF' }}>
                          <td className="p-3" style={{ color: '#94A3B8' }}>{idx + 1}</td>
                          <td className="p-3 font-semibold" style={{ color: 'var(--color-brand-dark)' }}>{item.brand} {item.model}</td>
                          <td className="p-3 font-mono" style={{ color: 'var(--color-brand-muted)' }}>{item.imei || '-'}</td>
                          <td className="p-3">1</td>
                          <td className="p-3">₹{item.sellingPrice.toFixed(2)}</td>
                          <td className="p-3">18%</td>
                          <td className="p-3 font-bold" style={{ color: 'var(--color-brand-dark)' }}>₹{item.sellingPrice.toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  <div className="flex justify-end">
                    <div className="w-64 space-y-2 text-xs">
                      <div className="flex justify-between"><span style={{ color: 'var(--color-brand-muted)' }}>Subtotal</span><span style={{ color: 'var(--color-brand-dark)' }}>₹{subtotal.toFixed(2)}</span></div>
                      <div className="flex justify-between"><span style={{ color: 'var(--color-brand-muted)' }}>Discount</span><span style={{ color: '#EF4444' }}>-₹{discount.toFixed(2)}</span></div>
                      <div className="flex justify-between"><span style={{ color: 'var(--color-brand-muted)' }}>CGST (9%)</span><span style={{ color: 'var(--color-brand-dark)' }}>₹{cgst.toFixed(2)}</span></div>
                      <div className="flex justify-between"><span style={{ color: 'var(--color-brand-muted)' }}>SGST (9%)</span><span style={{ color: 'var(--color-brand-dark)' }}>₹{sgst.toFixed(2)}</span></div>
                      <div className="flex justify-between text-sm font-bold pt-2" style={{ borderTop: '1px solid var(--color-brand-border)', color: P }}>
                        <span>Grand Total</span><span>₹{grandTotal.toFixed(2)}</span>
                      </div>
                      <p className="text-[9px] font-semibold mt-2" style={{ color: '#94A3B8' }}>Amount In Words: {numberToWords(grandTotal)}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
