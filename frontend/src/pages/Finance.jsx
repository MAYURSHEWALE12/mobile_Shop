import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import api from '../api';
import { Plus, TrendingUp, TrendingDown, DollarSign, BarChart3, Download, Calendar, ArrowUpRight, ArrowDownRight, X, ChevronLeft, ChevronRight } from 'lucide-react';
import { fmt } from '../utils/helpers';

const P = '#4338CA';

function CustomDatePicker({ value, onChange }) {
  const [isOpen, setIsOpen] = useState(false);
  const [viewDate, setViewDate] = useState(() => (value ? new Date(value) : new Date()));

  useEffect(() => { if (value) setViewDate(new Date(value)); }, [value]);

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayIndex = new Date(year, month, 1).getDay();
  const monthNames = ["January","February","March","April","May","June","July","August","September","October","November","December"];
  const dayNames = ["Su","Mo","Tu","We","Th","Fr","Sa"];

  const handlePrevMonth = () => setViewDate(new Date(year, month - 1, 1));
  const handleNextMonth = () => setViewDate(new Date(year, month + 1, 1));

  const handleSelectDay = (day) => {
    const selected = new Date(year, month, day);
    const offset = selected.getTimezoneOffset();
    const formatted = new Date(selected.getTime() - (offset*60*1000)).toISOString().split('T')[0];
    onChange(formatted);
    setIsOpen(false);
  };

  useEffect(() => {
    if (!isOpen) return;
    const click = () => setIsOpen(false);
    window.addEventListener('click', click);
    return () => window.removeEventListener('click', click);
  }, [isOpen]);

  const days = [];
  for (let i = 0; i < firstDayIndex; i++) { days.push(<div key={`empty-${i}`} className="w-8 h-8" />); }
  for (let d = 1; d <= daysInMonth; d++) {
    const valDate = new Date(value);
    const isSelected = value && valDate.getDate() === d && valDate.getMonth() === month && valDate.getFullYear() === year;
    days.push(
      <button key={`day-${d}`} type="button" onClick={() => handleSelectDay(d)}
        className="w-8 h-8 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-center hover:bg-indigo-50"
        style={{ background: isSelected ? P : 'transparent', color: isSelected ? '#fff' : 'var(--color-brand-dark)' }}>
        {d}
      </button>
    );
  }

  const formattedDisplay = value
    ? new Date(value).toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric' })
    : 'Select Date';

  return (
    <div className="relative w-full" onClick={e => e.stopPropagation()}>
      <button type="button" onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between px-3 py-2 text-sm rounded-xl bg-white border text-left cursor-pointer transition-all focus:outline-none focus:ring-2 focus:ring-indigo-200"
        style={{ borderColor: '#E2E8F0', color: 'var(--color-brand-dark)', minHeight: '38px' }}>
        <span>{formattedDisplay}</span>
        <Calendar size={14} className="text-slate-400 shrink-0 ml-1" />
      </button>
      {isOpen && (
        <div className="absolute z-50 mt-1.5 p-3.5 bg-white border rounded-2xl shadow-xl min-w-[260px] left-1/2 -translate-x-1/2 sm:translate-x-0 sm:left-auto sm:right-0" style={{ borderColor: 'var(--color-brand-border)' }}>
          <div className="flex items-center justify-between mb-3.5">
            <button type="button" onClick={handlePrevMonth} className="p-1 hover:bg-slate-100 rounded-lg cursor-pointer text-slate-500"><ChevronLeft size={16} /></button>
            <span className="text-xs font-bold" style={{ color: 'var(--color-brand-dark)' }}>{monthNames[month]} {year}</span>
            <button type="button" onClick={handleNextMonth} className="p-1 hover:bg-slate-100 rounded-lg cursor-pointer text-slate-500"><ChevronRight size={16} /></button>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center mb-1">
            {dayNames.map(d => (<span key={d} className="text-[10px] font-bold uppercase tracking-wider text-slate-400 w-8 h-8 flex items-center justify-center">{d}</span>))}
          </div>
          <div className="grid grid-cols-7 gap-1">{days}</div>
        </div>
      )}
    </div>
  );
}

export default function Finance() {
  const [cashflow, setCashflow] = useState(null);
  const [expenses, setExpenses] = useState([]);
  const [expenseTotal, setExpenseTotal] = useState(0);
  const [showExpense, setShowExpense] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [expenseForm, setExpenseForm] = useState({ category: 'misc', amount: '', description: '', paymentMethod: 'cash' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [dateRange, setDateRange] = useState({ startDate: '', endDate: '' });
  const [dateLabel, setDateLabel] = useState('All time');
  const dateRef = useRef();
  const abortRef = useRef(null);

  const fetchData = useCallback((params = {}) => {
    if (abortRef.current) abortRef.current.abort();
    const c1 = new AbortController();
    const c2 = new AbortController();
    abortRef.current = c1;
    api.get('/finance/cashflow', { params, signal: c1.signal }).then(({ data }) => setCashflow(data)).catch(() => {});
    api.get('/finance/expenses', { params, signal: c2.signal }).then(({ data }) => { setExpenses(data.items || []); setExpenseTotal(data.total || 0); }).catch(() => {});
  }, []);

  useEffect(() => { fetchData(); return () => { if (abortRef.current) abortRef.current.abort(); }; }, [fetchData]);

  const applyDateRange = () => {
    const { startDate, endDate } = dateRange;
    if (!startDate || !endDate) return;
    const s = new Date(startDate);
    const e = new Date(endDate); e.setHours(23,59,59,999);
    setDateLabel(`${s.toLocaleDateString('en-IN', { day:'2-digit', month:'short' })} \u2013 ${e.toLocaleDateString('en-IN', { day:'2-digit', month:'short', year:'numeric' })}`);
    fetchData({ startDate: s.toISOString(), endDate: e.toISOString() });
    setShowDatePicker(false);
  };

  const clearDateRange = () => {
    setDateRange({ startDate: '', endDate: '' });
    setDateLabel('All time');
    fetchData();
    setShowDatePicker(false);
  };

  const handleAddExpense = async (e) => {
    e.preventDefault();
    if (!expenseForm.amount || Number(expenseForm.amount) <= 0) {
      setError('Please enter a valid amount.'); return;
    }
    setSaving(true); setError('');
    try {
      await api.post('/finance/expense', {
        category: expenseForm.category, amount: Number(expenseForm.amount),
        description: expenseForm.description, paymentMethod: expenseForm.paymentMethod,
      });
      setShowExpense(false);
      setExpenseForm({ category: 'misc', amount: '', description: '', paymentMethod: 'cash' });
      fetchData();
    } catch (err) { setError(err.response?.data?.message || 'Failed to save expense.'); }
    finally { setSaving(false); }
  };

  const totalSalesRs = cashflow?.totalSales || 0;
  const totalPurchasesRs = cashflow?.totalPurchases || 0;
  const totalExpensesRs = cashflow?.totalExpenses || 0;
  const profitRs = totalSalesRs - totalPurchasesRs - totalExpensesRs;
  const marginPct = totalSalesRs > 0 ? ((profitRs / totalSalesRs) * 100).toFixed(1) : '0.0';
  const isProfitable = profitRs >= 0;

  const handleExportCSV = () => {
    if (!expenses.length) { alert('No expenses to export.'); return; }
    const escape = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const headers = ['Date', 'Reference', 'Category', 'Description', 'Payment Method', 'Amount (₹)'];
    const rows = expenses.map(e => [
      new Date(e.expenseDate || e.createdAt).toLocaleDateString('en-IN'),
      `EXP-${e._id?.slice(-5)?.toUpperCase()}`,
      e.category, e.description || '', e.paymentMethod?.replace('_', ' '), e.amount,
    ]);
    const csv = [headers, ...rows].map(r => r.map(escape).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `Finance_Expenses_${dateLabel.replace(/\s/g, '_')}.csv`;
    document.body.appendChild(a); a.click(); a.remove();
    URL.revokeObjectURL(url);
  };

  const categoryStyle = (cat) => {
    const map = {
      rent:           { bg: '#EEF2FF', color: P,        label: 'Rent' },
      salaries:       { bg: '#ECFDF5', color: '#059669', label: 'Salaries' },
      utilities:      { bg: '#FEF3C7', color: '#D97706', label: 'Utilities' },
      stock_purchase: { bg: '#EDE9FE', color: '#7C3AED', label: 'Stock' },
      misc:           { bg: '#F1F5F9', color: '#64748B', label: 'Misc' },
    };
    return map[cat] || map.misc;
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--color-brand-dark)' }}>Finance &amp; Cash Flow</h1>
          <div className="flex items-center gap-2 mt-0.5">
            <p className="text-sm" style={{ color: 'var(--color-brand-muted)' }}>Monitor revenue, expenses, and profitability</p>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full" style={{ background: '#EEF2FF', color: P }}>{dateLabel}</span>
          </div>
        </div>
        <div className="flex gap-2 relative" ref={dateRef}>
          <button onClick={() => setShowDatePicker(!showDatePicker)} className="flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl cursor-pointer" style={{ border: '1px solid var(--color-brand-border)', color: P, background: showDatePicker ? '#EEF2FF' : '#fff' }}>
            <Calendar size={15} /> Date Range
          </button>
          <button onClick={handleExportCSV} className="flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl cursor-pointer" style={{ border: '1px solid var(--color-brand-border)', color: P, background: '#fff' }}>
            <Download size={15} /> Export Report
          </button>

          {showDatePicker && (
            <div className="absolute top-12 right-0 z-50 brand-card p-5 min-w-[280px] shadow-xl" style={{ border: '1.5px solid #C7D2FE' }}>
              <div className="flex items-center justify-between mb-4">
                <span className="text-sm font-bold" style={{ color: 'var(--color-brand-dark)' }}>Select Date Range</span>
                <button onClick={() => setShowDatePicker(false)} className="cursor-pointer" style={{ color: '#94A3B8' }}><X size={14} /></button>
              </div>
              <div className="space-y-3">
                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1" style={{ color: '#94A3B8' }}>From</label>
                  <CustomDatePicker value={dateRange.startDate} onChange={val => setDateRange({ ...dateRange, startDate: val })} />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1" style={{ color: '#94A3B8' }}>To</label>
                  <CustomDatePicker value={dateRange.endDate} onChange={val => setDateRange({ ...dateRange, endDate: val })} />
                </div>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  {[
                    { label: 'Today',     fn: () => { const d=new Date().toISOString().split('T')[0]; setDateRange({startDate:d,endDate:d}); } },
                    { label: 'This Week', fn: () => { const e=new Date(); const s=new Date(); s.setDate(e.getDate()-6); setDateRange({startDate:s.toISOString().split('T')[0],endDate:e.toISOString().split('T')[0]}); } },
                    { label: 'This Month',fn: () => { const now=new Date(); const s=new Date(now.getFullYear(),now.getMonth(),1); setDateRange({startDate:s.toISOString().split('T')[0],endDate:now.toISOString().split('T')[0]}); } },
                    { label: 'This Year', fn: () => { const now=new Date(); const s=new Date(now.getFullYear(),0,1); setDateRange({startDate:s.toISOString().split('T')[0],endDate:now.toISOString().split('T')[0]}); } },
                  ].map(({ label, fn }) => (
                    <button key={label} onClick={fn} className="px-2 py-1.5 text-xs font-semibold rounded-lg cursor-pointer" style={{ border: '1px solid var(--color-brand-border)', color: 'var(--color-brand-muted)' }}>{label}</button>
                  ))}
                </div>
                <div className="flex gap-2 pt-1">
                  <button onClick={applyDateRange} className="flex-1 py-2 text-white text-xs font-bold rounded-xl cursor-pointer" style={{ background: P }}>Apply</button>
                  <button onClick={clearDateRange} className="flex-1 py-2 text-xs font-semibold rounded-xl cursor-pointer" style={{ border: '1px solid var(--color-brand-border)', color: 'var(--color-brand-muted)' }}>Clear</button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="brand-card p-5" style={{
          background: isProfitable ? 'linear-gradient(135deg, #4338CA 0%, #6366F1 100%)' : 'linear-gradient(135deg, #DC2626 0%, #EF4444 100%)',
          border: 'none',
        }}>
          <div className="flex items-center gap-2 mb-3">
            <BarChart3 size={16} className="text-white opacity-80" />
            <span className="text-xs font-semibold text-white opacity-80 uppercase tracking-wider">Net Profit Margin</span>
          </div>
          <p className="text-4xl font-black text-white">{isProfitable ? '' : '-'}{Math.abs(Number(marginPct))}%</p>
          <p className="text-xs text-white opacity-60 mt-1 flex items-center gap-1">
            {isProfitable ? <><ArrowUpRight size={12} /> Profitable</> : <><ArrowDownRight size={12} /> Running at a loss</>}
          </p>
        </div>

        <div className="brand-card p-5">
          <div className="flex items-center gap-2 mb-3">
            <TrendingUp size={16} style={{ color: '#10B981' }} />
            <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: '#94A3B8' }}>Total Revenue</span>
          </div>
          <p className="text-2xl font-bold" style={{ color: 'var(--color-brand-dark)' }}>{fmt(totalSalesRs)}</p>
          <p className="text-xs font-semibold mt-1" style={{ color: '#10B981' }}>All completed sales</p>
        </div>

        <div className="brand-card p-5">
          <div className="flex items-center gap-2 mb-3">
            <TrendingDown size={16} style={{ color: '#F59E0B' }} />
            <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: '#94A3B8' }}>Inventory Cost</span>
          </div>
          <p className="text-2xl font-bold" style={{ color: 'var(--color-brand-dark)' }}>{fmt(totalPurchasesRs)}</p>
          <p className="text-xs font-semibold mt-1" style={{ color: '#F59E0B' }}>Total purchase expenditure</p>
        </div>

        <div className="brand-card p-5">
          <div className="flex items-center gap-2 mb-3">
            <DollarSign size={16} style={{ color: '#EF4444' }} />
            <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: '#94A3B8' }}>Operating Expenses</span>
          </div>
          <p className="text-2xl font-bold" style={{ color: 'var(--color-brand-dark)' }}>{fmt(totalExpensesRs)}</p>
          <p className="text-xs font-semibold mt-1" style={{ color: '#EF4444' }}>{expenses.length} expense{expenses.length !== 1 ? 's' : ''} logged</p>
        </div>
      </div>

      <div className="brand-card p-5 flex flex-wrap items-center gap-6">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: '#94A3B8' }}>Net Profit / Loss</p>
          <p className="text-2xl font-bold mt-0.5" style={{ color: isProfitable ? '#059669' : '#DC2626' }}>
            {isProfitable ? '+' : '-'}{fmt(profitRs)}
          </p>
        </div>
        <div className="h-10 w-px" style={{ background: 'var(--color-brand-border)' }} />
        <div className="flex gap-6 text-sm flex-wrap">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: '#94A3B8' }}>Revenue</p>
            <p className="font-bold mt-0.5" style={{ color: '#10B981' }}>+{fmt(totalSalesRs)}</p>
          </div>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: '#94A3B8' }}>Stock Cost</p>
            <p className="font-bold mt-0.5" style={{ color: '#F59E0B' }}>-{fmt(totalPurchasesRs)}</p>
          </div>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: '#94A3B8' }}>Expenses</p>
            <p className="font-bold mt-0.5" style={{ color: '#EF4444' }}>-{fmt(totalExpensesRs)}</p>
          </div>
        </div>
      </div>

      <div className="brand-card p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="font-semibold text-sm" style={{ color: 'var(--color-brand-dark)' }}>Log New Expense</h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--color-brand-muted)' }}>Record rent, salaries, utilities and other costs</p>
          </div>
          <button onClick={() => { setShowExpense(!showExpense); setError(''); }} className="flex items-center gap-2 px-4 py-2 text-white text-xs font-bold rounded-xl cursor-pointer" style={{ background: P }}>
            <Plus size={14} /> {showExpense ? 'Cancel' : 'Add Expense'}
          </button>
        </div>

        {showExpense && (
          <form onSubmit={handleAddExpense} className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-4" style={{ borderTop: '1px solid var(--color-brand-border)' }}>
            {error && <div className="col-span-4 text-xs font-semibold p-3 rounded-xl" style={{ background: '#FEF2F2', color: '#DC2626', border: '1px solid #FEE2E2' }}>{error}</div>}

            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1.5" style={{ color: '#94A3B8' }}>Category</label>
              <select value={expenseForm.category} onChange={e => setExpenseForm({ ...expenseForm, category: e.target.value })}
                className="w-full px-3 py-2.5 text-sm rounded-xl focus:outline-none" style={{ border: '1px solid #E2E8F0' }}>
                <option value="rent">Rent</option>
                <option value="salaries">Salaries</option>
                <option value="utilities">Utilities</option>
                <option value="stock_purchase">Stock Purchase</option>
                <option value="misc">Misc</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1.5" style={{ color: '#94A3B8' }}>Amount (₹)</label>
              <input type="number" min="1" placeholder="0" value={expenseForm.amount} onChange={e => setExpenseForm({ ...expenseForm, amount: e.target.value })}
                className="w-full px-3 py-2.5 text-sm rounded-xl focus:outline-none" style={{ border: '1px solid #E2E8F0' }} required aria-label="Amount" />
            </div>
            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1.5" style={{ color: '#94A3B8' }}>Description</label>
              <input placeholder="e.g. Monthly rent..." value={expenseForm.description} onChange={e => setExpenseForm({ ...expenseForm, description: e.target.value })}
                className="w-full px-3 py-2.5 text-sm rounded-xl focus:outline-none" style={{ border: '1px solid #E2E8F0' }} />
            </div>
            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1.5" style={{ color: '#94A3B8' }}>Payment Method</label>
              <select value={expenseForm.paymentMethod} onChange={e => setExpenseForm({ ...expenseForm, paymentMethod: e.target.value })}
                className="w-full px-3 py-2.5 text-sm rounded-xl focus:outline-none" style={{ border: '1px solid #E2E8F0' }}>
                <option value="cash">Cash</option>
                <option value="upi">UPI</option>
                <option value="card">Card</option>
                <option value="bank_transfer">Bank Transfer</option>
              </select>
            </div>
            <div className="col-span-2 md:col-span-4 flex gap-2">
              <button type="submit" disabled={saving} className="px-5 py-2.5 text-white text-sm font-bold rounded-xl cursor-pointer disabled:opacity-60" style={{ background: '#10B981' }}>
                {saving ? 'Saving...' : 'Save Expense'}
              </button>
              <button type="button" onClick={() => { setShowExpense(false); setError(''); }} className="px-5 py-2.5 text-sm font-semibold rounded-xl cursor-pointer" style={{ border: '1px solid #E2E8F0', color: '#64748B' }}>
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>

      <div className="brand-card overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4" style={{ borderBottom: '1px solid var(--color-brand-border)' }}>
          <div>
            <h2 className="font-semibold text-sm" style={{ color: 'var(--color-brand-dark)' }}>Expense History</h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--color-brand-muted)' }}>All logged expenses for this store</p>
          </div>
          <div className="flex items-center gap-3">
            {expenseTotal > 0 && (
              <span className="text-xs font-bold px-3 py-1 rounded-full" style={{ background: '#FEF2F2', color: '#DC2626' }}>
                Total: {fmt(expenseTotal)}
              </span>
            )}
            <span className="text-xs" style={{ color: '#94A3B8' }}>{expenses.length} entries</span>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[650px]">
            <thead style={{ background: '#F8F7FF' }}>
              <tr>
                {['Date', 'Reference', 'Category', 'Description', 'Payment Method', 'Amount'].map(h => (
                  <th key={h} className="text-left px-6 py-3 text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--color-brand-muted)' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {expenses.length > 0 ? expenses.map(e => {
                const cs = categoryStyle(e.category);
                return (
                  <tr key={e._id} style={{ borderTop: '1px solid #F1F0FF' }}>
                    <td className="px-6 py-4 text-xs" style={{ color: 'var(--color-brand-muted)' }}>{new Date(e.expenseDate || e.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</td>
                    <td className="px-6 py-4 text-xs font-mono font-semibold" style={{ color: P }}>EXP-{e._id?.slice(-5)?.toUpperCase()}</td>
                    <td className="px-6 py-4">
                      <span className="text-xs font-semibold px-2.5 py-1 rounded-full capitalize" style={{ background: cs.bg, color: cs.color }}>{cs.label}</span>
                    </td>
                    <td className="px-6 py-4 text-xs" style={{ color: 'var(--color-brand-dark)' }}>{e.description || <span style={{ color: '#94A3B8' }}>\u2014</span>}</td>
                    <td className="px-6 py-4 text-xs capitalize" style={{ color: 'var(--color-brand-muted)' }}>{e.paymentMethod?.replace('_', ' ')}</td>
                    <td className="px-6 py-4">
                      <span className="text-sm font-bold" style={{ color: '#EF4444' }}>−₹{(e.amount || 0).toLocaleString('en-IN')}</span>
                    </td>
                  </tr>
                );
              }) : (
                <tr><td colSpan={6}>
                  <div className="flex flex-col items-center py-10 gap-2">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: '#EEF2FF' }}>
                      <DollarSign size={18} style={{ color: '#C7D2FE' }} />
                    </div>
                    <p className="text-xs font-semibold" style={{ color: '#94A3B8' }}>No expenses logged yet</p>
                    <p className="text-[10px]" style={{ color: '#C7D2FE' }}>Click "Add Expense" above to record your first entry</p>
                  </div>
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
