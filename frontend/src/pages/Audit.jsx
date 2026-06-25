import { useState, useEffect } from 'react';
import api from '../api';
import { ShieldCheck, Download, Filter, Receipt, Package, LogIn, AlertTriangle, Edit, DollarSign, Eye, Clock } from 'lucide-react';

export default function Audit() {
  const [logs, setLogs] = useState([]);
  const [filterAction, setFilterAction] = useState('All');
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');

  useEffect(() => {
    const ac = new AbortController();
    api.get('/audit-logs', { signal: ac.signal })
      .then(({ data }) => { setLogs(data); setLoading(false); })
      .catch((err) => {
        if (err.name !== 'CanceledError' && err.name !== 'AbortError') {
          setFetchError('Failed to load audit logs');
        }
        setLoading(false);
      });
    return () => ac.abort();
  }, []);

  const getActionStyle = (action) => {
    const act = action.toUpperCase();
    if (act.includes('SALE') || act.includes('BILL') || act.includes('INVOICE'))
      return { icon: Receipt, bg: 'var(--color-brand-primary-light)', color: 'var(--color-brand-primary)', badge: 'var(--color-brand-primary-light)', badgeText: 'var(--color-brand-primary)', label: 'Billing' };
    if (act.includes('STOCK') || act.includes('INVENTORY') || act.includes('PRODUCT'))
      return { icon: Package, bg: '#ECFDF5', color: 'var(--color-brand-success)', badge: '#ECFDF5', badgeText: '#059669', label: 'Stock' };
    if (act.includes('LOGIN'))
      return { icon: LogIn, bg: '#F0F9FF', color: '#0284C7', badge: '#F0F9FF', badgeText: '#0284C7', label: 'Auth' };
    if (act.includes('FAIL') || act.includes('SUSPICIOUS') || act.includes('ALERT'))
      return { icon: AlertTriangle, bg: '#FEF2F2', color: 'var(--color-brand-danger)', badge: '#FEF2F2', badgeText: 'var(--color-brand-danger)', label: 'Critical' };
    if (act.includes('PAYMENT') || act.includes('FINANCE'))
      return { icon: DollarSign, bg: '#ECFDF5', color: 'var(--color-brand-success)', badge: '#ECFDF5', badgeText: '#059669', label: 'Finance' };
    return { icon: Edit, bg: '#FEF3C7', color: '#D97706', badge: '#FEF3C7', badgeText: '#D97706', label: 'Update' };
  };

  const filteredLogs = logs.filter(l => filterAction === 'All' || l.action.toUpperCase().includes(filterAction.toUpperCase()));

  const totalLogs = logs.filter(l => {
    const d = new Date(l.createdAt);
    return (Date.now() - d.getTime()) < 86400000;
  }).length;
  const additions = logs.filter(l => l.action.toUpperCase().includes('ADD') || l.action.toUpperCase().includes('CREATE')).length;
  const deletions = logs.filter(l => l.action.toUpperCase().includes('DELETE') || l.action.toUpperCase().includes('REMOVE')).length;
  const criticals = logs.filter(l => l.action.toUpperCase().includes('FAIL') || l.action.toUpperCase().includes('SUSPICIOUS')).length;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2" style={{ color: 'var(--color-brand-dark)' }}>
            <ShieldCheck size={22} style={{ color: 'var(--color-brand-primary)' }} /> Audit Trail
          </h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--color-brand-muted)' }}>Complete activity and security log of your store</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => alert('Filter functionality coming soon.')} className="flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl cursor-pointer" style={{ border: '1px solid var(--color-brand-border)', color: 'var(--color-brand-primary)', background: '#fff' }}>
            <Filter size={15} /> Filter Logs
          </button>
          <button onClick={() => alert('Export CSV coming soon.')} className="flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl cursor-pointer" style={{ border: '1px solid var(--color-brand-border)', color: 'var(--color-brand-primary)', background: '#fff' }}>
            <Download size={15} /> Export CSV
          </button>
        </div>
      </div>

      {/* Error alert */}
      {fetchError && (
        <div className="text-sm p-3 rounded-xl font-medium" style={{ background: '#FEF2F2', color: 'var(--color-brand-danger)', border: '1px solid #FEE2E2' }}>
          {fetchError}
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Logs (24h)', value: totalLogs, icon: ShieldCheck, color: 'var(--color-brand-primary)', bg: 'var(--color-brand-primary-light)' },
          { label: 'Additions', value: additions, icon: Package, color: 'var(--color-brand-success)', bg: '#ECFDF5' },
          { label: 'Deletions', value: deletions, icon: AlertTriangle, color: 'var(--color-brand-danger)', bg: '#FEF2F2' },
          { label: 'Critical Alerts', value: criticals, icon: AlertTriangle, color: '#D97706', bg: '#FEF3C7' },
        ].map(({ label, value, icon: Icon, color, bg }) => (
          <div key={label} className="brand-card p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: bg }}>
                <Icon size={16} style={{ color }} />
              </div>
            </div>
            <p className="text-xs font-medium uppercase tracking-wider" style={{ color: '#94A3B8' }}>{label}</p>
            <p className="text-3xl font-bold mt-1" style={{ color }}>{value}</p>
          </div>
        ))}
      </div>

      {/* Filter Bar */}
      <div className="brand-card p-4 flex items-center gap-3 flex-wrap">
        {['All', 'LOGIN', 'STOCK', 'SALE', 'PAYMENT', 'FAIL'].map(f => (
          <button key={f} onClick={() => setFilterAction(f)} className="px-3 py-1.5 text-xs font-semibold rounded-xl cursor-pointer" style={{
            background: filterAction === f ? 'var(--color-brand-primary)' : '#F8F7FF',
            color: filterAction === f ? '#fff' : 'var(--color-brand-muted)',
            border: '1px solid var(--color-brand-border)',
          }}>
            {f === 'All' ? 'All Actions' : f.charAt(0) + f.slice(1).toLowerCase()}
          </button>
        ))}
        <span className="ml-auto text-xs" style={{ color: '#94A3B8' }}>{filteredLogs.length} events</span>
      </div>

      {/* Log Table */}
      {loading ? (
        <div className="brand-card p-10 text-center">
          <p className="text-sm animate-pulse" style={{ color: '#94A3B8' }}>Loading audit logs...</p>
        </div>
      ) : (
        <div className="brand-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[700px]">
              <thead style={{ background: '#F8F7FF' }}>
                <tr>
                  {['Timestamp', 'User / Role', 'Category', 'Resource ID', 'Change Summary', 'Details'].map(h => (
                    <th key={h} className="text-left px-5 py-3 text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--color-brand-muted)' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filteredLogs.map((log) => {
                  const s = getActionStyle(log.action);
                  const Icon = s.icon;
                  return (
                    <tr key={log._id} style={{ borderTop: '1px solid #F1F0FF' }}>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-1.5">
                          <Clock size={11} style={{ color: '#94A3B8' }} />
                          <span className="text-xs" style={{ color: 'var(--color-brand-muted)' }}>
                            {new Date(log.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        <p className="text-[10px] mt-0.5" style={{ color: '#94A3B8' }}>
                          {new Date(log.createdAt).toLocaleDateString()}
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold text-white" style={{ background: 'var(--color-brand-primary)' }}>
                            {(log.userId?.name || log.userId?.email || 'S')[0].toUpperCase()}
                          </div>
                          <div>
                            <p className="text-xs font-semibold" style={{ color: 'var(--color-brand-dark)' }}>{log.userId?.name || 'System'}</p>
                            <p className="text-[10px] capitalize" style={{ color: '#94A3B8' }}>{log.userId?.role || 'Service'}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <span className="flex items-center gap-1.5 text-[10px] font-bold px-2 py-1 rounded-full w-fit" style={{ background: s.badge, color: s.badgeText }}>
                          <Icon size={10} /> {s.label}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <span className="text-[10px] font-mono px-2 py-1 rounded-md" style={{ background: '#F1F5F9', color: '#475569' }}>
                          {log.details?.invoiceNumber || log.resource || log._id?.slice(-6) || 'N/A'}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <p className="text-xs font-medium" style={{ color: 'var(--color-brand-dark)' }}>
                          {log.action.replace(/_/g, ' ')}
                        </p>
                        <p className="text-[10px] mt-0.5" style={{ color: '#94A3B8' }}>
                          {log.details?.email || log.ipAddress || '—'}
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <button className="w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer" style={{ border: '1px solid var(--color-brand-border)', color: 'var(--color-brand-muted)' }}>
                          <Eye size={12} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {filteredLogs.length === 0 && (
                  <tr><td colSpan="6" className="py-10 text-center text-xs" style={{ color: '#94A3B8' }}>No log events found.</td></tr>
                )}
              </tbody>
            </table>
          </div>
          {/* Footer */}
          <div className="px-5 py-3 flex items-center justify-between" style={{ borderTop: '1px solid #F1F0FF' }}>
            <p className="text-[10px] font-medium" style={{ color: '#94A3B8' }}>
              Data Retention Policy: Logs are retained for 90 days • Last Sync: just now
            </p>
            <span className="text-[10px] font-bold px-2 py-1 rounded-full" style={{ background: '#ECFDF5', color: '#059669' }}>
              ● Synced
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
