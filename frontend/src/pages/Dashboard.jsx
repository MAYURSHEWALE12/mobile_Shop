import { useAuth } from '../context/AuthContext';
import { useApiFetch } from '../hooks/useApiFetch';
import KpiCard from '../components/KpiCard';
import StatusBadge from '../components/StatusBadge';
import EmptyState from '../components/EmptyState';
import { Monitor, Package, AlertCircle, Smartphone, TrendingUp, ShoppingCart, Receipt, CheckCircle } from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';

export default function Dashboard() {
  const { user } = useAuth();
  const { data, loading } = useApiFetch('/stores/dashboard');
  const isSuperAdmin = user?.role === 'super_admin';

  if (loading) return (
    <div className="flex items-center justify-center min-h-[400px]">
      <p className="text-sm font-medium animate-pulse" style={{ color: '#64748B' }}>Loading dashboard...</p>
    </div>
  );

  if (!data) return (
    <div className="flex items-center justify-center min-h-[400px]">
      <p className="text-sm font-medium" style={{ color: '#64748B' }}>Failed to load dashboard data.</p>
    </div>
  );

  const chartData = data.weeklyData && data.weeklyData.length > 0 ? data.weeklyData : [];
  const todaySalesRs = data.todaySales || 0;
  const todayPurchasesRs = data.todayPurchases || 0;
  const outstandingRs = data.outstandingPayments || 0;
  const availableStock = data.availableStock || data.totalInventory || 0;
  const todaySalesCount = data.todaySalesCount || 0;
  const todayPurchaseCount = data.todayPurchaseCount || 0;

  return (
    <div className="space-y-6">
      {isSuperAdmin ? (
        <>
          <div>
            <h1 className="text-2xl font-bold" style={{ color: 'var(--color-brand-dark)' }}>Admin Dashboard</h1>
            <p className="text-sm mt-1" style={{ color: 'var(--color-brand-muted)' }}>Platform-wide overview</p>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard label="Total Clients" value={data.totalClients || 0} icon={Package} color="#4338CA" bg="#EEF2FF" badge={`${data.activeClients || 0} active`} badgeColor="#10B981" />
            <KpiCard label="Active Clients" value={data.activeClients || 0} icon={Monitor} color="#10B981" bg="#ECFDF5" />
            <KpiCard label="Suspended" value={data.suspendedClients || 0} icon={AlertCircle} color="#EF4444" bg="#FEF2F2" isAlert={data.suspendedClients > 0} />
            <KpiCard label="Total Revenue" value={`₹${(data.monthlyRevenue || 0).toLocaleString()}`} icon={TrendingUp} color="#4338CA" bg="#EEF2FF" />
          </div>
          {data.recentClients?.length > 0 && (
            <div className="brand-card overflow-hidden">
              <div className="flex items-center justify-between px-6 py-4" style={{ borderBottom: '1px solid var(--color-brand-border)' }}>
                <h2 className="font-semibold text-sm" style={{ color: 'var(--color-brand-dark)' }}>Recent Client Accounts</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead style={{ background: '#F8F7FF' }}>
                    <tr>
                      {['Store Name', 'Owner', 'Plan', 'Status'].map(h => (
                        <th key={h} className="text-left px-6 py-3 text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--color-brand-muted)' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {data.recentClients.map((c, i) => (
                      <tr key={i} style={{ borderTop: '1px solid #F1F0FF' }}>
                        <td className="px-6 py-3.5 font-medium" style={{ color: 'var(--color-brand-dark)' }}>{c.businessName}</td>
                        <td className="px-6 py-3.5" style={{ color: 'var(--color-brand-muted)' }}>{c.ownerName}</td>
                        <td className="px-6 py-3.5 font-medium" style={{ color: 'var(--color-brand-dark)' }}>{c.subscriptionPlan?.name || '\u2014'}</td>
                        <td className="px-6 py-3.5"><StatusBadge status={c.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard
              label="Today's Sales"
              value={`₹${todaySalesRs.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`}
              icon={Receipt} color="#4338CA" bg="#EEF2FF"
              badge={`${todaySalesCount} invoice${todaySalesCount !== 1 ? 's' : ''} today`} badgeColor="#10B981"
            />
            <KpiCard
              label="Today's Purchases"
              value={`₹${todayPurchasesRs.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`}
              icon={ShoppingCart} color="#7C3AED" bg="#EDE9FE"
              badge={`${todayPurchaseCount} purchase${todayPurchaseCount !== 1 ? 's' : ''} today`} badgeColor="#7C3AED"
            />
            <KpiCard
              label="Outstanding Dues"
              value={`₹${outstandingRs.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`}
              icon={AlertCircle} color="#EF4444" bg="#FEF2F2"
              badge={outstandingRs > 0 ? 'Action Required' : 'All clear \u2713'} badgeColor={outstandingRs > 0 ? '#EF4444' : '#10B981'} isAlert={outstandingRs > 0}
            />
            <KpiCard
              label="Available Stock"
              value={`${availableStock} Units`} icon={Smartphone} color="#059669" bg="#ECFDF5"
              badge={`${data.lowStockCount || 0} low stock alerts`} badgeColor={data.lowStockCount > 0 ? '#F59E0B' : '#64748B'}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 brand-card p-6">
              <div className="flex items-center justify-between mb-1">
                <div>
                  <h3 className="font-semibold text-sm" style={{ color: 'var(--color-brand-dark)' }}>Sales &amp; Purchase Analytics</h3>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--color-brand-muted)' }}>Weekly performance overview (values in ₹ Lakhs)</p>
                </div>
                <div className="flex items-center gap-4 text-xs font-medium" style={{ color: 'var(--color-brand-muted)' }}>
                  <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full inline-block" style={{ background: '#4338CA' }} />Income</span>
                  <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full inline-block" style={{ background: '#C7D2FE' }} />Cost</span>
                </div>
              </div>
              <div className="h-52 mt-4">
                {chartData.length > 0 && chartData.some(d => d.sales > 0 || d.purchase > 0) ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                      <defs>
                        <linearGradient id="salesGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#4338CA" stopOpacity={0.15} /><stop offset="95%" stopColor="#4338CA" stopOpacity={0} /></linearGradient>
                        <linearGradient id="purchGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#C7D2FE" stopOpacity={0.2} /><stop offset="95%" stopColor="#C7D2FE" stopOpacity={0} /></linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F0FF" />
                      <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fill: '#94A3B8', fontSize: 11 }} />
                      <YAxis tickLine={false} axisLine={false} tick={{ fill: '#94A3B8', fontSize: 11 }} />
                      <Tooltip contentStyle={{ borderRadius: 10, border: '1px solid var(--color-brand-border)', fontSize: 12 }} formatter={(value, name) => [`₹${value}L`, name]} />
                      <Area type="monotone" dataKey="sales" stroke="#4338CA" strokeWidth={2.5} fill="url(#salesGrad)" name="Income" dot={false} />
                      <Area type="monotone" dataKey="purchase" stroke="#C7D2FE" strokeWidth={2} fill="url(#purchGrad)" name="Cost" dot={false} />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <EmptyState icon={TrendingUp} title="No sales data yet this week" description="Chart will populate as you record sales" />
                )}
              </div>
            </div>

            <div className="brand-card p-5">
              <div className="flex items-center gap-2 mb-4">
                <AlertCircle size={15} style={{ color: '#EF4444' }} />
                <h3 className="font-semibold text-sm" style={{ color: 'var(--color-brand-dark)' }}>Stock Alerts</h3>
                {data.stockAlerts?.length > 0 && (
                  <span className="ml-auto text-[10px] font-bold px-2 py-0.5 rounded-full" style={{ background: '#FEF2F2', color: '#DC2626' }}>{data.stockAlerts.length}</span>
                )}
              </div>
              <div className="space-y-2.5">
                {data.stockAlerts && data.stockAlerts.length > 0 ? (
                  data.stockAlerts.map((alert, idx) => (
                    <div key={idx} className="flex items-center justify-between p-2.5 rounded-xl" style={{ background: '#F8F7FF', border: '1px solid var(--color-brand-border)' }}>
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: alert.status === 'out_of_stock' ? '#FEF2F2' : '#FEF3C7' }}>
                          <Smartphone size={14} style={{ color: alert.status === 'out_of_stock' ? '#DC2626' : '#D97706' }} />
                        </div>
                        <div>
                          <p className="text-xs font-semibold" style={{ color: 'var(--color-brand-dark)' }}>{alert.name}</p>
                          <p className="text-[10px]" style={{ color: alert.status === 'out_of_stock' ? '#EF4444' : '#F59E0B' }}>
                            {alert.status === 'out_of_stock' ? '⚠ Out of Stock' : `⚠ ${alert.count} unit${alert.count !== 1 ? 's' : ''} left`}
                          </p>
                        </div>
                      </div>
                      <button className="text-xs font-semibold cursor-pointer" style={{ color: '#4338CA' }}>Reorder</button>
                    </div>
                  ))
                ) : (
                  <EmptyState icon={CheckCircle} title="All stock levels healthy" description="No alerts at this time" />
                )}
              </div>
            </div>
          </div>

          <div className="brand-card overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4" style={{ borderBottom: '1px solid var(--color-brand-border)' }}>
              <h3 className="font-semibold text-sm" style={{ color: 'var(--color-brand-dark)' }}>Today's Transactions</h3>
              <span className="text-xs" style={{ color: '#94A3B8' }}>{data.recentTransactions?.length || 0} invoices</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm min-w-[600px]">
                <thead style={{ background: '#F8F7FF' }}>
                  <tr>
                    {['Invoice #', 'Customer', 'Time', 'Amount', 'Status'].map(h => (
                      <th key={h} className="text-left px-6 py-3 text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--color-brand-muted)' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.recentTransactions && data.recentTransactions.length > 0 ? (
                    data.recentTransactions.map((tx, i) => (
                      <tr key={i} style={{ borderTop: '1px solid #F1F0FF' }}>
                        <td className="px-6 py-3.5 font-semibold text-xs" style={{ color: '#4338CA' }}>{tx.invoiceNumber}</td>
                        <td className="px-6 py-3.5 font-medium" style={{ color: 'var(--color-brand-dark)' }}>{tx.customerName || 'Walk-in Customer'}</td>
                        <td className="px-6 py-3.5 text-xs" style={{ color: 'var(--color-brand-muted)' }}>{new Date(tx.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</td>
                        <td className="px-6 py-3.5 font-semibold" style={{ color: 'var(--color-brand-dark)' }}>₹{(tx.totalAmount || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}</td>
                        <td className="px-6 py-3.5"><StatusBadge status={tx.paymentStatus || 'paid'} /></td>
                      </tr>
                    ))
                  ) : (
                    <tr><td colSpan={5}><EmptyState icon={Receipt} title="No transactions today yet" description="New invoices will appear here" /></td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
