export function Skeleton({ width = '70%' }) {
  return <div className="h-6 rounded-lg animate-pulse" style={{ background: '#EEF2FF', width }} />;
}

export function SkeletonCard() {
  return (
    <div className="brand-card p-5 space-y-3">
      {[1, 2, 3].map(i => <Skeleton key={i} />)}
    </div>
  );
}
