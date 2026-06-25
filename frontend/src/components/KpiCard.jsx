import { ArrowUpRight } from 'lucide-react';

export default function KpiCard({ label, value, icon: Icon, color, bg, badge, badgeColor, isAlert, sub }) {
  return (
    <div className="brand-card p-5" style={isAlert ? { borderColor: '#FEE2E2' } : {}}>
      <div className="flex items-start justify-between mb-3">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: bg }}>
          <Icon size={18} style={{ color }} />
        </div>
        {isAlert && (
          <span className="text-[10px] font-bold px-2 py-1 rounded-full" style={{ background: '#FEF2F2', color: '#EF4444' }}>
            DUE
          </span>
        )}
      </div>
      <p className="text-xs font-medium uppercase tracking-wider mb-1" style={{ color: '#94A3B8' }}>{label}</p>
      <p className="text-2xl font-bold leading-none" style={{ color: isAlert ? '#EF4444' : '#1E1B4B' }}>{value}</p>
      {badge && (
        <p className="text-xs font-semibold mt-2 flex items-center gap-1" style={{ color: badgeColor }}>
          <ArrowUpRight size={11} />{badge}
        </p>
      )}
      {sub && <p className="text-xs mt-1 font-semibold" style={{ color }}>{sub}</p>}
    </div>
  );
}
