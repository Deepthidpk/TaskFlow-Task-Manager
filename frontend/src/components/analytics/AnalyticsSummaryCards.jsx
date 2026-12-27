import { AlertTriangle, CheckCircle2, Clock, ListTodo } from 'lucide-react';

export default function AnalyticsSummaryCards({ overview }) {
  const total = overview?.total_tasks ?? 0;
  const completed = overview?.completed_tasks ?? 0;
  const pending = overview?.pending_tasks ?? 0;
  const overdue = overview?.overdue_tasks ?? 0;
  const completionPct = overview?.completion_percentage ?? 0;

  const cards = [
    {
      title: 'Total Tasks',
      value: total,
      subtitle: 'All-time created',
      icon: ListTodo,
      iconBg: 'bg-[#EAE0D2]',
      iconText: 'text-[#6F4E37]',
    },
    {
      title: 'Completed Tasks',
      value: completed,
      subtitle: `${completionPct}% of total`,
      icon: CheckCircle2,
      iconBg: 'bg-[#EEF3EE]',
      iconText: 'text-[#4D6B53]',
    },
    {
      title: 'Pending Tasks',
      value: pending,
      subtitle: 'To Do & In Progress',
      icon: Clock,
      iconBg: 'bg-[#F7EFE1]',
      iconText: 'text-[#946828]',
    },
    {
      title: 'Overdue Tasks',
      value: overdue,
      subtitle: 'Past due & incomplete',
      icon: AlertTriangle,
      iconBg: 'bg-[#F7EBE8]',
      iconText: 'text-[#9E4737]',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.title}
            className="bg-[#FFFDF9] rounded-xl border border-[#E4D8C8] p-5 shadow-card"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-[#817366]">
                {card.title}
              </span>
              <div className={`w-8 h-8 rounded-lg ${card.iconBg} flex items-center justify-center`}>
                <Icon className={`w-4 h-4 ${card.iconText}`} />
              </div>
            </div>
            <p className="mt-3 text-2xl font-bold tracking-tight text-[#33251D]">{card.value}</p>
            <p className="mt-1 text-xs text-[#817366]">{card.subtitle}</p>
          </div>
        );
      })}
    </div>
  );
}
