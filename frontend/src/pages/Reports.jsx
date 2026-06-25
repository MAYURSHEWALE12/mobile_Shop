import { useState, useEffect } from 'react';
import api from '../api';
import { FileText, Download, BarChart3, Package, DollarSign, TrendingUp, Loader2, X, Printer } from 'lucide-react';
import { Skeleton } from '../components/Skeleton';
import { fmt } from '../utils/helpers';

// Compute ISO date range strings for each period
function getDateRange(period) {
  const now = new Date();
  const end = new Date(now);
  end.setHours(23, 59, 59, 999);

  const start = new Date(now);
  if (period === 'daily') {
    start.setHours(0, 0, 0, 0);
  } else if (period === 'weekly') {
    start.setDate(now.getDate() - 6);
    start.setHours(0, 0, 0, 0);
  } else if (period === 'monthly') {
    start.setDate(1);
    start.setHours(0, 0, 0, 0);
  } else if (period === 'yearly') {
    start.setMonth(0, 1);
    start.setHours(0, 0, 0, 0);
  }

  return {
    startDate: start.toISOString(),
    endDate: end.toISOString(),
    label: `${start.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: period === 'yearly' ? 'numeric' : undefined })} – ${end.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}`,
  };
}

// ── CSV helper ──────────────────────────────────────────────────────────────
function downloadCSV(filename, rows, headers) {
  const escape = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = [headers.map(escape).join(','), ...rows.map(r => headers.map(h => escape(r[h])).join(','))];
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
}

// ── Print PDF helper ─────────────────────────────────────────────────────────
function printReport(title, htmlContent) {
  const win = window.open('', '_blank', 'width=900,height=700');
  win.document.write(`
    <html><head><title>${title}</title>
    <style>
      body { font-family: Arial, sans-serif; padding: 32px; color: #1E1B4B; }
      h1 { font-size: 20px; margin-bottom: 4px; }
      p.sub { color: #64748B; font-size: 12px; margin-bottom: 24px; }
      table { width: 100%; border-collapse: collapse; font-size: 12px; }
      th { background: #F8F7FF; color: #64748B; text-align: left; padding: 8px 12px; border-bottom: 1px solid #E8E5FF; text-transform: uppercase; font-size: 10px; letter-spacing: .05em; }
      td { padding: 8px 12px; border-bottom: 1px solid #F1F0FF; }
      .badge { display:inline-block; padding: 2px 8px; border-radius: 999px; font-size: 10px; font-weight: 700; }
      @media print { body { padding: 16px; } }
    </style></head><body>${htmlContent}</body></html>
  `);
  win.document.close();
  win.focus();
  setTimeout(() => { win.print(); }, 600);
}

export default function Reports() {
  const [salesReport, setSalesReport]         = useState(null);
  const [inventoryReport, setInventoryReport] = useState(null);
  const [financialReport, setFinancialReport] = useState(null);
  const [period, setPeriod] = useState('monthly');
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [dateLabel, setDateLabel] = useState('');
  const [previewReport, setPreviewReport] = useState(null); // 'sales' | 'gst' | 'inventory' | null

  useEffect(() => {
    const ac = new AbortController();
    const { startDate, endDate, label } = getDateRange(period);
    setDateLabel(label);
    setLoading(true);
    setFetchError('');
    setSalesReport(null);
    setFinancialReport(null);
    // Inventory is not date-filtered (it's a current snapshot)
    Promise.all([
      api.get('/reports/sales',     { params: { startDate, endDate }, signal: ac.signal }).then(r => setSalesReport(r.data)).catch(() => setSalesReport(null)),
      api.get('/reports/inventory', { signal: ac.signal }).then(r => setInventoryReport(r.data)).catch((err) => {
        if (err.name !== 'CanceledError' && err.name !== 'AbortError') {
          setFetchError('Failed to load inventory report');
        }
        setInventoryReport(null);
      }),
      api.get('/reports/financial', { params: { startDate, endDate }, signal: ac.signal }).then(r => setFinancialReport(r.data)).catch(() => setFinancialReport(null)),
    ]).finally(() => setLoading(false));
    return () => ac.abort();
  }, [period]);

  // All amounts are RUPEES — no /100 needed anywhere
  const revenueRs    = financialReport?.revenue   || 0;  // Sale.totalAmount = rupees
  const expensesRs   = financialReport?.expenses  || 0;  // Expense.amount = rupees
  const profitRs     = revenueRs - expensesRs;
  const marginPct    = revenueRs > 0 ? ((profitRs / revenueRs) * 100).toFixed(2) : '0.00';
  const isProfitable = profitRs >= 0;

  // Sales report — rupees directly
  const grossSalesRs = salesReport?.totalRevenue || 0;
  const totalGSTRs   = salesReport?.totalGST     || 0;
  const txCount      = salesReport?.totalSales   || 0;

  // Inventory — counts only (no value in API)
  const invSummary   = inventoryReport?.summary || { total: 0, available: 0, sold: 0, damaged: 0 };
  // Calculate inventory value from available stock's sellingPrice if possible
  // API doesn't return totalValue — compute from available stock count as N/A
  const invValueNote = invSummary.available > 0 ? `${invSummary.available} units available` : 'No stock available';

  // Payment method breakdown — rupees directly
  const byMethod = salesReport?.byPaymentMethod || {};
  const methodEntries = Object.entries(byMethod).map(([method, rs]) => ({
    method: method.replace('_', ' '),
    amount: rs,   // already rupees
  })).sort((a, b) => b.amount - a.amount);

  const reportCards = [
    {
      id: 'sales',
      title: 'Sales Ledger',
      desc: 'Complete sales transaction log with GST breakdown',
      icon: FileText,
      color: 'var(--color-brand-primary)', bg: 'var(--color-brand-primary-light)',
    },
    {
      id: 'gst',
      title: 'Tax Report (GST)',
      desc: 'CGST / SGST / IGST summary for filing',
      icon: DollarSign,
      color: 'var(--color-brand-success)', bg: '#ECFDF5',
    },
    {
      id: 'inventory',
      title: 'Inventory Valuation',
      desc: 'Current stock status by brand and model',
      icon: Package,
      color: 'var(--color-brand-warning)', bg: '#FEF3C7',
    },
  ];

  // ── Action handlers ────────────────────────────────────────────────────────
  const handleExportCSV = (id) => {
    if (id === 'sales' || id === 'gst') {
      const sales = salesReport?.sales || [];
      if (!sales.length) { alert('No sales data for this period.'); return; }
      if (id === 'sales') {
        downloadCSV(`Sales_Ledger_${period}.csv`, sales.map(s => ({
          'Invoice #': s.invoiceNumber,
          'Customer':  s.customerName || 'Walk-in',
          'Date':      new Date(s.createdAt).toLocaleDateString('en-IN'),
          'Payment':   s.paymentMethod,
          'GST (₹)':   (s.gstAmount || 0).toFixed(2),
          'Total (₹)': (s.totalAmount || 0).toFixed(2),
          'Status':    s.paymentStatus,
        })), ['Invoice #','Customer','Date','Payment','GST (₹)','Total (₹)','Status']);
      } else {
        // GST report
        downloadCSV(`GST_Report_${period}.csv`, sales.map(s => ({
          'Invoice #':   s.invoiceNumber,
          'Customer':    s.customerName || 'Walk-in',
          'Date':        new Date(s.createdAt).toLocaleDateString('en-IN'),
          'Taxable (₹)': ((s.totalAmount || 0) - (s.gstAmount || 0)).toFixed(2),
          'CGST (₹)':    ((s.gstAmount || 0) / 2).toFixed(2),
          'SGST (₹)':    ((s.gstAmount || 0) / 2).toFixed(2),
          'Total GST':   (s.gstAmount || 0).toFixed(2),
        })), ['Invoice #','Customer','Date','Taxable (₹)','CGST (₹)','SGST (₹)','Total GST']);
      }
    } else if (id === 'inventory') {
      const s = invSummary;
      downloadCSV(`Inventory_${new Date().toISOString().split('T')[0]}.csv`,
        [{ 'Status': 'Total', Count: s.total }, { 'Status': 'Available', Count: s.available }, { 'Status': 'Sold', Count: s.sold }, { 'Status': 'Damaged', Count: s.damaged }],
        ['Status', 'Count']);
    }
  };

  const handleExportPDF = (id) => {
    if (id === 'sales' || id === 'gst') {
      const sales = salesReport?.sales || [];
      if (!sales.length) { alert('No sales data for this period.'); return; }
      const rows = sales.map((s, i) => `
        <tr>
          <td>${i + 1}</td>
          <td style="color:var(--color-brand-primary);font-weight:700">${s.invoiceNumber}</td>
          <td>${s.customerName || 'Walk-in'}</td>
          <td>${new Date(s.createdAt).toLocaleDateString('en-IN')}</td>
          ${id === 'gst'
            ? `<td>₹${(((s.totalAmount||0)-(s.gstAmount||0))).toFixed(2)}</td><td>₹${((s.gstAmount||0)/2).toFixed(2)}</td><td>₹${((s.gstAmount||0)/2).toFixed(2)}</td>`
            : `<td>${s.paymentMethod}</td>`
          }
          <td style="font-weight:700">₹${((s.totalAmount||0)).toFixed(2)}</td>
          <td><span class="badge" style="background:${s.paymentStatus==='paid'?'#ECFDF5':'#FEF3C7'};color:${s.paymentStatus==='paid'?'#059669':'#D97706'}">${s.paymentStatus}</span></td>
        </tr>`).join('');
      const thGST = id === 'gst' ? '<th>Taxable</th><th>CGST</th><th>SGST</th>' : '<th>Payment</th>';
      const title = id === 'sales' ? 'Sales Ledger' : 'GST Tax Report';
      printReport(title, `
        <h1>${title}</h1><p class="sub">Period: ${dateLabel} &nbsp;|&nbsp; ${sales.length} transactions</p>
        <table><thead><tr><th>#</th><th>Invoice #</th><th>Customer</th><th>Date</th>${thGST}<th>Total</th><th>Status</th></tr></thead><tbody>${rows}</tbody></table>`);
    } else if (id === 'inventory') {
      const s = invSummary;
      printReport('Inventory Valuation', `
        <h1>Inventory Valuation Report</h1><p class="sub">Current snapshot &nbsp;|&nbsp; ${dateLabel}</p>
        <table><thead><tr><th>Status</th><th>Units</th></tr></thead><tbody>
          <tr><td>Total Items</td><td style="font-weight:700">${s.total}</td></tr>
          <tr><td>Available</td><td style="color:#059669;font-weight:700">${s.available}</td></tr>
          <tr><td>Sold</td><td style="color:var(--color-brand-primary);font-weight:700">${s.sold}</td></tr>
          <tr><td>Damaged</td><td style="color:var(--color-brand-danger);font-weight:700">${s.damaged}</td></tr>
        </tbody></table>`);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--color-brand-dark)' }}>Reports &amp; Analytics</h1>
          <div className="flex items-center gap-2 mt-0.5">
            <p className="text-sm" style={{ color: 'var(--color-brand-muted)' }}>Generate financial, tax, and operational reports</p>
            {dateLabel && (
              <span className="text-xs font-semibold px-2.5 py-1 rounded-full" style={{ background: 'var(--color-brand-primary-light)', color: 'var(--color-brand-primary)' }}>
                {dateLabel}
              </span>
            )}
          </div>
        </div>
        <div className="flex gap-2">
          {['daily', 'weekly', 'monthly', 'yearly'].map(p => (
            <button
              key={p}
              onClick={() => { if (!loading) setPeriod(p); }}
              className="px-3 py-2 text-xs font-semibold rounded-xl cursor-pointer capitalize flex items-center gap-1.5"
              style={{
                background: period === p ? 'var(--color-brand-primary)' : '#fff',
                color: period === p ? '#fff' : 'var(--color-brand-muted)',
                border: '1px solid var(--color-brand-border)',
                opacity: loading && period !== p ? 0.5 : 1,
              }}
            >
              {loading && period === p && <Loader2 size={11} className="animate-spin" />}
              {p.charAt(0).toUpperCase() + p.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Error alert */}
      {fetchError && (
        <div className="text-sm p-3 rounded-xl font-medium" style={{ background: '#FEF2F2', color: 'var(--color-brand-danger)', border: '1px solid #FEE2E2' }}>
          {fetchError}
        </div>
      )}

      {/* KPI Cards — all real data */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">

        {/* Gross Sales */}
        <div className="brand-card p-5">
          <div className="flex items-start justify-between mb-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'var(--color-brand-primary-light)' }}>
              <BarChart3 size={18} style={{ color: 'var(--color-brand-primary)' }} />
            </div>
          </div>
          <p className="text-xs font-medium uppercase tracking-wider" style={{ color: '#94A3B8' }}>Gross Sales</p>
          {loading ? <Skeleton /> : (
            <>
              <p className="text-2xl font-bold mt-1" style={{ color: 'var(--color-brand-dark)' }}>{fmt(grossSalesRs)}</p>
              <p className="text-xs font-semibold mt-1" style={{ color: 'var(--color-brand-success)' }}>
                {txCount} transaction{txCount !== 1 ? 's' : ''}
              </p>
            </>
          )}
        </div>

        {/* Net Profit Margin */}
        <div className="brand-card p-5">
          <div className="flex items-start justify-between mb-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: '#ECFDF5' }}>
              <TrendingUp size={18} style={{ color: 'var(--color-brand-success)' }} />
            </div>
          </div>
          <p className="text-xs font-medium uppercase tracking-wider" style={{ color: '#94A3B8' }}>Net Profit Margin</p>
          {loading ? <Skeleton /> : (
            <>
              <p className="text-2xl font-bold mt-1" style={{ color: isProfitable ? '#059669' : 'var(--color-brand-danger)' }}>
                {isProfitable ? '' : '-'}{Math.abs(Number(marginPct))}%
              </p>
              <p className="text-xs font-semibold mt-1" style={{ color: isProfitable ? 'var(--color-brand-success)' : 'var(--color-brand-danger)' }}>
                {isProfitable ? 'Profitable' : 'Running at a loss'}
              </p>
            </>
          )}
        </div>

        {/* Total GST Collected */}
        <div className="brand-card p-5">
          <div className="flex items-start justify-between mb-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: '#FEF3C7' }}>
              <DollarSign size={18} style={{ color: '#D97706' }} />
            </div>
          </div>
          <p className="text-xs font-medium uppercase tracking-wider" style={{ color: '#94A3B8' }}>Total Tax Payable</p>
          {loading ? <Skeleton /> : (
            <>
              <p className="text-2xl font-bold mt-1" style={{ color: 'var(--color-brand-dark)' }}>{fmt(totalGSTRs)}</p>
              <p className="text-xs font-semibold mt-1" style={{ color: '#D97706' }}>GST collected from sales</p>
            </>
          )}
        </div>

        {/* Inventory Status */}
        <div className="brand-card p-5">
          <div className="flex items-start justify-between mb-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: '#F0FDF4' }}>
              <Package size={18} style={{ color: '#059669' }} />
            </div>
          </div>
          <p className="text-xs font-medium uppercase tracking-wider" style={{ color: '#94A3B8' }}>Inventory Units</p>
          {loading ? <Skeleton /> : (
            <>
              <p className="text-2xl font-bold mt-1" style={{ color: 'var(--color-brand-dark)' }}>{invSummary.total}</p>
              <p className="text-xs font-semibold mt-1" style={{ color: '#059669' }}>{invValueNote}</p>
            </>
          )}
        </div>
      </div>

      {/* Report Action Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {reportCards.map(r => {
          const Icon = r.icon;
          const isActive = previewReport === r.id;
          return (
            <div key={r.id} className="brand-card p-5" style={isActive ? { border: `1.5px solid ${r.color}` } : {}}>
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: r.bg }}>
                  <Icon size={18} style={{ color: r.color }} />
                </div>
                <div>
                  <h3 className="font-bold text-sm" style={{ color: 'var(--color-brand-dark)' }}>{r.title}</h3>
                </div>
              </div>
              <p className="text-xs mb-4" style={{ color: 'var(--color-brand-muted)' }}>{r.desc}</p>
              <div className="flex flex-wrap gap-2">
                {/* Preview */}
                <button
                  onClick={() => setPreviewReport(isActive ? null : r.id)}
                  className="px-3 py-1.5 text-xs font-semibold rounded-xl cursor-pointer flex items-center gap-1.5"
                  style={{ border: `1px solid ${r.color}44`, color: r.color, background: isActive ? r.color : r.bg }}
                >
                  <FileText size={11} style={{ color: isActive ? '#fff' : r.color }} />
                  <span style={{ color: isActive ? '#fff' : r.color }}>{isActive ? 'Close' : 'Preview'}</span>
                </button>
                {/* Export CSV */}
                <button
                  onClick={() => handleExportCSV(r.id)}
                  className="px-3 py-1.5 text-xs font-semibold rounded-xl cursor-pointer flex items-center gap-1.5"
                  style={{ border: '1px solid var(--color-brand-border)', color: 'var(--color-brand-muted)', background: '#fff' }}
                >
                  <Download size={11} /> Export CSV
                </button>
                {/* Export PDF */}
                <button
                  onClick={() => handleExportPDF(r.id)}
                  className="px-3 py-1.5 text-xs font-semibold rounded-xl cursor-pointer flex items-center gap-1.5"
                  style={{ border: '1px solid var(--color-brand-border)', color: 'var(--color-brand-muted)', background: '#fff' }}
                >
                  <Printer size={11} /> Export PDF
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* ── Inline Preview Panel ─────────────────────────────────────────── */}
      {previewReport && (
        <div className="brand-card overflow-hidden" style={{ border: '1.5px solid #C7D2FE' }}>
          <div className="flex items-center justify-between px-6 py-4" style={{ borderBottom: '1px solid var(--color-brand-border)', background: '#F8F7FF' }}>
            <div>
              <h3 className="font-bold text-sm" style={{ color: 'var(--color-brand-dark)' }}>
                {previewReport === 'sales' ? 'Sales Ledger Preview'
                  : previewReport === 'gst' ? 'GST Tax Report Preview'
                  : 'Inventory Status Preview'}
              </h3>
              <p className="text-xs mt-0.5" style={{ color: 'var(--color-brand-muted)' }}>{dateLabel}</p>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => handleExportCSV(previewReport)} className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl cursor-pointer" style={{ border: '1px solid var(--color-brand-border)', color: 'var(--color-brand-muted)' }}>
                <Download size={12} /> CSV
              </button>
              <button onClick={() => handleExportPDF(previewReport)} className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl cursor-pointer" style={{ border: '1px solid var(--color-brand-border)', color: 'var(--color-brand-muted)' }}>
                <Printer size={12} /> PDF
              </button>
              <button onClick={() => setPreviewReport(null)} className="p-1.5 rounded-xl cursor-pointer" style={{ color: '#94A3B8', border: '1px solid var(--color-brand-border)' }}>
                <X size={14} />
              </button>
            </div>
          </div>

          {/* SALES LEDGER preview */}
          {(previewReport === 'sales') && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm min-w-[640px]">
                <thead style={{ background: '#F8F7FF' }}>
                  <tr>
                    {['#','Invoice #','Customer','Date','Payment','GST','Total','Status'].map(h => (
                      <th key={h} className="text-left px-5 py-3 text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--color-brand-muted)' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {salesReport?.sales?.length > 0 ? salesReport.sales.map((s, i) => (
                    <tr key={i} style={{ borderTop: '1px solid #F1F0FF' }}>
                      <td className="px-5 py-3 text-xs" style={{ color: '#94A3B8' }}>{i+1}</td>
                      <td className="px-5 py-3 text-xs font-bold" style={{ color: 'var(--color-brand-primary)' }}>{s.invoiceNumber}</td>
                      <td className="px-5 py-3 text-xs" style={{ color: 'var(--color-brand-dark)' }}>{s.customerName || 'Walk-in'}</td>
                      <td className="px-5 py-3 text-xs" style={{ color: 'var(--color-brand-muted)' }}>{new Date(s.createdAt).toLocaleDateString('en-IN')}</td>
                      <td className="px-5 py-3 text-xs capitalize" style={{ color: 'var(--color-brand-muted)' }}>{s.paymentMethod?.replace('_',' ')}</td>
                      <td className="px-5 py-3 text-xs" style={{ color: '#D97706' }}>{fmt(s.gstAmount)}</td>
                      <td className="px-5 py-3 text-xs font-bold" style={{ color: 'var(--color-brand-dark)' }}>{fmt(s.totalAmount)}</td>
                      <td className="px-5 py-3">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full capitalize" style={{ background: s.paymentStatus==='paid'?'#ECFDF5':'#FEF3C7', color: s.paymentStatus==='paid'?'#059669':'#D97706' }}>{s.paymentStatus}</span>
                      </td>
                    </tr>
                  )) : (
                    <tr><td colSpan={8} className="px-5 py-8 text-center text-xs" style={{ color: '#94A3B8' }}>No sales in this period.</td></tr>
                  )}
                </tbody>
              </table>
              {salesReport?.sales?.length > 0 && (
                <div className="px-5 py-3 flex justify-between text-xs font-semibold" style={{ borderTop: '1px solid var(--color-brand-border)', background: '#F8F7FF' }}>
                  <span style={{ color: 'var(--color-brand-muted)' }}>{salesReport.sales.length} records &nbsp;|&nbsp; GST Total: <span style={{ color: '#D97706' }}>{fmt(totalGSTRs)}</span></span>
                  <span style={{ color: 'var(--color-brand-primary)' }}>Grand Total: {fmt(grossSalesRs)}</span>
                </div>
              )}
            </div>
          )}

          {/* GST REPORT preview */}
          {previewReport === 'gst' && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm min-w-[620px]">
                <thead style={{ background: '#F8F7FF' }}>
                  <tr>
                    {['#','Invoice #','Customer','Date','Taxable Amt','CGST (9%)','SGST (9%)','Total GST'].map(h => (
                      <th key={h} className="text-left px-5 py-3 text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--color-brand-muted)' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {salesReport?.sales?.length > 0 ? salesReport.sales.map((s, i) => {
                    const taxable = (s.totalAmount||0) - (s.gstAmount||0);
                    const half = (s.gstAmount||0) / 2;
                    return (
                      <tr key={i} style={{ borderTop: '1px solid #F1F0FF' }}>
                        <td className="px-5 py-3 text-xs" style={{ color: '#94A3B8' }}>{i+1}</td>
                        <td className="px-5 py-3 text-xs font-bold" style={{ color: 'var(--color-brand-success)' }}>{s.invoiceNumber}</td>
                        <td className="px-5 py-3 text-xs" style={{ color: 'var(--color-brand-dark)' }}>{s.customerName || 'Walk-in'}</td>
                        <td className="px-5 py-3 text-xs" style={{ color: 'var(--color-brand-muted)' }}>{new Date(s.createdAt).toLocaleDateString('en-IN')}</td>
                        <td className="px-5 py-3 text-xs" style={{ color: 'var(--color-brand-dark)' }}>{fmt(taxable)}</td>
                        <td className="px-5 py-3 text-xs" style={{ color: '#D97706' }}>{fmt(half)}</td>
                        <td className="px-5 py-3 text-xs" style={{ color: '#D97706' }}>{fmt(half)}</td>
                        <td className="px-5 py-3 text-xs font-bold" style={{ color: '#D97706' }}>{fmt(s.gstAmount)}</td>
                      </tr>
                    );
                  }) : (
                    <tr><td colSpan={8} className="px-5 py-8 text-center text-xs" style={{ color: '#94A3B8' }}>No GST data for this period.</td></tr>
                  )}
                </tbody>
              </table>
              {salesReport?.sales?.length > 0 && (
                <div className="px-5 py-3 flex justify-end text-xs font-semibold" style={{ borderTop: '1px solid var(--color-brand-border)', background: '#F8F7FF' }}>
                  <span style={{ color: '#D97706' }}>Total GST Collected: {fmt(totalGSTRs)}</span>
                </div>
              )}
            </div>
          )}

          {/* INVENTORY preview */}
          {previewReport === 'inventory' && (
            <div className="p-6">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                {[{ label:'Total Items',color:'var(--color-brand-dark)',bg:'#F1F5F9',val:invSummary.total},
                  { label:'Available', color:'#059669',bg:'#ECFDF5',val:invSummary.available},
                  { label:'Sold',      color:'var(--color-brand-primary)',bg:'var(--color-brand-primary-light)',val:invSummary.sold},
                  { label:'Damaged',   color:'var(--color-brand-danger)',bg:'#FEF2F2',val:invSummary.damaged}]
                  .map(({label,color,bg,val}) => (
                  <div key={label} className="p-4 rounded-xl text-center" style={{ background: bg }}>
                    <p className="text-xs font-semibold uppercase tracking-wider mb-1" style={{ color: '#94A3B8' }}>{label}</p>
                    <p className="text-3xl font-black" style={{ color }}>{val}</p>
                  </div>
                ))}
              </div>
              {inventoryReport?.fastMoving !== undefined && (
                <p className="text-xs font-semibold" style={{ color: 'var(--color-brand-muted)' }}>
                  Fast moving (last 30 days): <span style={{ color: '#7C3AED', fontWeight: 700 }}>{inventoryReport.fastMoving} units</span>
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {/* Financial Summary + Inventory Summary side by side */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

        {/* Financial Summary */}
        <div className="brand-card p-5">
          <h3 className="font-semibold text-sm mb-4" style={{ color: 'var(--color-brand-dark)' }}>Financial Summary</h3>
          {loading ? (
            <div className="space-y-3">{[1,2,3].map(i => <Skeleton key={i} />)}</div>
          ) : (
            <div className="space-y-3 text-sm">
              {/* Revenue from Sale.totalAmount → paise → /100 */}
              <SummaryRow label="Revenue (Sales)"   value={fmt(revenueRs)}   color="var(--color-brand-success)" bg="#ECFDF5" />
              {/* Expenses from Expense.amount → rupees directly */}
              <SummaryRow label="Operating Expenses" value={fmt(expensesRs)} color="var(--color-brand-danger)" bg="#FEF2F2" />
              {/* Net profit */}
              <div style={{ borderTop: '1px solid var(--color-brand-border)' }} className="pt-3">
                <SummaryRow
                  label="Net Profit"
                  value={`${isProfitable ? '+' : '-'}${fmt(Math.abs(profitRs))}`}
                  color={isProfitable ? '#059669' : 'var(--color-brand-danger)'}
                  bg={isProfitable ? '#ECFDF5' : '#FEF2F2'}
                  bold
                />
              </div>
              {/* Margin */}
              <div className="mt-2 p-3 rounded-xl flex items-center justify-between" style={{ background: '#F8F7FF', border: '1px solid var(--color-brand-border)' }}>
                <span className="text-xs font-medium" style={{ color: 'var(--color-brand-muted)' }}>Margin</span>
                <span className="text-sm font-bold" style={{ color: isProfitable ? '#059669' : 'var(--color-brand-danger)' }}>
                  {isProfitable ? '' : '-'}{Math.abs(Number(marginPct))}%
                </span>
              </div>
              {/* GST */}
              <div className="p-3 rounded-xl flex items-center justify-between" style={{ background: '#F8F7FF', border: '1px solid var(--color-brand-border)' }}>
                <span className="text-xs font-medium" style={{ color: 'var(--color-brand-muted)' }}>GST Collected</span>
                <span className="text-sm font-bold" style={{ color: '#D97706' }}>{fmt(totalGSTRs)}</span>
              </div>
            </div>
          )}
        </div>

        {/* Inventory Summary */}
        <div className="brand-card p-5">
          <h3 className="font-semibold text-sm mb-4" style={{ color: 'var(--color-brand-dark)' }}>Inventory Summary</h3>
          {loading ? (
            <div className="space-y-3">{[1,2,3,4].map(i => <Skeleton key={i} />)}</div>
          ) : (
            <div className="space-y-3 text-sm">
              {[
                { label: 'Total Items',    value: invSummary.total,     color: 'var(--color-brand-dark)', bg: '#F1F5F9' },
                { label: 'Available',      value: invSummary.available,  color: '#059669', bg: '#ECFDF5' },
                { label: 'Sold',           value: invSummary.sold,       color: 'var(--color-brand-primary)', bg: 'var(--color-brand-primary-light)' },
                { label: 'Damaged',        value: invSummary.damaged,    color: 'var(--color-brand-danger)', bg: '#FEF2F2' },
              ].map(({ label, value, color, bg }) => (
                <div key={label} className="flex justify-between items-center p-3 rounded-xl" style={{ background: bg }}>
                  <span className="font-medium text-xs" style={{ color: 'var(--color-brand-muted)' }}>{label}</span>
                  <span className="font-bold text-sm" style={{ color }}>{value}</span>
                </div>
              ))}
              {/* Fast moving */}
              {inventoryReport?.fastMoving !== undefined && (
                <div className="flex justify-between items-center p-3 rounded-xl" style={{ background: '#EDE9FE' }}>
                  <span className="font-medium text-xs" style={{ color: 'var(--color-brand-muted)' }}>Fast Moving (30d)</span>
                  <span className="font-bold text-sm" style={{ color: '#7C3AED' }}>{inventoryReport.fastMoving}</span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Payment Method Breakdown */}
      {methodEntries.length > 0 && (
        <div className="brand-card p-5">
          <h3 className="font-semibold text-sm mb-4" style={{ color: 'var(--color-brand-dark)' }}>Sales by Payment Method</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {methodEntries.map(({ method, amount }) => (
              <div key={method} className="p-4 rounded-xl text-center" style={{ background: '#F8F7FF', border: '1px solid var(--color-brand-border)' }}>
                <p className="text-[10px] font-semibold uppercase tracking-wider mb-1 capitalize" style={{ color: '#94A3B8' }}>{method}</p>
                <p className="text-lg font-bold" style={{ color: 'var(--color-brand-primary)' }}>{fmt(amount)}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent Sales Log */}
      {salesReport?.sales?.length > 0 && (
        <div className="brand-card overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4" style={{ borderBottom: '1px solid var(--color-brand-border)' }}>
            <h3 className="font-semibold text-sm" style={{ color: 'var(--color-brand-dark)' }}>Recent Sales Ledger</h3>
            <span className="text-xs" style={{ color: '#94A3B8' }}>Last {Math.min(salesReport.sales.length, 100)} entries</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[600px]">
              <thead style={{ background: '#F8F7FF' }}>
                <tr>
                  {['Invoice #', 'Customer', 'Date', 'GST', 'Total', 'Status'].map(h => (
                    <th key={h} className="text-left px-6 py-3 text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--color-brand-muted)' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {salesReport.sales.map((sale, i) => (
                  <tr key={i} style={{ borderTop: '1px solid #F1F0FF' }}>
                    <td className="px-6 py-3.5 font-semibold text-xs" style={{ color: 'var(--color-brand-primary)' }}>{sale.invoiceNumber}</td>
                    <td className="px-6 py-3.5 font-medium text-xs" style={{ color: 'var(--color-brand-dark)' }}>{sale.customerName || 'Walk-in'}</td>
                    <td className="px-6 py-3.5 text-xs" style={{ color: 'var(--color-brand-muted)' }}>
                      {new Date(sale.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                    </td>
                    <td className="px-6 py-3.5 text-xs" style={{ color: '#D97706' }}>
                      {fmt(sale.gstAmount || 0)}
                    </td>
                    <td className="px-6 py-3.5 font-semibold text-xs" style={{ color: 'var(--color-brand-dark)' }}>
                      {fmt(sale.totalAmount)}
                    </td>
                    <td className="px-6 py-3.5">
                      <span className="text-[10px] font-bold px-2.5 py-1 rounded-full capitalize" style={{
                        background: sale.paymentStatus === 'paid' || sale.paymentStatus === 'completed' ? '#ECFDF5' : '#FEF3C7',
                        color: sale.paymentStatus === 'paid' || sale.paymentStatus === 'completed' ? '#059669' : '#D97706',
                      }}>
                        {sale.paymentStatus}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

// Summary row helper
function SummaryRow({ label, value, color, bg, bold }) {
  return (
    <div className="flex justify-between items-center">
      <span className="font-medium text-xs" style={{ color: 'var(--color-brand-muted)' }}>{label}</span>
      <span className={`text-sm px-2.5 py-1 rounded-full ${bold ? 'font-extrabold' : 'font-bold'}`} style={{ color, background: bg }}>
        {value}
      </span>
    </div>
  );
}
