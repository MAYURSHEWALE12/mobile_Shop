const STATUS_MAP = {
  paid:       { bg: '#ECFDF5', color: '#059669', label: 'Paid' },
  completed:  { bg: '#ECFDF5', color: '#059669', label: 'Paid' },
  active:     { bg: '#ECFDF5', color: '#059669', label: 'Active' },
  due:        { bg: '#FEF3C7', color: '#D97706', label: 'Due' },
  partial:    { bg: '#FEF3C7', color: '#D97706', label: 'Partial' },
  suspended:  { bg: '#FEF2F2', color: '#DC2626', label: 'Suspended' },
  expired:    { bg: '#FEF2F2', color: '#DC2626', label: 'Expired' },
};

export default function StatusBadge({ status }) {
  const s = status?.toLowerCase();
  const cfg = STATUS_MAP[s] || { bg: '#F1F5F9', color: '#64748B', label: status };
  return (
    <span className="px-2.5 py-1 rounded-full text-xs font-semibold" style={{ background: cfg.bg, color: cfg.color }}>
      {cfg.label}
    </span>
  );
}
