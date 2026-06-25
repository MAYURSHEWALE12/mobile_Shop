import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import { Search, Bell, Grid3x3, Menu } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { initials } from '../utils/helpers';

export default function Layout() {
  const { user } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const nameInitials = initials(user?.name || user?.email || 'U');

  return (
    <div className="flex h-screen w-screen overflow-hidden" style={{ background: 'var(--color-brand-bg)' }}>
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="flex-1 flex flex-col h-full overflow-hidden">
        <header className="h-16 bg-white border-b shrink-0 flex items-center justify-between px-6 gap-4" style={{ borderColor: 'var(--color-brand-border)' }}>
          <div className="flex items-center gap-3 flex-1">
            <button
              onClick={() => setSidebarOpen(true)}
              className="p-2 text-slate-400 hover:text-slate-600 md:hidden rounded-lg hover:bg-slate-50 transition-all cursor-pointer"
              aria-label="Open sidebar"
            >
              <Menu size={20} />
            </button>
            <div className="hidden sm:block relative w-full max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={15} />
              <input
                placeholder="Search transactions, stock or customers..."
                aria-label="Search"
                className="w-full pl-9 pr-4 py-2 text-sm border rounded-xl focus:outline-none focus:ring-2 focus:border-transparent bg-slate-50 placeholder:text-slate-400 transition-all"
                style={{ borderColor: 'var(--color-brand-border)', '--tw-ring-color': '#4338CA33' }}
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-50 transition-all cursor-pointer border" style={{ borderColor: 'var(--color-brand-border)' }} aria-label="Notifications">
              <Bell size={17} />
            </button>
            <button className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-50 transition-all cursor-pointer border" style={{ borderColor: 'var(--color-brand-border)' }} aria-label="Grid view">
              <Grid3x3 size={17} />
            </button>
            <div className="flex items-center gap-2.5 pl-3 border-l" style={{ borderColor: 'var(--color-brand-border)' }}>
              <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold" style={{ background: 'var(--color-brand-primary)' }}>
                {nameInitials}
              </div>
              <div className="hidden md:block">
                <p className="text-xs font-bold leading-none capitalize" style={{ color: 'var(--color-brand-dark)' }}>
                  {user?.name || user?.email?.split('@')[0] || 'Admin User'}
                </p>
                <p className="text-[10px] mt-0.5 uppercase tracking-wider font-semibold" style={{ color: 'var(--color-brand-muted)' }}>
                  {user?.role?.replace('_', ' ') || 'Store Owner'}
                </p>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-auto p-6 md:p-8" style={{ background: 'var(--color-brand-bg)' }}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
