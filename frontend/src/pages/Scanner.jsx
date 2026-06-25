import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import { QrCode, Camera, Receipt, Edit, Smartphone, RotateCcw, AlertTriangle } from 'lucide-react';

export default function Scanner() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [scanning, setScanning] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [mode, setMode] = useState('AUTO');
  const [scanHistory, setScanHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(true);

  useEffect(() => {
    const ac = new AbortController();
    api.get('/audit-logs/recent-scans', { signal: ac.signal })
      .then(({ data }) => setScanHistory(data || []))
      .catch(() => setScanHistory([]))
      .finally(() => setHistoryLoading(false));
    return () => ac.abort();
  }, []);

  const handleFetch = async (val) => {
    const code = val || query;
    if (!code) return;
    setError('');
    try {
      const { data } = await api.get('/inventory/scan', { params: { query: code } });
      setResult(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Stock item not found');
      setResult(null);
    }
  };

  const handleSimulateScan = () => {
    setScanning(true);
    setTimeout(() => {
      setScanning(false);
      const mockIMEI = '356789012345678';
      setQuery(mockIMEI);
      handleFetch(mockIMEI);
    }, 1800);
  };

  const statusStyle = (s) => {
    if (s === 'SOLD') return { bg: 'var(--color-brand-primary-light)', color: 'var(--color-brand-primary)' };
    if (s === 'RETURN') return { bg: '#FEF3C7', color: '#D97706' };
    return { bg: '#ECFDF5', color: '#059669' };
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: 'var(--color-brand-dark)' }}>Scanner Workspace</h1>
        <p className="text-sm mt-0.5" style={{ color: 'var(--color-brand-muted)' }}>Scan IMEI, barcodes, or QR codes to fetch inventory</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left — Camera + Manual Input */}
        <div className="lg:col-span-2 space-y-4">
          {/* Camera Panel */}
          <div className="brand-card overflow-hidden">
            {/* Camera Header */}
            <div className="flex items-center justify-between px-5 py-3.5" style={{ borderBottom: '1px solid var(--color-brand-border)' }}>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                <span className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--color-brand-dark)' }}>
                  {scanning ? 'LIVE CAMERA ACTIVE' : 'CAMERA FEED'}
                </span>
              </div>
              <div className="flex gap-2">
                {['AUTO', 'BATCH', 'FLASHLIGHT'].map(m => (
                  <button key={m} onClick={() => setMode(m)} className="px-2.5 py-1 text-[10px] font-bold rounded-lg cursor-pointer uppercase" style={{
                    background: mode === m ? 'var(--color-brand-primary)' : 'var(--color-brand-primary-light)',
                    color: mode === m ? '#fff' : 'var(--color-brand-primary)',
                  }}>
                    {m}
                  </button>
                ))}
              </div>
            </div>

            {/* Camera Area */}
            <div className="flex flex-col items-center justify-center min-h-[220px] p-6 text-center" style={{ background: scanning ? '#0F1B2D' : '#F8F7FF' }}>
              {scanning ? (
                <div className="space-y-3">
                  <div className="relative w-24 h-24 mx-auto">
                    <div className="w-24 h-24 rounded-xl border-2 border-indigo-400 animate-pulse opacity-80" />
                    <div className="absolute inset-2 border border-indigo-300 rounded-lg" />
                    <QrCode size={32} className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-indigo-400" />
                  </div>
                  <p className="text-xs font-bold text-white">Scanning...</p>
                  <p className="text-[10px] text-slate-400">Position barcode in the frame</p>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto" style={{ background: 'var(--color-brand-primary-light)' }}>
                    <Camera size={28} style={{ color: 'var(--color-brand-primary)' }} />
                  </div>
                  <p className="text-sm font-semibold" style={{ color: 'var(--color-brand-dark)' }}>Scan via Camera</p>
                  <p className="text-xs max-w-[260px]" style={{ color: 'var(--color-brand-muted)' }}>Supports IMEI labels, QR codes, Code128, EAN-13</p>
                  <button onClick={handleSimulateScan} className="px-5 py-2.5 text-white text-xs font-bold rounded-xl cursor-pointer" style={{ background: 'var(--color-brand-primary)' }}>
                    Start Camera Scan
                  </button>
                </div>
              )}
            </div>

            {/* Manual Entry */}
            <div className="px-5 py-4" style={{ borderTop: '1px solid var(--color-brand-border)' }}>
              <label className="block text-[10px] font-semibold uppercase tracking-wider mb-2" style={{ color: '#94A3B8' }}>Manual IMEI / Barcode Entry</label>
              <div className="flex gap-2">
                <input
                  placeholder="Enter IMEI / QR value / Serial number..."
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleFetch()}
                  className="flex-1 px-3.5 py-2.5 text-sm rounded-xl focus:outline-none font-mono"
                  style={{ border: '1px solid #E2E8F0' }}
                />
                <button onClick={() => handleFetch()} className="px-4 py-2.5 text-white text-sm font-bold rounded-xl cursor-pointer" style={{ background: 'var(--color-brand-primary)' }}>
                  PROCESS
                </button>
              </div>
              {error && (
                <div className="mt-3 p-3 rounded-xl text-xs font-medium" style={{ background: '#FEF2F2', color: 'var(--color-brand-danger)', border: '1px solid #FEE2E2' }}>
                  {error}
                </div>
              )}
            </div>
          </div>

          {/* Scan History */}
          <div className="brand-card overflow-hidden">
            <div className="px-5 py-4" style={{ borderBottom: '1px solid var(--color-brand-border)' }}>
              <h3 className="font-semibold text-sm" style={{ color: 'var(--color-brand-dark)' }}>Scan History</h3>
              <p className="text-xs mt-0.5" style={{ color: 'var(--color-brand-muted)' }}>Recent 5 session scans</p>
            </div>
            <div className="divide-y" style={{ borderColor: '#F1F0FF' }}>
              {historyLoading ? (
                <div className="px-5 py-8 text-center text-xs" style={{ color: '#94A3B8' }}>Loading scan history...</div>
              ) : scanHistory.length === 0 ? (
                <div className="px-5 py-8 text-center text-xs" style={{ color: '#94A3B8' }}>No recent scans.</div>
              ) : scanHistory.map((h, i) => {
                const s = statusStyle(h.status);
                return (
                  <div key={i} className="flex items-center justify-between px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'var(--color-brand-primary-light)' }}>
                        <Smartphone size={14} style={{ color: 'var(--color-brand-primary)' }} />
                      </div>
                      <div>
                        <p className="text-xs font-semibold" style={{ color: 'var(--color-brand-dark)' }}>{h.model}</p>
                        <p className="text-[10px] font-mono" style={{ color: '#94A3B8' }}>IMEI: {h.imei}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-[10px]" style={{ color: '#94A3B8' }}>{h.time}</span>
                      <span className="text-[10px] font-bold px-2.5 py-1 rounded-full" style={s}>{h.status}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right — Scan Result */}
        <div className="space-y-4">
          <div className="brand-card p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-sm" style={{ color: 'var(--color-brand-dark)' }}>Last Scanned</h3>
              <span className="text-[10px] font-bold px-2.5 py-1 rounded-full" style={{
                background: result ? '#ECFDF5' : '#F1F5F9',
                color: result ? '#059669' : 'var(--color-brand-muted)',
              }}>
                {result ? '✓ VERIFIED' : 'Awaiting'}
              </span>
            </div>

            {result ? (
              <div className="space-y-4">
                <div className="flex items-center gap-3 p-3 rounded-xl" style={{ background: '#F8F7FF', border: '1px solid var(--color-brand-border)' }}>
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'var(--color-brand-primary-light)' }}>
                    <Smartphone size={18} style={{ color: 'var(--color-brand-primary)' }} />
                  </div>
                  <div>
                    <p className="text-sm font-bold" style={{ color: 'var(--color-brand-dark)' }}>{result.brandId?.name} {result.productId?.model}</p>
                    <p className="text-[10px] font-mono mt-0.5" style={{ color: '#94A3B8' }}>IMEI: {result.imei}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {[
                    { label: 'Category', value: result.productId?.category || 'Smartphone' },
                    { label: 'Status', value: result.status, colored: true },
                    { label: 'Storage', value: result.storage || 'N/A' },
                    { label: 'Color', value: result.color || 'N/A' },
                  ].map(({ label, value, colored }) => (
                    <div key={label} className="p-2.5 rounded-xl" style={{ background: '#F8F7FF', border: '1px solid var(--color-brand-border)' }}>
                      <p className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: '#94A3B8' }}>{label}</p>
                      <p className="text-xs font-bold mt-0.5 capitalize" style={{ color: colored ? '#10B981' : 'var(--color-brand-dark)' }}>{value}</p>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="p-2.5 rounded-xl" style={{ background: '#F8F7FF', border: '1px solid var(--color-brand-border)' }}>
                    <p className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: '#94A3B8' }}>Purchase Price</p>
                    <p className="text-sm font-bold mt-0.5" style={{ color: 'var(--color-brand-dark)' }}>₹{result.purchasePrice.toLocaleString()}</p>
                  </div>
                  <div className="p-2.5 rounded-xl" style={{ background: 'var(--color-brand-primary-light)', border: '1px solid #C7D2FE' }}>
                    <p className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: '#94A3B8' }}>Selling Price</p>
                    <p className="text-sm font-bold mt-0.5" style={{ color: 'var(--color-brand-primary)' }}>₹{result.sellingPrice.toLocaleString()}</p>
                  </div>
                </div>

                <div className="space-y-2 pt-1">
                  <button onClick={() => navigate('/billing')} className="w-full flex items-center justify-center gap-2 py-2.5 text-white text-xs font-bold rounded-xl cursor-pointer" style={{ background: 'var(--color-brand-primary)' }}>
                    <Receipt size={14} /> Add to New Bill
                  </button>
                  <div className="grid grid-cols-2 gap-2">
                    <button onClick={() => alert('Mark as damaged functionality coming soon.')} className="flex items-center justify-center gap-1.5 py-2 text-xs font-bold rounded-xl cursor-pointer" style={{ border: '1px solid #FEE2E2', color: 'var(--color-brand-danger)', background: '#FEF2F2' }}>
                      <AlertTriangle size={12} /> Damaged
                    </button>
                    <button onClick={() => alert('Log return functionality coming soon.')} className="flex items-center justify-center gap-1.5 py-2 text-xs font-bold rounded-xl cursor-pointer" style={{ border: '1px solid var(--color-brand-border)', color: 'var(--color-brand-muted)' }}>
                      <RotateCcw size={12} /> Log Return
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-8">
                <div className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-3" style={{ background: '#F8F7FF' }}>
                  <QrCode size={24} style={{ color: '#C7D2FE' }} />
                </div>
                <p className="text-xs font-medium" style={{ color: '#94A3B8' }}>Start a scan or enter a value above</p>
              </div>
            )}
          </div>

          {/* Quick Actions */}
          <div className="brand-card p-5">
            <h3 className="font-semibold text-sm mb-3" style={{ color: 'var(--color-brand-dark)' }}>Quick Actions</h3>
            <div className="space-y-2">
              {[
                { label: 'View All Inventory', icon: Edit, action: () => navigate('/inventory') },
                { label: 'Go to Billing', icon: Receipt, action: () => navigate('/billing') },
              ].map(({ label, icon: Icon, action }) => (
                <button key={label} onClick={action} className="w-full flex items-center gap-2.5 px-3 py-2.5 text-xs font-semibold rounded-xl cursor-pointer hover:bg-slate-50 transition-all text-left" style={{ color: 'var(--color-brand-primary)', border: '1px solid var(--color-brand-border)' }}>
                  <Icon size={14} /> {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
