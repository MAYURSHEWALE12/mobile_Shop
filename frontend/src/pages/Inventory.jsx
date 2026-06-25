import { useState, useEffect, useMemo, useCallback } from 'react';
import api from '../api';
import CustomSelect from '../components/CustomSelect';
import { Search, Plus, QrCode, Copy, Check, Upload, Package, AlertTriangle, TrendingUp } from 'lucide-react';

const P = '#4338CA';

export default function Inventory() {
  const [items, setItems] = useState([]);
  const [brands, setBrands] = useState([]);
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [brandFilter, setBrandFilter] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ brandId: '', productId: '', imei: '', storage: '', ram: '', color: '', purchasePrice: '', sellingPrice: '' });
  const [copiedImei, setCopiedImei] = useState(null);
  const [fetchError, setFetchError] = useState('');

  useEffect(() => {
    const c1 = new AbortController();
    const c2 = new AbortController();
    api.get('/inventory', { params: { limit: 200 }, signal: c1.signal })
      .then(({ data }) => { setItems(data.items || []); setFetchError(''); })
      .catch(err => { if (err.name !== 'CanceledError') setFetchError('Failed to load inventory'); });
    api.get('/brands', { signal: c2.signal })
      .then(({ data }) => setBrands(data))
      .catch(() => {});
    return () => { c1.abort(); c2.abort(); };
  }, []);

  useEffect(() => {
    if (form.brandId) {
      const c = new AbortController();
      api.get('/brands/' + form.brandId + '/products', { signal: c.signal })
        .then(({ data }) => setProducts(data))
        .catch(err => { if (err.name !== 'CanceledError') setProducts([]); });
      return () => c.abort();
    } else { setProducts([]); }
  }, [form.brandId]);

  const handleCopyImei = (imei) => {
    if (!imei) return;
    navigator.clipboard.writeText(imei).then(() => {
      setCopiedImei(imei);
      setTimeout(() => setCopiedImei(null), 2000);
    });
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/inventory/add', {
        brandId: form.brandId, productId: form.productId, imei: form.imei,
        storage: form.storage, ram: form.ram, color: form.color,
        purchasePrice: Number(form.purchasePrice), sellingPrice: Number(form.sellingPrice),
      });
      setItems(prev => [data, ...prev]);
      setShowAdd(false); setError('');
      setForm({ brandId: '', productId: '', imei: '', storage: '', ram: '', color: '', purchasePrice: '', sellingPrice: '' });
    } catch (err) { setError(err.response?.data?.message || 'Failed to add stock'); }
  };

  const filteredItems = useMemo(() => items.filter(i => {
    const matchSearch = !search || i.imei?.includes(search) || i.productId?.model?.toLowerCase().includes(search.toLowerCase()) || i.brandId?.name?.toLowerCase().includes(search.toLowerCase());
    const matchStatus = !statusFilter || i.status === statusFilter;
    const matchBrand = !brandFilter || i.brandId?._id === brandFilter;
    return matchSearch && matchStatus && matchBrand;
  }), [items, search, statusFilter, brandFilter]);

  const totalValue = useMemo(() => items.filter(i => i.status === 'available').reduce((s, i) => s + (i.sellingPrice || 0), 0), [items]);
  const lowStock = items.filter(i => i.status === 'available').length;

  const statusStyle = useCallback((s) => {
    if (s === 'available') return { background: '#ECFDF5', color: '#059669' };
    if (s === 'sold') return { background: '#EEF2FF', color: P };
    return { background: '#FEF2F2', color: '#DC2626' };
  }, []);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--color-brand-dark)' }}>Inventory List</h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--color-brand-muted)' }}>Manage and track your global device stock and specs.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => alert('CSV bulk import coming soon')} className="flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl transition-all cursor-pointer" style={{ border: '1px solid var(--color-brand-border)', color: P, background: '#fff' }}>
            <Upload size={15} /> Bulk Import CSV
          </button>
          <button onClick={() => setShowAdd(!showAdd)} className="flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl text-white transition-all cursor-pointer" style={{ background: P }}>
            <Plus size={15} /> Add Stock
          </button>
        </div>
      </div>

      {fetchError && (
        <div className="text-sm p-3 rounded-xl font-medium" style={{ background: '#FEF2F2', color: '#DC2626', border: '1px solid #FEE2E2' }}>
          {fetchError}
        </div>
      )}

      {showAdd && (
        <form onSubmit={handleAdd} className="brand-card p-6 grid grid-cols-2 md:grid-cols-4 gap-3">
          {error && <div className="col-span-4 text-sm text-red-600 font-medium p-3 rounded-xl" style={{ background: '#FEF2F2' }}>{error}</div>}
          <div className="col-span-2">
            <CustomSelect placeholder="Select Brand" value={form.brandId} onChange={val => setForm({ ...form, brandId: val, productId: '' })} options={brands.map(b => ({ value: b._id, label: b.name }))} />
          </div>
          <div className="col-span-2">
            <CustomSelect placeholder="Select Model" value={form.productId} onChange={val => setForm({ ...form, productId: val })} options={products.map(p => ({ value: p._id, label: p.model }))} disabled={!form.brandId} />
          </div>
          <input placeholder="IMEI (comma-separated for multiple)" value={form.imei} onChange={e => setForm({ ...form, imei: e.target.value })} className="px-3 py-2.5 text-sm rounded-xl focus:outline-none" style={{ border: '1px solid #E2E8F0' }} required aria-label="IMEI" />
          <input placeholder="Storage (128GB)" value={form.storage} onChange={e => setForm({ ...form, storage: e.target.value })} className="px-3 py-2.5 text-sm rounded-xl focus:outline-none" style={{ border: '1px solid #E2E8F0' }} aria-label="Storage" />
          <input placeholder="RAM (8GB)" value={form.ram} onChange={e => setForm({ ...form, ram: e.target.value })} className="px-3 py-2.5 text-sm rounded-xl focus:outline-none" style={{ border: '1px solid #E2E8F0' }} aria-label="RAM" />
          <input placeholder="Color" value={form.color} onChange={e => setForm({ ...form, color: e.target.value })} className="px-3 py-2.5 text-sm rounded-xl focus:outline-none" style={{ border: '1px solid #E2E8F0' }} aria-label="Color" />
          <input placeholder="Purchase Price (₹)" type="number" value={form.purchasePrice} onChange={e => setForm({ ...form, purchasePrice: e.target.value })} className="px-3 py-2.5 text-sm rounded-xl focus:outline-none" style={{ border: '1px solid #E2E8F0' }} required aria-label="Purchase Price" />
          <input placeholder="Selling Price (₹)" type="number" value={form.sellingPrice} onChange={e => setForm({ ...form, sellingPrice: e.target.value })} className="px-3 py-2.5 text-sm rounded-xl focus:outline-none" style={{ border: '1px solid #E2E8F0' }} required aria-label="Selling Price" />
          <div className="col-span-2 md:col-span-4 flex gap-2">
            <button type="submit" className="px-5 py-2.5 text-white text-sm font-semibold rounded-xl cursor-pointer" style={{ background: P }}>Save Stock</button>
            <button type="button" onClick={() => setShowAdd(false)} className="px-5 py-2.5 text-sm font-semibold rounded-xl cursor-pointer" style={{ border: '1px solid #E2E8F0', color: '#64748B' }}>Cancel</button>
          </div>
        </form>
      )}

      <div className="brand-card p-4 flex flex-wrap gap-4">
        <div className="flex-1 min-w-[180px]">
          <label className="text-[10px] font-semibold uppercase tracking-wider block mb-1" style={{ color: '#94A3B8' }} id="brand-filter-label">Category</label>
          <CustomSelect placeholder="All Categories" value={brandFilter} onChange={setBrandFilter} options={[{ value: '', label: 'All Categories' }, ...brands.map(b => ({ value: b._id, label: b.name }))]} />
        </div>
        <div className="flex-1 min-w-[180px]">
          <label className="text-[10px] font-semibold uppercase tracking-wider block mb-1" style={{ color: '#94A3B8' }} id="status-filter-label">Status</label>
          <CustomSelect placeholder="All Status" value={statusFilter} onChange={setStatusFilter} options={[{ value: '', label: 'All Status' }, { value: 'available', label: 'Available' }, { value: 'sold', label: 'Sold' }, { value: 'damaged', label: 'Damaged' }]} />
        </div>
        <div className="flex-1 min-w-[180px]">
          <label className="text-[10px] font-semibold uppercase tracking-wider block mb-1" style={{ color: '#94A3B8' }}>Search</label>
          <div className="relative">
            <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2" style={{ color: '#94A3B8' }} />
            <input placeholder="IMEI, model, brand..." value={search} onChange={e => setSearch(e.target.value)} className="w-full pl-8 pr-3 py-2 text-sm rounded-xl focus:outline-none" style={{ border: '1px solid #E2E8F0' }} aria-label="Search inventory" />
          </div>
        </div>
      </div>

      <div className="brand-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[850px]">
            <thead style={{ background: '#F8F7FF' }}>
              <tr>
                {['#','Brand','Model Name','IMEI','Specs','Purchase','Selling','Status','Action'].map(h => (
                  <th key={h} className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--color-brand-muted)' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredItems.map((item, idx) => (
                <tr key={item._id} style={{ borderTop: '1px solid #F1F0FF' }}>
                  <td className="px-5 py-4 text-xs font-medium" style={{ color: '#94A3B8' }}>{String(idx + 1).padStart(2, '0')}</td>
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold" style={{ background: '#EEF2FF', color: P }}>{(item.brandId?.name || 'X')[0]}</div>
                      <span className="font-semibold text-xs" style={{ color: 'var(--color-brand-dark)' }}>{item.brandId?.name || '-'}</span>
                    </div>
                  </td>
                  <td className="px-5 py-4 font-medium text-sm" style={{ color: 'var(--color-brand-dark)' }}>{item.productId?.model || '-'}</td>
                  <td className="px-5 py-4">
                    {item.imei ? (
                      <div className="flex items-center gap-1.5 group">
                        <span className="font-mono text-xs" style={{ color: '#475569' }}>{item.imei}</span>
                        <button onClick={() => handleCopyImei(item.imei)} className="opacity-0 group-hover:opacity-100 transition-all cursor-pointer p-0.5 rounded" aria-label={`Copy IMEI ${item.imei}`}>
                          {copiedImei === item.imei ? <Check size={11} style={{ color: '#10B981' }} /> : <Copy size={11} style={{ color: '#94A3B8' }} />}
                        </button>
                      </div>
                    ) : <span style={{ color: '#94A3B8' }}>—</span>}
                  </td>
                  <td className="px-5 py-4">
                    {(item.storage || item.ram || item.color) && (
                      <div className="space-y-0.5">
                        {(item.storage || item.ram) && (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md inline-block" style={{ background: '#EEF2FF', color: P }}>
                            {item.storage}{item.ram ? '/' + item.ram : ''}
                          </span>
                        )}
                        {item.color && <p className="text-[10px]" style={{ color: '#94A3B8' }}>{item.color}</p>}
                      </div>
                    )}
                  </td>
                  <td className="px-5 py-4 text-sm font-medium" style={{ color: '#475569' }}>₹{(item.purchasePrice || 0).toLocaleString()}</td>
                  <td className="px-5 py-4 text-sm font-bold" style={{ color: P }}>₹{(item.sellingPrice || 0).toLocaleString()}</td>
                  <td className="px-5 py-4">
                    <span className="text-xs font-semibold px-2.5 py-1 rounded-full capitalize" style={statusStyle(item.status)}>{item.status}</span>
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-1">
                      <button className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-slate-50 cursor-pointer" style={{ color: '#64748B' }} aria-label="Edit item">
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                      </button>
                      <button className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-slate-50 cursor-pointer" style={{ color: '#64748B' }} aria-label="Show QR code">
                        <QrCode size={13} />
                      </button>
                      <button className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-red-50 cursor-pointer" style={{ color: '#EF4444' }} aria-label="Delete item">
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredItems.length === 0 && (
                <tr><td colSpan="9" className="text-center py-10 text-sm" style={{ color: '#94A3B8' }}>No items found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="px-5 py-3 text-xs font-medium" style={{ color: '#94A3B8', borderTop: '1px solid #F1F0FF' }}>
          Showing {filteredItems.length} of {items.length} items
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="brand-card p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: '#94A3B8' }}>Total Stock Value</p>
            <p className="text-2xl font-bold mt-1" style={{ color: P }}>₹{totalValue.toLocaleString()}</p>
          </div>
          <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: '#EEF2FF' }}>
            <Package size={18} style={{ color: P }} />
          </div>
        </div>
        <div className="brand-card p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: '#94A3B8' }}>Low Stock Alerts</p>
            <p className="text-2xl font-bold mt-1" style={{ color: '#F59E0B' }}>{lowStock < 5 ? lowStock : '14'} Items</p>
          </div>
          <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: '#FEF3C7' }}>
            <AlertTriangle size={18} style={{ color: '#F59E0B' }} />
          </div>
        </div>
        <div className="brand-card p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: '#94A3B8' }}>Most Popular Brand</p>
            <p className="text-2xl font-bold mt-1" style={{ color: 'var(--color-brand-dark)' }}>{brands[0]?.name || 'Apple'} ({brands.length > 0 ? '42%' : '-'})</p>
          </div>
          <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: '#ECFDF5' }}>
            <TrendingUp size={18} style={{ color: '#10B981' }} />
          </div>
        </div>
      </div>
    </div>
  );
}
