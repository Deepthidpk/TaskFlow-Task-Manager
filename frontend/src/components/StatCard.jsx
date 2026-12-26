export default function StatCard({ title, value, icon: Icon, tone = 'brown' }) {
  const tones = {
    brown: {
      bg: 'bg-[#EAE0D2]',
      text: 'text-[#6F4E37]',
    },
    beige: {
      bg: 'bg-[#F5F0E8]',
      text: 'text-[#A07855]',
    },
    amber: {
      bg: 'bg-[#F7EFE1]',
      text: 'text-[#946828]',
    },
    sage: {
      bg: 'bg-[#EEF3EE]',
      text: 'text-[#4D6B53]',
    },
  };

  const style = tones[tone] || tones.brown;

  return (
    <div className="bg-[#FFFDF9] rounded-xl border border-[#E4D8C8] p-5 shadow-card">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium uppercase tracking-wider text-[#817366]">
          {title}
        </span>
        {Icon && (
          <div className={`w-8 h-8 rounded-lg ${style.bg} flex items-center justify-center`}>
            <Icon className={`w-4 h-4 ${style.text}`} />
          </div>
        )}
      </div>
      <p className="mt-3 text-2xl font-bold tracking-tight text-[#33251D]">{value}</p>
    </div>
  );
}
