export default function StatCard({ title, value, icon: Icon, tone = 'brown' }) {
  const tones = {
    brown: 'bg-tf-secondary text-tf-brown',
    muted: 'bg-tf-bg text-tf-muted',
    amber: 'bg-tf-amber-bg text-tf-amber',
    sage: 'bg-tf-sage-bg text-tf-sage',
  };

  return (
    <div className="bg-tf-card rounded-xl border border-tf-border p-6 shadow-card flex flex-col justify-between">
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-semibold uppercase tracking-wider text-tf-muted">
          {title}
        </span>
        {Icon && (
          <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${tones[tone] || tones.brown}`}>
            <Icon className="w-4 h-4" />
          </div>
        )}
      </div>
      <p className="mt-4 text-3xl font-bold tracking-tight text-tf-text">{value}</p>
    </div>
  );
}
