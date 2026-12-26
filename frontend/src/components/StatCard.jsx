export default function StatCard({ title, value, icon: Icon, tone = 'brown' }) {
  const tones = {
    brown: 'bg-tf-secondary text-tf-brown',
    muted: 'bg-tf-bg text-tf-muted',
    amber: 'bg-tf-amber-bg text-tf-amber',
    sage: 'bg-tf-sage-bg text-tf-sage',
  };

  return (
    <div className="bg-tf-card rounded-xl border border-tf-border p-5 shadow-card">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium uppercase tracking-wide text-tf-muted">{title}</span>
        {Icon && (
          <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${tones[tone] || tones.brown}`}>
            <Icon className="w-4 h-4" />
          </div>
        )}
      </div>
      <p className="mt-3 text-2xl font-bold tracking-tight text-tf-text">{value}</p>
    </div>
  );
}
