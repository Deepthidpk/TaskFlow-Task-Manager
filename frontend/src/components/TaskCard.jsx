import { Calendar, Edit3, History, Trash2 } from 'lucide-react';

const PRIORITY_STYLES = {
  Low: 'bg-[#F5F0E8] text-[#817366] border-[#E4D8C8]',
  Medium: 'bg-[#F7EFE1] text-[#946828] border-[#E5D0AD]',
  High: 'bg-[#F7EBE8] text-[#9E4737] border-[#E3BFB8]',
};

const STATUS_STYLES = {
  'To Do': 'bg-[#EAE0D2]/70 text-[#6F4E37] border-[#D6C2A8]',
  'In Progress': 'bg-[#F7EFE1] text-[#946828] border-[#E5D0AD]',
  Done: 'bg-[#EEF3EE] text-[#4D6B53] border-[#C7D6C9]',
};

function formatDate(dateStr) {
  if (!dateStr) return 'No due date';
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export default function TaskCard({
  task,
  onEdit,
  onDelete,
  onViewActivity,
  onStatusChange,
  updatingStatus = false,
}) {
  const isDone = task.status === 'Done';

  return (
    <div
      className={`bg-[#FFFDF9] rounded-xl border px-5 py-4 transition-colors duration-150 hover:bg-[#FAF6EF] ${
        task.is_overdue ? 'border-[#E3BFB8]' : 'border-[#E4D8C8]'
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2.5 min-w-0">
            <h3
              className={`text-sm font-semibold truncate ${
                isDone ? 'line-through text-[#817366]' : 'text-[#33251D]'
              }`}
            >
              {task.title}
            </h3>
            {task.is_overdue && (
              <span className="shrink-0 px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#F7EBE8] text-[#9E4737] border border-[#E3BFB8]">
                Overdue
              </span>
            )}
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                PRIORITY_STYLES[task.priority] || PRIORITY_STYLES.Medium
              }`}
            >
              {task.priority}
            </span>

            <span
              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                STATUS_STYLES[task.status] || STATUS_STYLES['To Do']
              }`}
            >
              {task.status}
            </span>

            <span
              className={`inline-flex items-center gap-1.5 text-xs ${
                task.is_overdue ? 'text-[#9E4737] font-medium' : 'text-[#817366]'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              {formatDate(task.due_date)}
            </span>

            {task.category && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#F5F0E8] border border-[#E4D8C8] text-[#33251D]">
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: task.category.color || '#6F4E37' }}
                />
                {task.category.name}
              </span>
            )}

            {task.tags?.slice(0, 3).map((tag) => (
              <span
                key={tag.id}
                className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#EAE0D2]/60 text-[#6F4E37]"
              >
                #{tag.name}
              </span>
            ))}
            {task.tags?.length > 3 && (
              <span className="text-[11px] font-medium text-[#817366]">
                +{task.tags.length - 3}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <select
            aria-label={`Change status for ${task.title}`}
            value={task.status}
            disabled={updatingStatus}
            onChange={(e) => onStatusChange(task, e.target.value)}
            className="h-8 text-xs font-medium rounded-lg border border-[#E4D8C8] bg-[#F5F0E8] hover:bg-[#FFFDF9] text-[#33251D] px-2.5 focus:outline-none focus:ring-2 focus:ring-[#6F4E37]/15 focus:border-[#A07855] transition-colors disabled:opacity-50 cursor-pointer"
          >
            <option value="To Do">To Do</option>
            <option value="In Progress">In Progress</option>
            <option value="Done">Done</option>
          </select>

          {onViewActivity && (
            <button
              type="button"
              onClick={() => onViewActivity(task)}
              className="p-2 rounded-lg text-[#817366] hover:text-[#493323] hover:bg-[#EAE0D2]/60 transition-colors"
              title="Activity history"
              aria-label={`Activity history for ${task.title}`}
            >
              <History className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onClick={() => onEdit(task)}
            className="p-2 rounded-lg text-[#817366] hover:text-[#493323] hover:bg-[#EAE0D2]/60 transition-colors"
            title="Edit task"
            aria-label={`Edit ${task.title}`}
          >
            <Edit3 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => onDelete(task)}
            className="p-2 rounded-lg text-[#817366] hover:text-[#9E4737] hover:bg-[#F7EBE8] transition-colors"
            title="Delete task"
            aria-label={`Delete ${task.title}`}
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
