import { AlertCircle, Calendar } from 'lucide-react';

const PRIORITY_STYLES = {
  Low: 'bg-[#F5F0E8] text-[#817366] border-[#E4D8C8]',
  Medium: 'bg-[#F7EFE1] text-[#946828] border-[#E5D0AD]',
  High: 'bg-[#F7EBE8] text-[#9E4737] border-[#E3BFB8]',
};

function formatDate(dateStr) {
  if (!dateStr) return 'N/A';
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export default function OverdueTasksSection({ overdueList, onSelectTask }) {
  const count = overdueList?.length ?? 0;

  return (
    <div className="bg-[#FFFDF9] rounded-2xl border border-[#E4D8C8] p-6 shadow-card flex flex-col">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-base font-semibold text-[#33251D]">Overdue Tasks</h2>
          <p className="text-xs text-[#817366] mt-0.5">
            Click any overdue task to edit or update its due date
          </p>
        </div>
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#F7EBE8] text-[#9E4737] border border-[#E3BFB8]">
          <AlertCircle className="w-3.5 h-3.5" />
          {count}
        </span>
      </div>

      {count === 0 ? (
        <div className="flex-1 flex items-center justify-center rounded-xl border border-dashed border-[#D6C2A8] p-8 text-center">
          <p className="text-xs text-[#817366]">All caught up! No overdue tasks.</p>
        </div>
      ) : (
        <ul className="divide-y divide-[#E4D8C8] max-h-72 overflow-y-auto pr-1">
          {overdueList.map((task) => (
            <li key={task.id} className="py-3 first:pt-0 last:pb-0">
              <button
                type="button"
                onClick={() => onSelectTask(task)}
                className="w-full text-left flex items-center justify-between gap-3 p-2 -mx-2 rounded-xl hover:bg-[#F5F0E8] transition-colors"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[#33251D] truncate">{task.title}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#817366]">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      {formatDate(task.due_date)}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-medium border ${
                        PRIORITY_STYLES[task.priority] || PRIORITY_STYLES.Medium
                      }`}
                    >
                      {task.priority}
                    </span>
                  </div>
                </div>

                <span className="shrink-0 px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#F7EBE8] text-[#9E4737] border border-[#E3BFB8]">
                  {task.days_overdue}d overdue
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
