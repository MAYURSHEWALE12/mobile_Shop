import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import { Plus, Trash, Send, CheckCircle, ChevronRight, FileText, Calendar, Clock, Eye, X, ArrowLeft } from 'lucide-react';
import CustomSelect from '../components/CustomSelect';

const STEPS = ['Drafting', 'Sent to Vendor', 'Received', 'Closed'];
const P = '#4338CA';

export default function PurchaseOrder() {
  const navigate = useNavigate();
  const [view, setView] = useState('list'); // 'list' | 'create'
  const [purchaseOrders, setPurchaseOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [selectedPO, setSelectedPO] = useState(null);

  const [vendors, setVendors] = useState([]);
  const [items, setItems] = useState([{ model: 'iPhone 15 128GB', variant: 'Midnight Black', qty: 5, unitCost: 62000 }]);
  const [selectedVendorId, setSelectedVendorId] = useState('');
  const [deliveryDate, setDeliveryDate] = useState('');
  const [paymentTerms, setPaymentTerms] = useState('Net 30');
  const [notes, setNotes] = useState('Please ensure all IMEI labels are intact on packaging.');
  const [successPO, setSuccessPO] = useState(null);
  const [error, setError] = useState('');
  const [fetchError, setFetchError] = useState('');
  const [step] = useState(0);

  const fetchOrders = () => {
    setLoadingOrders(true);
    api.get('/vendors/purchase-orders')
      .then(({ data }) => {
        setPurchaseOrders(data || []);
      })
      .catch((err) => {
        if (err.name !== 'CanceledError' && err.name !== 'AbortError') {
          setFetchError('Failed to load purchase orders');
        }
      })
      .finally(() => setLoadingOrders(false));
  };

  useEffect(() => {
    const ac = new AbortController();
    fetchOrders();

    api.get('/vendors', { signal: ac.signal }).then(({ data }) => {
      setVendors(data);
      if (data.length > 0) setSelectedVendorId(data[0]._id);
    }).catch((err) => {
      if (err.name !== 'CanceledError' && err.name !== 'AbortError') {
        setFetchError('Failed to load vendors');
      }
    });
    return () => ac.abort();
  }, []);

  const handleAddRow = () => setItems([...items, { model: '', variant: '', qty: 1, unitCost: 0 }]);
  const handleRemoveRow = (idx) => setItems(items.filter((_, i) => i !== idx));
  const handleItemChange = (idx, field, val) => {
    const updated = [...items]; updated[idx][field] = val; setItems(updated);
  };
  const calculateTotal = () => items.reduce((s, i) => s + (Number(i.qty) * Number(i.unitCost)), 0);

  const handleSubmitPO = async (e) => {
    e.preventDefault();
    if (!selectedVendorId) { setError('Please select a vendor.'); return; }
    setError('');
    try {
      const { data } = await api.post(`/vendors/${selectedVendorId}/purchase-order`, {
        vendorId: selectedVendorId,
        items: items.map(i => ({ model: i.model, color: i.variant, quantity: Number(i.qty), purchasePrice: Number(i.unitCost) })),
        totalAmount: calculateTotal(), paidAmount: 0,
      });
      setSuccessPO(data);
      fetchOrders();
    } catch (err) { setError(err.response?.data?.message || 'Failed to submit PO'); }
  };

  const handleUpdatePOStatus = async (poId, updates) => {
    try {
      const { data } = await api.put(`/vendors/purchase-orders/${poId}`, updates);
      setSelectedPO(data);
      setPurchaseOrders(prev => prev.map(po => po._id === poId ? { ...po, ...data } : po));
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update order status');
    }
  };

  const selectedVendor = vendors.find(v => v._id === selectedVendorId);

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

  if (view === 'create' && successPO) {
    return (
      <div className="max-w-md mx-auto brand-card p-8 text-center space-y-5 mt-8">
        <div className="w-16 h-16 rounded-full flex items-center justify-center mx-auto" style={{ background: '#ECFDF5' }}>
          <CheckCircle size={32} style={{ color: '#10B981' }} />
        </div>
        <div>
          <h2 className="text-lg font-bold" style={{ color: 'var(--color-brand-dark)' }}>Purchase Order Sent!</h2>
          <p className="text-xs mt-1" style={{ color: 'var(--color-brand-muted)' }}>PO Number: {successPO.poNumber}</p>
        </div>
        <div className="p-4 rounded-xl space-y-2 text-left text-xs font-semibold" style={{ background: '#F8F7FF' }}>
          <div className="flex justify-between"><span style={{ color: 'var(--color-brand-muted)' }}>Vendor</span><span style={{ color: 'var(--color-brand-dark)' }}>{selectedVendor?.name}</span></div>
          <div className="flex justify-between"><span style={{ color: 'var(--color-brand-muted)' }}>Total</span><span style={{ color: 'var(--color-brand-primary)' }}>₹{successPO.totalAmount.toLocaleString()}</span></div>
          <div className="flex justify-between"><span style={{ color: 'var(--color-brand-muted)' }}>Terms</span><span style={{ color: 'var(--color-brand-dark)' }}>{paymentTerms}</span></div>
        </div>
        <button onClick={() => { setSuccessPO(null); setView('list'); }} className="w-full py-3 text-white text-sm font-bold rounded-xl cursor-pointer" style={{ background: P }}>
          View Orders List
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2" style={{ color: 'var(--color-brand-dark)' }}>
            <FileText size={22} style={{ color: P }} /> {view === 'create' ? 'Create Purchase Order' : 'Supplier Purchase Orders'}
          </h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--color-brand-muted)' }}>
            {view === 'create' ? 'Draft and issue new procurement orders to suppliers' : 'Track and review past orders, dues, and statuses'}
          </p>
        </div>
        <div>
          {view === 'list' ? (
            <button onClick={() => setView('create')} className="flex items-center gap-2 px-4 py-2.5 text-white text-sm font-bold rounded-xl cursor-pointer" style={{ background: P }}>
              <Plus size={15} /> New Purchase Order
            </button>
          ) : (
            <button onClick={() => setView('list')} className="flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl cursor-pointer" style={{ border: '1px solid var(--color-brand-border)', color: P, background: '#fff' }}>
              <ArrowLeft size={15} /> Back to List
            </button>
          )}
        </div>
      </div>

      {fetchError && <div className="text-sm p-3 rounded-xl font-medium" style={{ background: '#FEF2F2', color: 'var(--color-brand-danger)', border: '1px solid #FEE2E2' }}>{fetchError}</div>}
      {error && <div className="text-sm p-3 rounded-xl font-medium" style={{ background: '#FEF2F2', color: 'var(--color-brand-danger)', border: '1px solid #FEE2E2' }}>{error}</div>}

      {/* ── LIST VIEW ────────────────────────────────────────────────── */}
      {view === 'list' && (
        <>
          {loadingOrders ? (
            <div className="brand-card p-10 text-center">
              <p className="text-sm animate-pulse" style={{ color: '#94A3B8' }}>Loading orders...</p>
            </div>
          ) : purchaseOrders.length === 0 ? (
            <div className="brand-card p-10 text-center">
              <p className="text-sm" style={{ color: '#94A3B8' }}>No purchase orders recorded yet.</p>
              <button onClick={() => setView('create')} className="mt-3 px-4 py-2 text-white text-xs font-bold rounded-xl cursor-pointer" style={{ background: P }}>
                Create First Purchase Order
              </button>
            </div>
          ) : (
            <div className="brand-card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm min-w-[800px]">
                  <thead style={{ background: '#F8F7FF' }}>
                    <tr>
                      {['PO Number', 'Vendor / Supplier', 'Date', 'Amount', 'Payment Status', 'Fulfillment', 'Actions'].map(h => (
                        <th key={h} className="text-left px-5 py-3.5 text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--color-brand-muted)' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {purchaseOrders.map((po) => (
                      <tr key={po._id} style={{ borderTop: '1px solid #F1F0FF' }}>
                        <td className="px-5 py-4 text-xs font-bold" style={{ color: P }}>{po.poNumber}</td>
                        <td className="px-5 py-4">
                          <div className="font-semibold text-xs" style={{ color: 'var(--color-brand-dark)' }}>{po.vendorId?.company || po.vendorId?.name || '—'}</div>
                          <div className="text-[10px]" style={{ color: '#94A3B8' }}>Contact: {po.vendorId?.name}</div>
                        </td>
                        <td className="px-5 py-4 text-xs" style={{ color: 'var(--color-brand-muted)' }}>
                          {new Date(po.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                        </td>
                        <td className="px-5 py-4 font-bold text-xs" style={{ color: 'var(--color-brand-dark)' }}>₹{po.totalAmount.toLocaleString()}</td>
                        <td className="px-5 py-4">
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full capitalize" style={getPaymentStatusStyle(po.paymentStatus)}>
                            {po.paymentStatus}
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full capitalize" style={getFulfillmentStatusStyle(po.status)}>
                            {po.status || 'pending'}
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          <button onClick={() => setSelectedPO(po)} className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl cursor-pointer" style={{ border: '1px solid var(--color-brand-border)', color: P, background: '#F8F7FF' }}>
                            <Eye size={12} /> Details
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {/* ── CREATE VIEW (FORM WIZARD) ───────────────────────────────── */}
      {view === 'create' && (
        <>
          {/* Status Stepper */}
          <div className="brand-card p-5">
            <div className="flex items-center">
              {STEPS.map((s, i) => (
                <div key={s} className="flex items-center flex-1">
                  <div className="flex flex-col items-center">
                    <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold" style={{
                      background: i <= step ? 'var(--color-brand-primary)' : 'var(--color-brand-primary-light)',
                      color: i <= step ? '#fff' : '#C7D2FE'
                    }}>
                      {i < step ? '✓' : i + 1}
                    </div>
                    <p className="text-[10px] font-semibold mt-1 whitespace-nowrap" style={{ color: i <= step ? 'var(--color-brand-primary)' : '#94A3B8' }}>{s}</p>
                  </div>
                  {i < STEPS.length - 1 && (
                    <div className="flex-1 h-0.5 mx-2 mb-4" style={{ background: i < step ? 'var(--color-brand-primary)' : 'var(--color-brand-border)' }} />
                  )}
                </div>
              ))}
            </div>
          </div>

          <form onSubmit={handleSubmitPO} className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="lg:col-span-2 space-y-5">
              {/* Order Details */}
              <div className="brand-card p-5">
                <h2 className="font-semibold text-sm mb-4" style={{ color: 'var(--color-brand-dark)' }}>Order Details</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1.5" style={{ color: '#94A3B8' }}>Vendor</label>
                    <CustomSelect
                      placeholder="Select Vendor"
                      value={selectedVendorId}
                      onChange={setSelectedVendorId}
                      options={vendors.map(v => ({ value: v._id, label: v.name }))}
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1.5" style={{ color: '#94A3B8' }}>Expected Delivery</label>
                    <input type="date" value={deliveryDate} onChange={e => setDeliveryDate(e.target.value)} className="w-full px-3 py-2.5 text-sm rounded-xl focus:outline-none" style={{ border: '1px solid #E2E8F0' }} />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1.5" style={{ color: '#94A3B8' }}>Payment Terms</label>
                    <CustomSelect
                      placeholder="Payment Terms"
                      value={paymentTerms}
                      onChange={setPaymentTerms}
                      options={[
                        { value: 'Net 30', label: 'Net 30' },
                        { value: 'Net 15', label: 'Net 15' },
                        { value: 'Immediate', label: 'Immediate' }
                      ]}
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1.5" style={{ color: '#94A3B8' }}>Shipping Method</label>
                    <div className="flex gap-2">
                      {['Standard', 'Express'].map(m => (
                        <button key={m} type="button" className="flex-1 py-2 text-xs font-semibold rounded-xl cursor-pointer" style={{ border: '1px solid var(--color-brand-border)', color: 'var(--color-brand-primary)', background: m === 'Standard' ? 'var(--color-brand-primary-light)' : '#fff' }}>
                          {m}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Item List */}
              <div className="brand-card overflow-hidden">
                <div className="flex items-center justify-between px-5 py-4" style={{ borderBottom: '1px solid var(--color-brand-border)' }}>
                  <h2 className="font-semibold text-sm" style={{ color: 'var(--color-brand-dark)' }}>Order Items</h2>
                  <button type="button" onClick={handleAddRow} className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl cursor-pointer" style={{ border: '1px solid var(--color-brand-border)', color: 'var(--color-brand-primary)' }}>
                    <Plus size={13} /> Add Row
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm min-w-[500px]">
                    <thead style={{ background: '#F8F7FF' }}>
                      <tr>
                        {['Model / Brand', 'Variant', 'Qty', 'Unit Cost', 'Total', ''].map(h => (
                          <th key={h} className="text-left px-5 py-3 text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--color-brand-muted)' }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {items.map((item, idx) => (
                        <tr key={idx} style={{ borderTop: '1px solid #F1F0FF' }}>
                          <td className="px-5 py-3">
                            <input value={item.model} onChange={e => handleItemChange(idx, 'model', e.target.value)} className="px-2.5 py-1.5 text-xs rounded-lg w-full focus:outline-none" style={{ border: '1px solid #E2E8F0' }} />
                          </td>
                          <td className="px-5 py-3">
                            <input value={item.variant} onChange={e => handleItemChange(idx, 'variant', e.target.value)} className="px-2.5 py-1.5 text-xs rounded-lg w-full focus:outline-none" style={{ border: '1px solid #E2E8F0' }} />
                          </td>
                          <td className="px-5 py-3">
                            <input type="number" value={item.qty} onChange={e => handleItemChange(idx, 'qty', e.target.value)} className="px-2.5 py-1.5 text-xs rounded-lg w-16 focus:outline-none" style={{ border: '1px solid #E2E8F0' }} />
                          </td>
                          <td className="px-5 py-3">
                            <input type="number" value={item.unitCost} onChange={e => handleItemChange(idx, 'unitCost', e.target.value)} className="px-2.5 py-1.5 text-xs rounded-lg w-24 focus:outline-none" style={{ border: '1px solid #E2E8F0' }} />
                          </td>
                          <td className="px-5 py-3 text-xs font-semibold" style={{ color: 'var(--color-brand-dark)' }}>
                            ₹{(item.qty * item.unitCost).toLocaleString()}
                          </td>
                          <td className="px-5 py-3">
                            <button type="button" onClick={() => handleRemoveRow(idx)} className="cursor-pointer" style={{ color: 'var(--color-brand-danger)' }}>
                              <Trash size={13} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="px-5 py-3 flex justify-end" style={{ borderTop: '1px solid #F1F0FF' }}>
                  <span className="text-sm font-bold" style={{ color: 'var(--color-brand-primary)' }}>Total: ₹{calculateTotal().toLocaleString()}</span>
                </div>
              </div>

              {/* Notes */}
              <div className="brand-card p-5">
                <label className="block text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: '#94A3B8' }}>Internal Remarks / Notes for Vendor</label>
                <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={3} className="w-full text-sm px-3 py-2.5 rounded-xl focus:outline-none resize-none" style={{ border: '1px solid #E2E8F0' }} />
              </div>
            </div>

            {/* Right Pane */}
            <div className="space-y-4">
              {/* Order Summary */}
              <div className="brand-card p-5">
                <h3 className="font-semibold text-sm mb-4" style={{ color: 'var(--color-brand-dark)' }}>Order Summary</h3>
                <div className="space-y-2.5">
                  {items.map((item, idx) => (
                    <div key={idx} className="flex justify-between text-xs" style={{ color: 'var(--color-brand-muted)' }}>
                      <span>{item.model || 'Item'} × {item.qty}</span>
                      <span className="font-semibold" style={{ color: 'var(--color-brand-dark)' }}>₹{(item.qty * item.unitCost).toLocaleString()}</span>
                    </div>
                  ))}
                  <div className="flex justify-between text-sm font-bold pt-3" style={{ borderTop: '1px solid var(--color-brand-border)', color: 'var(--color-brand-primary)' }}>
                    <span>Total Order Value</span>
                    <span>₹{calculateTotal().toLocaleString()}</span>
                  </div>
                </div>
              </div>

              {/* Vendor Info */}
              {selectedVendor && (
                <div className="brand-card p-5">
                  <h3 className="font-semibold text-sm mb-4" style={{ color: 'var(--color-brand-dark)' }}>Vendor Info</h3>
                  <div className="space-y-2 text-xs">
                    {[
                      ['Name', selectedVendor.name],
                      ['Phone', selectedVendor.phone],
                      ['GST', selectedVendor.gstNumber || 'N/A'],
                      ['Outstanding', `₹${(selectedVendor.outstandingBalance || 0).toLocaleString()}`],
                    ].map(([k, v]) => (
                      <div key={k} className="flex justify-between">
                        <span style={{ color: '#94A3B8' }}>{k}</span>
                        <span className="font-semibold" style={{ color: k === 'Outstanding' ? 'var(--color-brand-danger)' : 'var(--color-brand-dark)' }}>{v}</span>
                      </div>
                    ))}
                    <div className="flex justify-between font-bold pt-2" style={{ borderTop: '1px solid var(--color-brand-border)', color: 'var(--color-brand-danger)' }}>
                      <span>After this PO</span>
                      <span>₹{((selectedVendor.outstandingBalance || 0) + calculateTotal()).toLocaleString()}</span>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex gap-2">
                <button type="button" onClick={() => setView('list')} className="flex-1 py-2.5 text-xs font-bold rounded-xl cursor-pointer" style={{ border: '1px solid #E2E8F0', color: 'var(--color-brand-muted)' }}>Cancel</button>
                <button type="submit" className="flex-1 flex items-center justify-center gap-2 py-2.5 text-white text-xs font-bold rounded-xl cursor-pointer" style={{ background: 'var(--color-brand-primary)' }}>
                  <Send size={13} /> Send to Vendor
                </button>
              </div>
            </div>
          </form>
        </>
      )}

      {/* ── DETAIL MODAL PREVIEW ────────────────────────────────────── */}
      {selectedPO && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-indigo-950/30 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Purchase Order Details">
          <div className="bg-white rounded-2xl w-full max-w-2xl flex flex-col max-h-[85vh] shadow-2xl" style={{ border: '1px solid var(--color-brand-border)' }}>
            <div className="flex items-center justify-between px-6 py-4" style={{ borderBottom: '1px solid var(--color-brand-border)' }}>
              <div>
                <h2 className="font-bold text-base flex items-center gap-1.5" style={{ color: 'var(--color-brand-dark)' }}>
                  Purchase Order Detail
                </h2>
                <p className="text-xs mt-0.5" style={{ color: 'var(--color-brand-muted)' }}>PO Number: <span className="font-semibold" style={{ color: P }}>{selectedPO.poNumber}</span></p>
              </div>
              <button onClick={() => setSelectedPO(null)} className="p-2 rounded-xl hover:bg-slate-50 cursor-pointer" style={{ color: '#64748B' }} aria-label="Close modal">
                <X size={18} />
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4 p-4 rounded-xl" style={{ background: '#F8F7FF', border: '1px solid var(--color-brand-border)' }}>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider mb-1" style={{ color: '#94A3B8' }}>Vendor info</p>
                  <p className="font-bold text-sm" style={{ color: 'var(--color-brand-dark)' }}>{selectedPO.vendorId?.company || selectedPO.vendorId?.name || '—'}</p>
                  <p className="text-xs text-slate-500">Contact: {selectedPO.vendorId?.name}</p>
                  {selectedPO.vendorId?.phone && <p className="text-xs text-slate-500">Phone: {selectedPO.vendorId?.phone}</p>}
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider mb-1" style={{ color: '#94A3B8' }}>Order details</p>
                  <div className="flex gap-2 mb-1.5">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full capitalize" style={getPaymentStatusStyle(selectedPO.paymentStatus)}>
                      Payment: {selectedPO.paymentStatus}
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full capitalize" style={getFulfillmentStatusStyle(selectedPO.status)}>
                      Status: {selectedPO.status || 'pending'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 flex items-center gap-1"><Calendar size={12} /> Ordered: {new Date(selectedPO.createdAt).toLocaleDateString()}</p>
                </div>
              </div>

              {/* Items List */}
              <div className="border rounded-xl overflow-hidden" style={{ borderColor: 'var(--color-brand-border)' }}>
                <table className="w-full text-xs">
                  <thead style={{ background: '#F8F7FF' }}>
                    <tr style={{ borderBottom: '1px solid var(--color-brand-border)' }}>
                      {['#', 'Item Details', 'Variant', 'Qty', 'Unit Cost', 'Total'].map(h => (
                        <th key={h} className="p-3 text-left font-semibold uppercase tracking-wider" style={{ color: 'var(--color-brand-muted)' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {selectedPO.items?.map((item, idx) => (
                      <tr key={idx} style={{ borderBottom: idx < selectedPO.items.length - 1 ? '1px solid #F1F0FF' : 'none' }}>
                        <td className="p-3 text-slate-400">{idx + 1}</td>
                        <td className="p-3 font-semibold text-slate-800">{item.brand} {item.model}</td>
                        <td className="p-3 text-slate-500">{item.color || item.variant || '—'}</td>
                        <td className="p-3 text-slate-800 font-bold">{item.quantity || item.qty}</td>
                        <td className="p-3 text-slate-600">₹{(item.purchasePrice || 0).toLocaleString()}</td>
                        <td className="p-3 font-bold text-slate-800">₹{((item.quantity || item.qty) * item.purchasePrice).toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex justify-end pt-2">
                <div className="w-64 space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span style={{ color: 'var(--color-brand-muted)' }}>Total Amount</span>
                    <span className="font-semibold text-slate-800">₹{selectedPO.totalAmount?.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span style={{ color: 'var(--color-brand-muted)' }}>Paid Amount</span>
                    <span className="font-semibold text-emerald-600">₹{selectedPO.paidAmount?.toLocaleString() || '0'}</span>
                  </div>
                  <div className="flex justify-between text-sm font-bold pt-2" style={{ borderTop: '1px solid var(--color-brand-border)', color: P }}>
                    <span>Due Amount</span>
                    <span>₹{(selectedPO.dueAmount ?? (selectedPO.totalAmount - (selectedPO.paidAmount || 0))).toLocaleString()}</span>
                  </div>
                </div>
              </div>

              {selectedPO.notes && (
                <div className="p-3.5 rounded-xl border text-xs" style={{ background: '#FAFAFA', borderColor: 'var(--color-brand-border)' }}>
                  <p className="font-bold text-slate-500 uppercase tracking-wider text-[9px] mb-1.5">Remarks / Notes</p>
                  <p className="text-slate-600 italic leading-relaxed">"{selectedPO.notes}"</p>
                </div>
              )}

              {(selectedPO.paymentStatus !== 'paid' || (selectedPO.status && selectedPO.status !== 'received')) && (
                <div className="flex justify-end gap-2 pt-4 border-t" style={{ borderColor: 'var(--color-brand-border)' }}>
                  {selectedPO.paymentStatus !== 'paid' && (
                    <button
                      type="button"
                      onClick={() => handleUpdatePOStatus(selectedPO._id, { paymentStatus: 'paid' })}
                      className="px-3.5 py-2 text-xs font-bold text-white bg-emerald-600 rounded-xl cursor-pointer hover:bg-emerald-700 transition-all"
                    >
                      Mark as Paid
                    </button>
                  )}
                  {selectedPO.status !== 'received' && (
                    <button
                      type="button"
                      onClick={() => handleUpdatePOStatus(selectedPO._id, { status: 'received' })}
                      className="px-3.5 py-2 text-xs font-bold text-white bg-indigo-600 rounded-xl cursor-pointer hover:bg-indigo-700 transition-all"
                    >
                      Mark as Received
                    </button>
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
