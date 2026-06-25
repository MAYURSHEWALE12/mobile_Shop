import { useState, useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Package, QrCode, ShoppingCart, Users, Truck, ShoppingBag, Wallet, BarChart3, Settings, LogOut, History, HelpCircle, Plus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../api';
import { initials } from '../utils/helpers';

const navItems = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/inventory', icon: Package, label: 'Inventory' },
  { to: '/scanner', icon: QrCode, label: 'Scanner' },
  { to: '/billing', icon: ShoppingCart, label: 'POS Billing' },
  { to: '/customers', icon: Users, label: 'Customers' },
  { to: '/vendors', icon: Truck, label: 'Suppliers' },
  { to: '/vendors/po', icon: ShoppingBag, label: 'Orders' },
  { to: '/finance', icon: Wallet, label: 'Finance' },
  { to: '/reports', icon: BarChart3, label: 'Reports' },
  { to: '/audit', icon: History, label: 'Audit Logs' },
  { to: '/settings', icon: Settings, label: 'Settings' },
];

const adminItems = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/admin', icon: Settings, label: 'Manage Clients' },
];

const P = '#4338CA';

export default function Sidebar({ isOpen, onClose }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const items = user?.role === 'super_admin' ? adminItems : navItems;
  const [profile, setProfile] = useState({ businessName: 'GlassStore', logo: '' });

  useEffect(() => {
    if (user && user.role !== 'super_admin') {
      api.get('/stores/profile')
        .then(({ data }) => {
          setProfile({
            businessName: data.businessName || 'GlassStore',
            logo: data.logo || ''
          });
        })
        .catch(() => {});
    }
  }, [user]);

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 md:hidden"
          style={{ background: 'rgba(30,27,75,0.3)' }}
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`w-60 bg-white h-full flex flex-col shrink-0
          fixed inset-y-0 left-0 z-50 transition-transform duration-300 md:translate-x-0 md:relative md:flex md:inset-auto
          ${isOpen ? 'translate-x-0' : '-translate-x-full'}
        `}
        style={{ borderRight: '1px solid var(--color-brand-border)' }}
        aria-label="Sidebar navigation"
      >
        <div className="p-4 pb-3 flex items-center gap-3" style={{ borderBottom: '1px solid var(--color-brand-border)' }}>
          {user?.role === 'super_admin' ? (
            <div className="w-10 h-10 rounded-xl flex items-center justify-center font-extrabold text-sm text-white" style={{ background: P }}>
              SA
            </div>
          ) : profile.logo ? (
            <img src={profile.logo} className="w-10 h-10 object-cover rounded-xl" alt="Store Logo" style={{ border: '1px solid #E2E8F0' }} />
          ) : (
            <div className="w-10 h-10 rounded-xl flex items-center justify-center font-extrabold text-sm text-white" style={{ background: P }}>
              {initials(profile.businessName)}
            </div>
          )}
          <div className="truncate flex-1">
            <h1 className="text-sm font-extrabold tracking-tight truncate" style={{ color: 'var(--color-brand-dark)' }}>
              {user?.role === 'super_admin' ? 'Admin Panel' : profile.businessName}
            </h1>
            <p className="text-[9px] font-semibold uppercase tracking-widest mt-0.5" style={{ color: '#94A3B8' }}>
              {user?.role === 'super_admin' ? 'SUPER ADMIN' : 'ADMIN TERMINAL'}
            </p>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
          {items.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 relative ${
                  isActive ? 'font-semibold' : 'hover:bg-slate-50'
                }`
              }
              style={({ isActive }) => ({
                color: isActive ? P : '#64748B',
                background: isActive ? '#EEF2FF' : undefined,
              })}
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <span className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 rounded-r-full" style={{ background: P }} />
                  )}
                  <Icon size={17} strokeWidth={isActive ? 2.5 : 2} />
                  {label}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {user?.role !== 'super_admin' && (
          <div className="px-3 pb-3">
            <button
              onClick={() => { navigate('/scanner'); onClose(); }}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-white text-sm font-semibold transition-all cursor-pointer hover:opacity-90"
              style={{ background: P }}
            >
              <Plus size={16} />
              Quick Scan
            </button>
          </div>
        )}

        <div className="p-3 space-y-0.5" style={{ borderTop: '1px solid var(--color-brand-border)' }}>
          <a href="#support" className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium w-full text-left hover:bg-slate-50 transition-all" style={{ color: '#64748B' }}>
            <HelpCircle size={17} strokeWidth={2} />
            Support
          </a>
          <button
            onClick={logout}
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium w-full text-left hover:bg-rose-50 transition-all cursor-pointer"
            style={{ color: '#EF4444' }}
          >
            <LogOut size={17} strokeWidth={2} />
            Logout
          </button>
        </div>
      </aside>
    </>
  );
}
