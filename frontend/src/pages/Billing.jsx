import { useState, useEffect, useMemo } from 'react';
import api from '../api';
import CustomSelect from '../components/CustomSelect';
import { Trash, CheckCircle, Printer, FileText, Send, QrCode, Plus, Search, CreditCard } from 'lucide-react';

const P = '#4338CA';

export default function Billing() {
  const [invoices, setInvoices] = useState([]);
  const [customer, setCustomer] = useState({ name: '', phone: '', email: '' });
  const [scanQuery, setScanQuery] = useState('');
  const [modelSearch, setModelSearch] = useState('');
  const [selectedItems, setSelectedItems] = useState([]);
  const [paymentMethod, setPaymentMethod] = useState('upi');
  const [gstPercentage, setGstPercentage] = useState(18);
  const [isCustomGst, setIsCustomGst] = useState(false);
  const [customGstVal, setCustomGstVal] = useState('');
  const [discount, setDiscount] = useState('');
  const [successInvoice, setSuccessInvoice] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const c = new AbortController();
    api.get('/billing', { signal: c.signal }).then(({ data }) => setInvoices(data.items || [])).catch(() => {});
    return () => c.abort();
  }, []);

  const handleScanItem = async (e) => {
    e.preventDefault();
    const q = scanQuery || modelSearch;
    if (!q) return;
    setError('');
    try {
      const { data } = await api.get('/inventory/scan', { params: { query: q } });
      if (selectedItems.some(item => item.inventoryId === data._id)) {
        setError('Item already added.'); return;
      }
      setSelectedItems([...selectedItems, {
        inventoryId: data._id,
        name: `${data.brandId?.name || ''} ${data.productId?.model || 'Product'}`,
        imei: data.imei, sellingPrice: data.sellingPrice, qty: 1,
        brand: data.brandId?.name, model: data.productId?.model,
      }]);
      setScanQuery(''); setModelSearch('');
    } catch (err) { setError(err.response?.data?.message || 'Item not found'); }
  };

  const removeItem = (idx) => setSelectedItems(selectedItems.filter((_, i) => i !== idx));

  const subtotal = useMemo(() => selectedItems.reduce((s, i) => s + i.sellingPrice, 0), [selectedItems]);
  const gst = useMemo(() => Math.round(subtotal * (gstPercentage / 100)), [subtotal, gstPercentage]);
  const discAmt = Number(discount) || 0;
  const total = subtotal + gst - discAmt;

  const handleCreateInvoice = async () => {
    if (selectedItems.length === 0) { setError('Add at least one item.'); return; }
    setError('');
    try {
      const { data } = await api.post('/billing/create', {
        customerName: customer.name, customerPhone: customer.phone, customerEmail: customer.email,
        items: selectedItems.map(i => ({ inventoryId: i.inventoryId, sellingPrice: i.sellingPrice })),
        paymentMethod, discount: discAmt, gstPercentage: Number(gstPercentage),
      });
      setInvoices([data, ...invoices]);
      setSuccessInvoice(data);
      setCustomer({ name: '', phone: '', email: '' });
      setSelectedItems([]); setDiscount('');
    } catch (err) { setError(err.response?.data?.message || 'Failed to create invoice'); }
  };

  const handleDownloadPDF = async (id, template) => {
    const url = template ? `/billing/pdf/${id}?template=${template}` : `/billing/pdf/${id}`;
    try {
      const { data } = await api.get(url, { responseType: 'blob' });
      const blobUrl = URL.createObjectURL(data);
      window.open(blobUrl);
    } catch (err) {
      setError('Failed to download PDF');
    }
  };

  if (successInvoice) {
    return (
      <div className="max-w-md mx-auto brand-card p-8 text-center space-y-6 mt-8">
        <div className="w-16 h-16 rounded-full flex items-center justify-center mx-auto" style={{ background: '#ECFDF5' }}>
          <CheckCircle size={32} style={{ color: '#10B981' }} />
        </div>
        <div>
          <h2 className="text-lg font-bold" style={{ color: 'var(--color-brand-dark)' }}>Invoice Created!</h2>
          <p className="text-xs mt-1 font-medium" style={{ color: 'var(--color-brand-muted)' }}>{successInvoice.invoiceNumber}</p>
        </div>
        <div className="p-4 rounded-xl space-y-2 text-left text-xs font-semibold" style={{ background: '#F8F7FF' }}>
          <div className="flex justify-between"><span style={{ color: 'var(--color-brand-muted)' }}>Customer</span><span style={{ color: 'var(--color-brand-dark)' }}>{successInvoice.customerName || 'Walk-in'}</span></div>
          <div className="flex justify-between"><span style={{ color: 'var(--color-brand-muted)' }}>Total</span><span style={{ color: P }}>Rs.{(successInvoice.totalAmount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span></div>
          <div className="flex justify-between"><span style={{ color: 'var(--color-brand-muted)' }}>Method</span><span style={{ color: 'var(--color-brand-dark)' }} className="capitalize">{successInvoice.paymentMethod}</span></div>
        </div>
        <div className="flex gap-2">
          <button onClick={() => handleDownloadPDF(successInvoice._id)} className="flex-1 flex items-center justify-center gap-2 py-2.5 text-white text-xs font-bold rounded-xl cursor-pointer" style={{ background: P }}>
            <Printer size={14} /> Print A4 Invoice
          </button>
          <button onClick={() => handleDownloadPDF(successInvoice._id, 'thermal')} className="flex-1 flex items-center justify-center gap-2 py-2.5 text-xs font-bold rounded-xl cursor-pointer" style={{ border: '1px solid var(--color-brand-border)', color: P }}>
            <FileText size={14} /> Thermal
          </button>
        </div>
        <button onClick={() => setSuccessInvoice(null)} className="w-full py-2.5 text-xs font-bold rounded-xl cursor-pointer" style={{ border: '1px solid var(--color-brand-border)', color: 'var(--color-brand-muted)' }}>
          + New Sale
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--color-brand-dark)' }}>Billing Terminal</h1>
        </div>
        <span className="text-xs font-semibold px-3 py-1.5 rounded-full" style={{ background: '#ECFDF5', color: '#059669' }}>Terminal #01 Active</span>
      </div>

      {error && <div className="text-sm p-3 rounded-xl font-medium" style={{ background: '#FEF2F2', color: '#DC2626', border: '1px solid #FEE2E2' }}>{error}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-5">
          <div className="brand-card p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-sm flex items-center gap-2" style={{ color: 'var(--color-brand-dark)' }}>
                <QrCode size={15} style={{ color: P }} /> Item Inventory Selector
              </h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
              <div>
                <label className="text-[10px] font-semibold uppercase tracking-wider block mb-1" style={{ color: '#94A3B8' }}>Search Model / Name</label>
                <input placeholder="iPhone 15 Pro, Galaxy S24..." value={modelSearch} onChange={e => setModelSearch(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm rounded-xl focus:outline-none" style={{ border: '1px solid #E2E8F0' }} aria-label="Search model" />
              </div>
              <div>
                <label className="text-[10px] font-semibold uppercase tracking-wider block mb-1" style={{ color: '#94A3B8' }}>IMEI / Serial Number</label>
                <form onSubmit={handleScanItem} className="flex gap-2">
                  <input placeholder="Scan or type IMEI" value={scanQuery} onChange={e => setScanQuery(e.target.value)}
                    className="flex-1 px-3 py-2.5 text-sm rounded-xl focus:outline-none" style={{ border: '1px solid #E2E8F0' }} aria-label="Scan IMEI" />
                  <button type="submit" className="px-3 py-2.5 rounded-xl text-white text-xs font-bold cursor-pointer" style={{ background: P }} aria-label="Search"><Search size={14} /></button>
                </form>
              </div>
            </div>

            <table className="w-full text-sm">
              <thead style={{ borderBottom: '1px solid #F1F0FF' }}>
                <tr>
                  {['Product Description','IMEI/SN','QTY','Unit Price',''].map(h => (
                    <th key={h} className="text-left pb-3 text-xs font-semibold uppercase tracking-wider" style={{ color: '#94A3B8' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {selectedItems.map((item, idx) => (
                  <tr key={idx} style={{ borderBottom: '1px solid #F8F7FF' }}>
                    <td className="py-3.5">
                      <p className="font-semibold text-xs" style={{ color: 'var(--color-brand-dark)' }}>{item.brand} {item.model}</p>
                      <p className="text-[10px] mt-0.5" style={{ color: '#94A3B8' }}>In Stock</p>
                    </td>
                    <td className="py-3.5 font-mono text-xs" style={{ color: 'var(--color-brand-muted)' }}>{item.imei || 'N/A'}</td>
                    <td className="py-3.5">
                      <div className="flex items-center gap-1">
                        <button className="w-5 h-5 rounded text-xs font-bold flex items-center justify-center cursor-pointer" style={{ border: '1px solid #E2E8F0', color: '#64748B' }} aria-label="Decrease quantity">-</button>
                        <span className="text-xs font-semibold w-5 text-center" style={{ color: 'var(--color-brand-dark)' }}>1</span>
                        <button className="w-5 h-5 rounded text-xs font-bold flex items-center justify-center cursor-pointer" style={{ border: '1px solid #E2E8F0', color: '#64748B' }} aria-label="Increase quantity">+</button>
                      </div>
                    </td>
                    <td className="py-3.5 text-sm font-semibold" style={{ color: 'var(--color-brand-dark)' }}>₹{(item.sellingPrice || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                    <td className="py-3.5">
                      <button onClick={() => removeItem(idx)} className="cursor-pointer" style={{ color: '#EF4444' }} aria-label="Remove item"><Trash size={13} /></button>
                    </td>
                  </tr>
                ))}
                {selectedItems.length === 0 && (
                  <tr><td colSpan="5" className="py-8 text-center text-xs" style={{ color: '#94A3B8' }}>No items added — scan or enter IMEI above</td></tr>
                )}
              </tbody>
            </table>
            <div className="flex items-center justify-between mt-3 pt-3" style={{ borderTop: '1px solid #F1F0FF' }}>
              <p className="text-xs" style={{ color: '#94A3B8' }}>Total Items: {selectedItems.length}</p>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="brand-card p-5">
            <h3 className="font-semibold text-sm mb-4 flex items-center gap-2" style={{ color: 'var(--color-brand-dark)' }}>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke={P} strokeWidth="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
              Customer Information
            </h3>
            <div className="space-y-3">
              <div>
                <label className="text-[10px] font-semibold uppercase tracking-wider block mb-1" style={{ color: '#94A3B8' }}>Mobile Number</label>
                <input placeholder="+1 (555) 000-0000" value={customer.phone} onChange={e => setCustomer({ ...customer, phone: e.target.value })}
                  className="w-full px-3 py-2.5 text-sm rounded-xl focus:outline-none" style={{ border: '1px solid #E2E8F0' }} />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] font-semibold uppercase tracking-wider block mb-1" style={{ color: '#94A3B8' }}>Full Name</label>
                  <input placeholder="Customer name" value={customer.name} onChange={e => setCustomer({ ...customer, name: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-xl focus:outline-none" style={{ border: '1px solid #E2E8F0' }} />
                </div>
                <div>
                  <label className="text-[10px] font-semibold uppercase tracking-wider block mb-1" style={{ color: '#94A3B8' }}>Email (Optional)</label>
                  <input placeholder="email@example.com" value={customer.email} onChange={e => setCustomer({ ...customer, email: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-xl focus:outline-none" style={{ border: '1px solid #E2E8F0' }} />
                </div>
              </div>
            </div>
          </div>

          <div className="brand-card p-5">
            <h3 className="font-semibold text-sm mb-4 flex items-center gap-2" style={{ color: 'var(--color-brand-dark)' }}>
              <CreditCard size={15} style={{ color: P }} /> Payment Summary
            </h3>
            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between">
                <span style={{ color: 'var(--color-brand-muted)' }}>Item Total</span>
                <span className="font-semibold" style={{ color: 'var(--color-brand-dark)' }}>₹{(subtotal || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
              <div className="flex justify-between items-center">
                <span style={{ color: 'var(--color-brand-muted)' }}>GST Rate (%)</span>
                <CustomSelect
                  value={isCustomGst ? 'custom' : gstPercentage}
                  onChange={(val) => {
                    if (val === 'custom') { setIsCustomGst(true); setGstPercentage(Number(customGstVal) || 0); }
                    else { setIsCustomGst(false); setGstPercentage(Number(val)); }
                  }}
                  options={[
                    { value: 0, label: '0% (Exempt)' },
                    { value: 5, label: '5%' },
                    { value: 12, label: '12%' },
                    { value: 18, label: '18% (Standard)' },
                    { value: 28, label: '28%' },
                    { value: 'custom', label: 'Custom...' }
                  ]}
                />
              </div>
              {isCustomGst && (
                <div className="flex justify-between items-center mt-1">
                  <span style={{ color: '#94A3B8' }} className="text-xs">Enter Rate (%)</span>
                  <input type="number" placeholder="0.00" value={customGstVal}
                    onChange={(e) => { const val = e.target.value; setCustomGstVal(val); setGstPercentage(Number(val) || 0); }}
                    className="w-20 px-2 py-1 text-sm text-right rounded-lg focus:outline-none font-semibold"
                    style={{ border: '1px solid #E2E8F0', color: 'var(--color-brand-dark)' }} aria-label="Custom GST rate" />
                </div>
              )}
              <div className="flex justify-between">
                <span style={{ color: 'var(--color-brand-muted)' }}>Total Tax</span>
                <span className="font-semibold" style={{ color: '#10B981' }}>+₹{(gst || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
              <div className="flex justify-between items-center">
                <span style={{ color: 'var(--color-brand-muted)' }}>Discount (₹)</span>
                <input type="number" placeholder="0.00" value={discount} onChange={e => setDiscount(e.target.value)}
                  className="w-20 px-2 py-1 text-sm text-right rounded-lg focus:outline-none font-semibold" style={{ border: '1px solid #E2E8F0', color: '#EF4444' }} aria-label="Discount amount" />
              </div>
              <div className="flex justify-between items-center">
                <span style={{ color: 'var(--color-brand-muted)' }}>Payment Method</span>
                <CustomSelect
                  value={paymentMethod} onChange={setPaymentMethod}
                  options={[
                    { value: 'cash', label: 'Cash' },
                    { value: 'upi', label: 'UPI / Digital' },
                    { value: 'card', label: 'Card' },
                    { value: 'bank_transfer', label: 'Bank Transfer' }
                  ]}
                />
              </div>
            </div>

            {paymentMethod === 'upi' && (
              <div className="mt-3 p-3 rounded-xl text-center" style={{ background: '#F8F7FF', border: '1px dashed #C7D2FE' }}>
                <p className="text-[10px] font-bold uppercase tracking-wider mb-2" style={{ color: P }}>Scanning for UPI Payment...</p>
                <div className="w-14 h-14 rounded-xl flex items-center justify-center mx-auto" style={{ background: '#EEF2FF' }}>
                  <QrCode size={28} style={{ color: P }} />
                </div>
              </div>
            )}

            <div className="mt-4 pt-4" style={{ borderTop: '1px solid #F1F0FF' }}>
              <p className="text-[10px] font-bold uppercase tracking-wider" style={{ color: '#94A3B8' }}>Grand Total</p>
              <p className="text-3xl font-bold mt-0.5" style={{ color: 'var(--color-brand-dark)' }}>
                ₹{(total || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                {discAmt > 0 && <span className="text-xs font-semibold ml-2 px-2 py-0.5 rounded-full" style={{ background: '#ECFDF5', color: '#059669' }}>SAVED ₹{(discAmt || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>}
              </p>
            </div>

            <button onClick={handleCreateInvoice} className="w-full mt-4 flex items-center justify-center gap-2 py-3 text-white text-sm font-bold rounded-xl cursor-pointer transition-all hover:opacity-90" style={{ background: P }}>
              <FileText size={15} /> Confirm &amp; Generate Invoice
            </button>

            <div className="flex gap-2 mt-2">
              <button className="flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-xl cursor-pointer" style={{ border: '1px solid var(--color-brand-border)', color: 'var(--color-brand-muted)' }}
                onClick={() => alert('WhatsApp receipt coming soon')}>
                <Send size={12} /> WhatsApp
              </button>
              <button className="flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-xl cursor-pointer" style={{ border: '1px solid var(--color-brand-border)', color: 'var(--color-brand-muted)' }}
                onClick={() => alert('Email receipt coming soon')}>
                <FileText size={12} /> Email
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
