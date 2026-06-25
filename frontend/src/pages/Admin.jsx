import { useState, useEffect } from 'react';
import api from '../api';
import StatusBadge from '../components/StatusBadge';
import KpiCard from '../components/KpiCard';
import {
  LayoutDashboard, Users, CreditCard, Plus, ShieldCheck, ShieldOff,
  Building2, ArrowRight, ArrowLeft, Check, CheckCircle, X, RefreshCw,
  TrendingUp, Package, Crown, Zap, Star, Edit3, Ban, RotateCcw,
} from 'lucide-react';

const P = '#4338CA';
const TABS = [
  { id: 'overview',  label: 'Overview',     icon: LayoutDashboard },
  { id: 'clients',   label: 'Clients',       icon: Building2       },
  { id: 'plans',     label: 'Plans',         icon: CreditCard      },
  { id: 'onboard',   label: 'Add Client',    icon: Plus            },
];

const PLAN_ICONS = { basic: Star, pro: Zap, enterprise: Crown };
const PLAN_COLORS = {
  basic:      { bg: '#EEF2FF', color: P,        border: '#C7D2FE' },
  pro:        { bg: '#ECFDF5', color: '#059669', border: '#A7F3D0' },
  enterprise: { bg: '#FEF3C7', color: '#D97706', border: '#FDE68A' },
};

function Label({ children }) {
  return <label className="block text-[10px] font-semibold uppercase tracking-wider mb-1.5" style={{ color: '#94A3B8' }}>{children}</label>;
}
function Input({ ...props }) {
  return <input className="w-full px-3.5 py-2.5 text-sm rounded-xl focus:outline-none" style={{ border: '1px solid #E2E8F0' }} {...props} />;
}
function FieldGroup({ label, children }) {
  return <div><Label>{label}</Label>{children}</div>;
}

export default function Admin() {
  const [tab, setTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [clients, setClients] = useState([]);
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionClient, setActionClient] = useState(null);
  const [selectedPlanId, setSelectedPlanId] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [actionMsg, setActionMsg] = useState('');
  const [showPlanForm, setShowPlanForm] = useState(false);
  const [planForm, setPlanForm] = useState({ name: '', code: '', price: '', durationMonths: 1, features: { maxStores: 1, maxUsers: 3, billing: true, inventory: true, whatsapp: false, reports: false, multiUser: false, apiAccess: false } });
  const [step, setStep] = useState(1);
  const [clientForm, setClientForm] = useState({ businessName: '', ownerName: '', email: '', phone: '', password: '', planId: '', features: { billing: true, inventory: true, whatsapp: false, reports: true, multiUser: false } });
  const [onboardError, setOnboardError] = useState('');
  const [onboardDone, setOnboardDone] = useState(false);

  const fetchAll = () => {
    setLoading(true);
    Promise.all([
      api.get('/admin/dashboard').then(r => setStats(r.data?.data || r.data)).catch(() => {}),
      api.get('/subscription/clients').then(r => setClients(r.data || [])).catch(() => {}),
      api.get('/subscription/plans').then(r => setPlans(r.data || [])).catch(() => {}),
    ]).finally(() => setLoading(false));
  };
  useEffect(() => { fetchAll(); }, []);

  const handleSuspend = async (client, newStatus) => {
    setActionLoading(true); setActionMsg('');
    try {
      await api.put(`/admin/clients/${client._id}/suspend`, { status: newStatus });
      setClients(prev => prev.map(c => c._id === client._id ? { ...c, status: newStatus } : c));
      setActionClient(null);
    } catch (e) { setActionMsg(e.response?.data?.message || 'Action failed.'); }
    finally { setActionLoading(false); }
  };

  const handleUpgrade = async () => {
    if (!selectedPlanId) return;
    setActionLoading(true); setActionMsg('');
    try {
      const updated = await api.put(`/admin/clients/${actionClient.client._id}/subscription`, { planId: selectedPlanId });
      setClients(prev => prev.map(c => c._id === actionClient.client._id ? { ...c, subscriptionPlan: plans.find(p => p._id === selectedPlanId) } : c));
      setActionClient(null); setSelectedPlanId('');
    } catch (e) { setActionMsg(e.response?.data?.message || 'Failed to update plan.'); }
    finally { setActionLoading(false); }
  };

  const handleCreatePlan = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/subscription/plans', { ...planForm, price: Number(planForm.price) });
      setPlans(prev => [...prev, data]);
      setShowPlanForm(false);
      setPlanForm({ name: '', code: '', price: '', durationMonths: 1, features: { maxStores: 1, maxUsers: 3, billing: true, inventory: true, whatsapp: false, reports: false, multiUser: false, apiAccess: false } });
    } catch (e) { alert(e.response?.data?.message || 'Failed to create plan.'); }
  };

  const handleOnboard = async () => {
    setOnboardError('');
    try {
      const { data } = await api.post('/admin/clients/create', {
        businessName: clientForm.businessName, ownerName: clientForm.ownerName,
        email: clientForm.email, phone: clientForm.phone,
        password: clientForm.password, planId: clientForm.planId,
        features: clientForm.features,
      });
      setClients(prev => [data, ...prev]);
      setOnboardDone(true);
    } catch (e) { setOnboardError(e.response?.data?.message || 'Failed to create client.'); }
  };

  const resetOnboard = () => {
    setStep(1); setOnboardDone(false); setOnboardError('');
    setClientForm({ businessName: '', ownerName: '', email: '', phone: '', password: '', planId: '', features: { billing: true, inventory: true, whatsapp: false, reports: true, multiUser: false } });
  };

  const activeClients = clients.filter(c => c.status === 'active').length;
  const suspendedClients = clients.filter(c => c.status === 'suspended').length;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: '#EEF2FF' }}>
              <ShieldCheck size={16} style={{ color: P }} />
            </div>
            <h1 className="text-2xl font-bold" style={{ color: 'var(--color-brand-dark)' }}>Super Admin</h1>
          </div>
          <p className="text-sm mt-0.5 ml-10" style={{ color: 'var(--color-brand-muted)' }}>Manage clients, subscriptions and platform settings</p>
        </div>
        <div className="flex gap-2 w-full sm:w-auto">
          <button onClick={fetchAll} className="flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl cursor-pointer flex-1 sm:flex-initial" style={{ border: '1px solid var(--color-brand-border)', color: '#64748B' }}>
            <RefreshCw size={14} /> Refresh
          </button>
          <button onClick={() => { setTab('onboard'); resetOnboard(); }} className="flex items-center justify-center gap-2 px-4 py-2.5 text-white text-sm font-bold rounded-xl cursor-pointer flex-1 sm:flex-initial" style={{ background: P }}>
            <Plus size={15} /> New Client
          </button>
        </div>
      </div>

      <div className="flex gap-0.5 sm:gap-1 p-1 rounded-2xl" style={{ background: '#F1F0FF' }}>
        {TABS.map(t => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button key={t.id} onClick={() => setTab(t.id)}
              className="flex items-center gap-1.5 px-2 py-2 sm:px-4 sm:py-2.5 text-[11px] sm:text-xs font-bold rounded-xl justify-center cursor-pointer transition-all flex-1"
              style={{ background: active ? '#fff' : 'transparent', color: active ? P : '#94A3B8', boxShadow: active ? '0 1px 4px #4338CA22' : 'none' }}>
              <Icon size={13} className="hidden sm:block" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {tab === 'overview' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard label="Total Clients"    value={stats?.clientsCount      ?? '—'} icon={Building2}      color={P}        bg="#EEF2FF" sub="All registered stores" />
            <KpiCard label="Active Clients"   value={stats?.activeClientsCount ?? '—'} icon={TrendingUp}     color="#059669"  bg="#ECFDF5" sub={`${suspendedClients} suspended`} />
            <KpiCard label="Total Users"      value={stats?.totalUsers         ?? '—'} icon={Users}          color="#7C3AED"  bg="#EDE9FE" sub="Across all clients" />
            <KpiCard label="Subscription Plans" value={stats?.plansCount       ?? '—'} icon={CreditCard}     color="#D97706"  bg="#FEF3C7" sub="Basic / Pro / Enterprise" />
          </div>

          <div className="brand-card overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4" style={{ borderBottom: '1px solid var(--color-brand-border)' }}>
              <h2 className="font-bold text-sm" style={{ color: 'var(--color-brand-dark)' }}>Recent Clients</h2>
              <button onClick={() => setTab('clients')} className="text-xs font-semibold cursor-pointer flex items-center gap-1" style={{ color: P }}>View all <ArrowRight size={12} /></button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm min-w-[600px]">
                <thead style={{ background: '#F8F7FF' }}>
                  <tr>{['Business', 'Owner', 'Email', 'Plan', 'Status', 'Since'].map(h => (
                    <th key={h} className="text-left px-6 py-3 text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--color-brand-muted)' }}>{h}</th>
                  ))}</tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr><td colSpan={6} className="px-6 py-8 text-center text-xs" style={{ color: '#94A3B8' }}>Loading...</td></tr>
                  ) : clients.length === 0 ? (
                    <tr><td colSpan={6}>
                      <div className="flex flex-col items-center py-10 gap-2">
                        <Building2 size={28} style={{ color: '#C7D2FE' }} />
                        <p className="text-xs font-semibold" style={{ color: '#94A3B8' }}>No clients yet</p>
                        <button onClick={() => setTab('onboard')} className="text-xs font-bold cursor-pointer" style={{ color: P }}>+ Add your first client</button>
                      </div>
                    </td></tr>
                  ) : clients.slice(0, 8).map(c => (
                    <tr key={c._id} style={{ borderTop: '1px solid #F1F0FF' }}>
                      <td className="px-6 py-3.5 font-bold text-xs" style={{ color: 'var(--color-brand-dark)' }}>{c.businessName}</td>
                      <td className="px-6 py-3.5 text-xs" style={{ color: 'var(--color-brand-muted)' }}>{c.ownerName}</td>
                      <td className="px-6 py-3.5 text-xs" style={{ color: 'var(--color-brand-muted)' }}>{c.email}</td>
                      <td className="px-6 py-3.5 text-xs font-semibold capitalize" style={{ color: P }}>{c.subscriptionPlan?.name || '—'}</td>
                      <td className="px-6 py-3.5"><StatusBadge status={c.status} /></td>
                      <td className="px-6 py-3.5 text-xs" style={{ color: '#94A3B8' }}>{new Date(c.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {plans.map(plan => {
              const code = plan.code || 'basic';
              const pc = PLAN_COLORS[code] || PLAN_COLORS.basic;
              const Icon = PLAN_ICONS[code] || Star;
              const count = clients.filter(c => c.subscriptionPlan?._id === plan._id).length;
              return (
                <div key={plan._id} className="brand-card p-5" style={{ borderLeft: `4px solid ${pc.color}` }}>
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: pc.bg }}>
                      <Icon size={16} style={{ color: pc.color }} />
                    </div>
                    <div>
                      <p className="font-bold text-sm" style={{ color: 'var(--color-brand-dark)' }}>{plan.name}</p>
                      <p className="text-xs font-semibold" style={{ color: '#94A3B8' }}>₹{plan.price}/month</p>
                    </div>
                  </div>
                  <p className="text-3xl font-black mt-2" style={{ color: pc.color }}>{count}</p>
                  <p className="text-xs font-semibold mt-0.5" style={{ color: '#94A3B8' }}>active client{count !== 1 ? 's' : ''}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'clients' && (
        <div className="space-y-4">
          <div className="flex gap-3 flex-wrap">
            {[
              { label: 'Total', val: clients.length, color: P, bg: '#EEF2FF' },
              { label: 'Active', val: activeClients, color: '#059669', bg: '#ECFDF5' },
              { label: 'Suspended', val: suspendedClients, color: '#DC2626', bg: '#FEF2F2' },
            ].map(({ label, val, color, bg }) => (
              <div key={label} className="flex items-center gap-2 px-4 py-2 rounded-xl" style={{ background: bg }}>
                <span className="text-xs font-semibold" style={{ color: '#64748B' }}>{label}</span>
                <span className="text-sm font-black" style={{ color }}>{val}</span>
              </div>
            ))}
          </div>

          <div className="brand-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm min-w-[700px]">
                <thead style={{ background: '#F8F7FF' }}>
                  <tr>{['Business', 'Owner', 'Phone', 'Plan', 'Subscription End', 'Status', 'Actions'].map(h => (
                    <th key={h} className="text-left px-6 py-3 text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--color-brand-muted)' }}>{h}</th>
                  ))}</tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr><td colSpan={7} className="px-6 py-8 text-center text-xs" style={{ color: '#94A3B8' }}>Loading clients...</td></tr>
                  ) : clients.length === 0 ? (
                    <tr><td colSpan={7}>
                      <div className="flex flex-col items-center py-12 gap-2">
                        <Building2 size={32} style={{ color: '#C7D2FE' }} />
                        <p className="text-xs font-semibold" style={{ color: '#94A3B8' }}>No clients onboarded yet</p>
                        <button onClick={() => setTab('onboard')} className="mt-1 px-4 py-2 text-white text-xs font-bold rounded-xl cursor-pointer" style={{ background: P }}>+ Add First Client</button>
                      </div>
                    </td></tr>
                  ) : clients.map(c => (
                    <tr key={c._id} style={{ borderTop: '1px solid #F1F0FF' }}>
                      <td className="px-6 py-3.5">
                        <p className="font-bold text-xs" style={{ color: 'var(--color-brand-dark)' }}>{c.businessName}</p>
                        <p className="text-[10px] mt-0.5" style={{ color: '#94A3B8' }}>{c.email}</p>
                      </td>
                      <td className="px-6 py-3.5 text-xs" style={{ color: 'var(--color-brand-muted)' }}>{c.ownerName}</td>
                      <td className="px-6 py-3.5 text-xs" style={{ color: 'var(--color-brand-muted)' }}>{c.phone}</td>
                      <td className="px-6 py-3.5 text-xs font-semibold capitalize" style={{ color: P }}>{c.subscriptionPlan?.name || '—'}</td>
                      <td className="px-6 py-3.5 text-xs" style={{ color: 'var(--color-brand-muted)' }}>
                        {c.subscriptionEnd ? new Date(c.subscriptionEnd).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                      </td>
                      <td className="px-6 py-3.5"><StatusBadge status={c.status} /></td>
                      <td className="px-6 py-3.5">
                        <div className="flex gap-1.5">
                          <button onClick={() => { setActionClient({ client: c, type: 'upgrade' }); setSelectedPlanId(c.subscriptionPlan?._id || ''); setActionMsg(''); }}
                            title="Change Plan" className="p-1.5 rounded-lg cursor-pointer" style={{ background: '#EEF2FF', color: P }} aria-label="Change plan">
                            <Edit3 size={13} />
                          </button>
                          {c.status === 'active' ? (
                            <button onClick={() => setActionClient({ client: c, type: 'suspend' })} title="Suspend"
                              className="p-1.5 rounded-lg cursor-pointer" style={{ background: '#FEF2F2', color: '#DC2626' }} aria-label="Suspend client">
                              <Ban size={13} />
                            </button>
                          ) : (
                            <button onClick={() => setActionClient({ client: c, type: 'reactivate' })} title="Reactivate"
                              className="p-1.5 rounded-lg cursor-pointer" style={{ background: '#ECFDF5', color: '#059669' }} aria-label="Reactivate client">
                              <RotateCcw size={13} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {actionClient && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(30,27,75,0.5)', backdropFilter: 'blur(4px)' }} role="dialog" aria-modal="true" aria-label="Client action">
              <div className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-sm">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-bold" style={{ color: 'var(--color-brand-dark)' }}>
                    {actionClient.type === 'upgrade' ? 'Change Plan' : actionClient.type === 'suspend' ? 'Suspend Client' : 'Reactivate Client'}
                  </h3>
                  <button onClick={() => setActionClient(null)} className="cursor-pointer" style={{ color: '#94A3B8' }} aria-label="Close modal"><X size={16} /></button>
                </div>
                {actionMsg && <p className="text-xs font-semibold p-3 rounded-xl mb-3" style={{ background: '#FEF2F2', color: '#DC2626' }}>{actionMsg}</p>}
                {actionClient.type === 'upgrade' && (
                  <div className="space-y-3">
                    <p className="text-xs" style={{ color: 'var(--color-brand-muted)' }}>Select a plan for <strong>{actionClient.client.businessName}</strong>:</p>
                    {plans.map(p => (
                      <div key={p._id} onClick={() => setSelectedPlanId(p._id)}
                        className="flex items-center justify-between p-3 rounded-xl cursor-pointer"
                        style={{ border: `1.5px solid ${selectedPlanId === p._id ? P : 'var(--color-brand-border)'}`, background: selectedPlanId === p._id ? '#EEF2FF' : '#fff' }}>
                        <div>
                           <p className="text-sm font-bold capitalize" style={{ color: 'var(--color-brand-dark)' }}>{p.name}</p>
                          <p className="text-xs" style={{ color: '#94A3B8' }}>₹{p.price}/mo · {p.features?.maxUsers} users · {p.features?.maxStores} store(s)</p>
                        </div>
                        {selectedPlanId === p._id && <Check size={14} style={{ color: P }} />}
                      </div>
                    ))}
                    <div className="flex gap-2 pt-2">
                      <button onClick={handleUpgrade} disabled={!selectedPlanId || actionLoading}
                        className="flex-1 py-2.5 text-white text-xs font-bold rounded-xl cursor-pointer disabled:opacity-60" style={{ background: P }}>
                        {actionLoading ? 'Updating...' : 'Update Plan'}
                      </button>
                      <button onClick={() => setActionClient(null)} className="flex-1 py-2.5 text-xs font-semibold rounded-xl cursor-pointer" style={{ border: '1px solid var(--color-brand-border)', color: 'var(--color-brand-muted)' }}>Cancel</button>
                    </div>
                  </div>
                )}
                {(actionClient.type === 'suspend' || actionClient.type === 'reactivate') && (
                  <div className="space-y-4">
                    <p className="text-sm" style={{ color: 'var(--color-brand-muted)' }}>
                      {actionClient.type === 'suspend'
                        ? <>Are you sure you want to <strong style={{ color: '#DC2626' }}>suspend</strong> <strong>{actionClient.client.businessName}</strong>? They will lose access immediately.</>
                        : <>Reactivate <strong>{actionClient.client.businessName}</strong>? They will regain full access.</>}
                    </p>
                    <div className="flex gap-2">
                      <button onClick={() => handleSuspend(actionClient.client, actionClient.type === 'suspend' ? 'suspended' : 'active')}
                        disabled={actionLoading}
                        className="flex-1 py-2.5 text-white text-xs font-bold rounded-xl cursor-pointer disabled:opacity-60"
                        style={{ background: actionClient.type === 'suspend' ? '#DC2626' : '#059669' }}>
                        {actionLoading ? 'Processing...' : actionClient.type === 'suspend' ? 'Yes, Suspend' : 'Yes, Reactivate'}
                      </button>
                      <button onClick={() => setActionClient(null)} className="flex-1 py-2.5 text-xs font-semibold rounded-xl cursor-pointer" style={{ border: '1px solid var(--color-brand-border)', color: 'var(--color-brand-muted)' }}>Cancel</button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'plans' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button onClick={() => setShowPlanForm(!showPlanForm)} className="flex items-center gap-2 px-4 py-2.5 text-white text-sm font-bold rounded-xl cursor-pointer" style={{ background: showPlanForm ? '#64748B' : P }}>
              {showPlanForm ? <><X size={14} /> Cancel</> : <><Plus size={14} /> New Plan</>}
            </button>
          </div>
          {showPlanForm && (
            <form onSubmit={handleCreatePlan} className="brand-card p-6 space-y-4" style={{ border: '1.5px solid #C7D2FE' }}>
              <h3 className="font-bold text-sm" style={{ color: 'var(--color-brand-dark)' }}>Create New Subscription Plan</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <FieldGroup label="Plan Name"><Input placeholder="Professional" value={planForm.name} onChange={e => setPlanForm({ ...planForm, name: e.target.value })} required /></FieldGroup>
                <FieldGroup label="Code"><Input placeholder="pro" value={planForm.code} onChange={e => setPlanForm({ ...planForm, code: e.target.value })} required /></FieldGroup>
                <FieldGroup label="Price (₹/month)"><Input type="number" min="0" placeholder="1999" value={planForm.price} onChange={e => setPlanForm({ ...planForm, price: e.target.value })} required /></FieldGroup>
                <FieldGroup label="Duration (months)"><Input type="number" min="1" value={planForm.durationMonths} onChange={e => setPlanForm({ ...planForm, durationMonths: Number(e.target.value) })} /></FieldGroup>
                <FieldGroup label="Max Stores"><Input type="number" min="1" value={planForm.features.maxStores} onChange={e => setPlanForm({ ...planForm, features: { ...planForm.features, maxStores: Number(e.target.value) } })} /></FieldGroup>
                <FieldGroup label="Max Users"><Input type="number" min="1" value={planForm.features.maxUsers} onChange={e => setPlanForm({ ...planForm, features: { ...planForm.features, maxUsers: Number(e.target.value) } })} /></FieldGroup>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                {[
                  { key: 'billing', label: 'Billing' }, { key: 'inventory', label: 'Inventory' },
                  { key: 'reports', label: 'Reports' }, { key: 'whatsapp', label: 'WhatsApp' },
                  { key: 'multiUser', label: 'Multi-User' }, { key: 'apiAccess', label: 'API Access' },
                ].map(({ key, label }) => (
                  <label key={key} className="flex items-center gap-2 p-3 rounded-xl cursor-pointer" style={{ border: '1px solid var(--color-brand-border)' }}>
                    <input type="checkbox" checked={planForm.features[key] || false}
                      onChange={e => setPlanForm({ ...planForm, features: { ...planForm.features, [key]: e.target.checked } })}
                      className="w-3.5 h-3.5 rounded" style={{ accentColor: P }} />
                    <span className="text-xs font-semibold" style={{ color: 'var(--color-brand-dark)' }}>{label}</span>
                  </label>
                ))}
              </div>
              <div className="flex gap-2">
                <button type="submit" className="px-5 py-2.5 text-white text-xs font-bold rounded-xl cursor-pointer" style={{ background: '#10B981' }}>Create Plan</button>
                <button type="button" onClick={() => setShowPlanForm(false)} className="px-5 py-2.5 text-xs font-semibold rounded-xl cursor-pointer" style={{ border: '1px solid var(--color-brand-border)', color: 'var(--color-brand-muted)' }}>Cancel</button>
              </div>
            </form>
          )}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {plans.map(plan => {
              const code = plan.code || 'basic';
              const pc = PLAN_COLORS[code] || PLAN_COLORS.basic;
              const Icon = PLAN_ICONS[code] || Star;
              const clientCount = clients.filter(c => c.subscriptionPlan?._id === plan._id).length;
              return (
                <div key={plan._id} className="brand-card p-6" style={{ borderTop: `4px solid ${pc.color}` }}>
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: pc.bg }}>
                        <Icon size={18} style={{ color: pc.color }} />
                      </div>
                      <div>
                        <h3 className="font-black text-base" style={{ color: 'var(--color-brand-dark)' }}>{plan.name}</h3>
                        <p className="text-xs font-semibold" style={{ color: '#94A3B8' }}>{plan.durationMonths} month(s)</p>
                      </div>
                    </div>
                    <span className="text-[10px] font-bold px-2 py-1 rounded-full" style={{ background: pc.bg, color: pc.color }}>{clientCount} client{clientCount !== 1 ? 's' : ''}</span>
                  </div>
                  <p className="text-3xl font-black mb-4" style={{ color: pc.color }}>₹{plan.price}<span className="text-sm font-semibold text-slate-400">/mo</span></p>
                  <div className="space-y-2">
                    {[
                      { key: 'billing', label: 'Billing & Invoicing' },
                      { key: 'inventory', label: 'Inventory Management' },
                      { key: 'reports', label: 'Advanced Reports' },
                      { key: 'whatsapp', label: 'WhatsApp Receipts' },
                      { key: 'multiUser', label: 'Multi-User Access' },
                      { key: 'apiAccess', label: 'API Access' },
                    ].map(({ key, label }) => (
                      <div key={key} className="flex items-center gap-2">
                        <div className="w-4 h-4 rounded-full flex items-center justify-center" style={{ background: plan.features?.[key] ? pc.bg : '#F1F5F9' }}>
                          <Check size={10} style={{ color: plan.features?.[key] ? pc.color : '#CBD5E1' }} />
                        </div>
                        <span className="text-xs font-medium" style={{ color: plan.features?.[key] ? 'var(--color-brand-dark)' : '#94A3B8' }}>{label}</span>
                      </div>
                    ))}
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 rounded-full flex items-center justify-center" style={{ background: pc.bg }}>
                        <Check size={10} style={{ color: pc.color }} />
                      </div>
                      <span className="text-xs font-medium" style={{ color: 'var(--color-brand-dark)' }}>Up to {plan.features?.maxStores} store(s) · {plan.features?.maxUsers} users</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'onboard' && (
        <div className="brand-card p-6 max-w-2xl mx-auto">
          {!onboardDone && (
            <div className="flex items-center gap-0 mb-8">
              {[
                { n: 1, label: 'Account' },
                { n: 2, label: 'Plan' },
                { n: 3, label: 'Features'},
                { n: 4, label: 'Review' },
              ].map((s, idx) => (
                <div key={s.n} className="flex items-center flex-1">
                  <div className="flex flex-col items-center gap-1">
                    <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border-2"
                      style={{
                        background: step > s.n ? P : step === s.n ? '#EEF2FF' : '#F8F7FF',
                        color: step > s.n ? '#fff' : step === s.n ? P : '#94A3B8',
                        borderColor: step >= s.n ? P : 'var(--color-brand-border)',
                      }}>
                      {step > s.n ? <Check size={13} /> : s.n}
                    </div>
                    <span className="text-[10px] font-bold" style={{ color: step === s.n ? P : '#94A3B8' }}>{s.label}</span>
                  </div>
                  {idx < 3 && <div className="flex-1 h-0.5 mx-1 mb-4" style={{ background: step > s.n ? P : 'var(--color-brand-border)' }} />}
                </div>
              ))}
            </div>
          )}

          {onboardError && <div className="text-xs font-semibold p-3 rounded-xl mb-4" style={{ background: '#FEF2F2', color: '#DC2626', border: '1px solid #FEE2E2' }}>{onboardError}</div>}

          {!onboardDone && step === 1 && (
            <div className="space-y-4">
              <h3 className="font-bold text-sm" style={{ color: 'var(--color-brand-dark)' }}>Step 1 — Store & Owner Details</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FieldGroup label="Business Name"><Input placeholder="Krishna Mobiles" value={clientForm.businessName} onChange={e => setClientForm({ ...clientForm, businessName: e.target.value })} /></FieldGroup>
                <FieldGroup label="Owner Name"><Input placeholder="Rahul Kumar" value={clientForm.ownerName} onChange={e => setClientForm({ ...clientForm, ownerName: e.target.value })} /></FieldGroup>
                <FieldGroup label="Admin Email"><Input type="email" placeholder="rahul@krishna.com" value={clientForm.email} onChange={e => setClientForm({ ...clientForm, email: e.target.value })} /></FieldGroup>
                <FieldGroup label="Phone Number"><Input placeholder="9876543210" value={clientForm.phone} onChange={e => setClientForm({ ...clientForm, phone: e.target.value })} /></FieldGroup>
                <div className="md:col-span-2">
                  <FieldGroup label="Temporary Password"><Input type="password" placeholder="\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022" value={clientForm.password} onChange={e => setClientForm({ ...clientForm, password: e.target.value })} /></FieldGroup>
                </div>
              </div>
              <div className="flex justify-end pt-2">
                <button onClick={() => setStep(2)} disabled={!clientForm.businessName || !clientForm.email || !clientForm.password}
                  className="flex items-center gap-2 px-5 py-2.5 text-white text-sm font-bold rounded-xl cursor-pointer disabled:opacity-50" style={{ background: P }}>
                  Choose Plan <ArrowRight size={15} />
                </button>
              </div>
            </div>
          )}

          {!onboardDone && step === 2 && (
            <div className="space-y-4">
              <h3 className="font-bold text-sm" style={{ color: 'var(--color-brand-dark)' }}>Step 2 \u2014 Subscription Plan</h3>
              <div className="grid grid-cols-1 gap-3">
                {plans.map(plan => {
                  const code = plan.code || 'basic';
                  const pc = PLAN_COLORS[code] || PLAN_COLORS.basic;
                  const Icon = PLAN_ICONS[code] || Star;
                  const sel = clientForm.planId === plan._id;
                  return (
                    <div key={plan._id} onClick={() => setClientForm({ ...clientForm, planId: plan._id, features: { ...clientForm.features, ...plan.features } })}
                      className="flex items-center gap-4 p-4 rounded-xl cursor-pointer transition-all"
                      style={{ border: `1.5px solid ${sel ? pc.color : 'var(--color-brand-border)'}`, background: sel ? pc.bg : '#fff' }}>
                      <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ background: sel ? pc.color : pc.bg }}>
                        <Icon size={18} style={{ color: sel ? '#fff' : pc.color }} />
                      </div>
                      <div className="flex-1">
                        <p className="font-bold text-sm" style={{ color: 'var(--color-brand-dark)' }}>{plan.name}</p>
                        <p className="text-xs" style={{ color: '#94A3B8' }}>{plan.features?.maxStores} store(s) · {plan.features?.maxUsers} users · ₹{plan.price}/mo</p>
                      </div>
                      <div className="w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0"
                        style={{ borderColor: sel ? pc.color : 'var(--color-brand-border)', background: sel ? pc.color : '#fff' }}>
                        {sel && <Check size={11} color="#fff" />}
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="flex justify-between pt-2">
                <button onClick={() => setStep(1)} className="flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl cursor-pointer" style={{ border: '1px solid var(--color-brand-border)', color: 'var(--color-brand-muted)' }}><ArrowLeft size={15} /> Back</button>
                <button onClick={() => setStep(3)} disabled={!clientForm.planId} className="flex items-center gap-2 px-5 py-2.5 text-white text-sm font-bold rounded-xl cursor-pointer disabled:opacity-50" style={{ background: P }}>Feature Access <ArrowRight size={15} /></button>
              </div>
            </div>
          )}

          {!onboardDone && step === 3 && (
            <div className="space-y-4">
              <h3 className="font-bold text-sm" style={{ color: 'var(--color-brand-dark)' }}>Step 3 \u2014 Feature Access</h3>
              <div className="space-y-2">
                {[
                  { key: 'billing', label: 'Billing & Invoicing', desc: 'Invoice creation, PDF downloads, receipts' },
                  { key: 'inventory', label: 'Inventory Management', desc: 'Stock tracking, IMEI lookup, QR tagging' },
                  { key: 'reports', label: 'Advanced Reports', desc: 'Sales breakdown, P&L, stock statistics' },
                  { key: 'whatsapp', label: 'WhatsApp Receipts', desc: 'Auto-send receipts via WhatsApp' },
                  { key: 'multiUser', label: 'Multi-User Access', desc: 'Add staff users with custom permissions' },
                ].map(({ key, label, desc }) => {
                  const on = clientForm.features[key];
                  return (
                    <div key={key} onClick={() => setClientForm({ ...clientForm, features: { ...clientForm.features, [key]: !on } })}
                      className="flex items-center justify-between p-4 rounded-xl cursor-pointer transition-all"
                      style={{ border: `1px solid ${on ? '#C7D2FE' : 'var(--color-brand-border)'}`, background: on ? '#EEF2FF' : '#fff' }}>
                      <div>
                        <p className="text-sm font-semibold" style={{ color: 'var(--color-brand-dark)' }}>{label}</p>
                        <p className="text-xs mt-0.5" style={{ color: '#94A3B8' }}>{desc}</p>
                      </div>
                      <div className="relative w-10 h-6 rounded-full transition-all flex items-center px-0.5 shrink-0" style={{ background: on ? P : '#E2E8F0' }} role="switch" aria-checked={on}>
                        <div className="w-5 h-5 rounded-full bg-white shadow transition-all" style={{ transform: on ? 'translateX(16px)' : 'translateX(0)' }} />
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="flex justify-between pt-2">
                <button onClick={() => setStep(2)} className="flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl cursor-pointer" style={{ border: '1px solid var(--color-brand-border)', color: 'var(--color-brand-muted)' }}><ArrowLeft size={15} /> Back</button>
                <button onClick={() => setStep(4)} className="flex items-center gap-2 px-5 py-2.5 text-white text-sm font-bold rounded-xl cursor-pointer" style={{ background: P }}>Review & Confirm <ArrowRight size={15} /></button>
              </div>
            </div>
          )}

          {!onboardDone && step === 4 && (
            <div className="space-y-4">
              <h3 className="font-bold text-sm" style={{ color: 'var(--color-brand-dark)' }}>Step 4 \u2014 Review & Confirm</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl space-y-2.5" style={{ background: '#F8F7FF', border: '1px solid var(--color-brand-border)' }}>
                  <p className="text-[10px] font-bold uppercase tracking-wider" style={{ color: '#94A3B8' }}>Account Details</p>
                  {[['Business', clientForm.businessName], ['Owner', clientForm.ownerName], ['Email', clientForm.email], ['Phone', clientForm.phone]].map(([k, v]) => (
                    <div key={k} className="flex justify-between text-xs">
                      <span style={{ color: 'var(--color-brand-muted)' }}>{k}</span>
                      <span className="font-semibold" style={{ color: 'var(--color-brand-dark)' }}>{v || '\u2014'}</span>
                    </div>
                  ))}
                </div>
                <div className="p-4 rounded-xl space-y-2.5" style={{ background: '#F8F7FF', border: '1px solid var(--color-brand-border)' }}>
                  <p className="text-[10px] font-bold uppercase tracking-wider" style={{ color: '#94A3B8' }}>Subscription</p>
                  <div className="flex justify-between text-xs">
                    <span style={{ color: 'var(--color-brand-muted)' }}>Plan</span>
                    <span className="font-bold capitalize" style={{ color: P }}>{plans.find(p => p._id === clientForm.planId)?.name || '—'}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span style={{ color: 'var(--color-brand-muted)' }}>Price</span>
                    <span className="font-semibold" style={{ color: 'var(--color-brand-dark)' }}>₹{plans.find(p => p._id === clientForm.planId)?.price || 0}/month</span>
                  </div>
                  <p className="text-[10px] font-bold uppercase tracking-wider mt-2" style={{ color: '#94A3B8' }}>Features Enabled</p>
                  {Object.entries(clientForm.features).filter(([, v]) => v).map(([k]) => (
                    <div key={k} className="flex items-center gap-1.5 text-xs">
                      <Check size={10} style={{ color: '#10B981' }} />
                      <span className="capitalize" style={{ color: 'var(--color-brand-dark)' }}>{k.replace(/([A-Z])/g, ' $1')}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="flex justify-between pt-2">
                <button onClick={() => setStep(3)} className="flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl cursor-pointer" style={{ border: '1px solid var(--color-brand-border)', color: 'var(--color-brand-muted)' }}><ArrowLeft size={15} /> Back</button>
                <button onClick={handleOnboard} className="flex items-center gap-2 px-6 py-2.5 text-white text-sm font-bold rounded-xl cursor-pointer" style={{ background: '#10B981' }}>
                  <ShieldCheck size={15} /> Create Client Account
                </button>
              </div>
            </div>
          )}

          {onboardDone && (
            <div className="text-center py-10 space-y-4">
              <div className="w-16 h-16 rounded-full flex items-center justify-center mx-auto" style={{ background: '#ECFDF5' }}>
                <CheckCircle size={32} style={{ color: '#10B981' }} />
              </div>
              <div>
                <h3 className="text-lg font-black" style={{ color: 'var(--color-brand-dark)' }}>Client Account Created!</h3>
                <p className="text-sm mt-1" style={{ color: 'var(--color-brand-muted)' }}><strong>{clientForm.businessName}</strong> is now live on the platform.</p>
                <p className="text-xs mt-2 font-semibold" style={{ color: '#94A3B8' }}>Login: <span style={{ color: P }}>{clientForm.email}</span></p>
              </div>
              <div className="flex gap-3 justify-center">
                <button onClick={resetOnboard} className="px-5 py-2.5 text-white text-sm font-bold rounded-xl cursor-pointer" style={{ background: P }}>+ Add Another</button>
                <button onClick={() => { setTab('clients'); resetOnboard(); }} className="px-5 py-2.5 text-sm font-semibold rounded-xl cursor-pointer" style={{ border: '1px solid var(--color-brand-border)', color: 'var(--color-brand-muted)' }}>View All Clients</button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
