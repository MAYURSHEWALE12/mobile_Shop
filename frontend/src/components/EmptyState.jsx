export default function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center py-10 gap-2">
      {Icon && (
        <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: '#EEF2FF' }}>
          <Icon size={18} style={{ color: '#C7D2FE' }} />
        </div>
      )}
      <p className="text-xs font-semibold" style={{ color: '#94A3B8' }}>{title}</p>
      {description && <p className="text-[10px]" style={{ color: '#C7D2FE' }}>{description}</p>}
      {action && action}
    </div>
  );
}
