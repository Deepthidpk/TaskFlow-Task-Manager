import { Calendar, Clock, Edit3, Trash2, AlertCircle } from 'lucide-react';

const PRIORITY_STYLES = {
  Low: 'bg-slate-100 text-slate-700 border-slate-200',
  Medium: 'bg-amber-50 text-amber-700 border-amber-200',
  High: 'bg-rose-50 text-rose-700 border-rose-200',
};

const STATUS_STYLES = {
  'To Do': 'bg-slate-100 text-slate-700 border-slate-200',
  'In Progress': 'bg-indigo-50 text-indigo-700 border-indigo-200',
  Done: 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

function formatDate(dateStr) {
  if (!dateStr) return null;
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export default function TaskCard({
  task,
  onEdit,
  onDelete,
  onStatusChange,
  updatingStatus = false,
  viewMode = 'list',
}) {
  const isDone = task.status === 'Done';

  return (
    <div
      className={`group bg-white rounded-xl border p-5 shadow-card hover:shadow-card-hover transition-all duration-200 ${
        task.is_overdue
          ? 'border-rose-200 bg-rose-50/20'
          : 'border-slate-200/80 hover:border-slate-300'
      }`}
    >
      <div
        className={`flex ${
          viewMode === 'grid' ? 'flex-col gap-4' : 'flex-col sm:flex-row sm:items-start sm:justify-between gap-4'
        }`}
      >
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3
              className={`text-base font-semibold truncate ${
                isDone ? 'line-through text-slate-400' : 'text-slate-900'
              }`}
            >
              {task.title}
            </h3>
            {task.is_overdue && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-rose-100 text-rose-700 border border-rose-200">
                <AlertCircle className="w-3 h-3" />
                Overdue
              </span>
            )}
          </div>

          {task.description ? (
            <p className="mt-1.5 text-sm text-slate-600 line-clamp-2 leading-relaxed">
              {task.description}
            </p>
          ) : (
            <p className="mt-1.5 text-xs italic text-slate-400">No description provided</p>
          )}

          <div className="mt-3.5 flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                PRIORITY_STYLES[task.priority] || PRIORITY_STYLES.Medium
              }`}
            >
              {task.priority} Priority
            </span>

            <span
              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                STATUS_STYLES[task.status] || STATUS_STYLES['To Do']
              }`}
            >
              {task.status}
            </span>

            {task.due_date && (
              <span
                className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-md ${
                  task.is_overdue ? 'text-rose-700 bg-rose-50' : 'text-slate-500 bg-slate-50'
                }`}
              >
                <Calendar className="w-3.5 h-3.5" />
                Due {formatDate(task.due_date)}
              </span>
            )}

            <span className="inline-flex items-center gap-1 text-xs text-slate-400">
              <Clock className="w-3.5 h-3.5" />
              Created {formatDate(task.created_at)}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 pt-1 sm:pt-0">
          <select
            aria-label={`Change status for ${task.title}`}
            value={task.status}
            disabled={updatingStatus}
            onChange={(e) => onStatusChange(task, e.target.value)}
            className="text-xs font-medium rounded-lg border border-slate-200 bg-slate-50 hover:bg-white text-slate-700 px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-colors disabled:opacity-50 cursor-pointer"
          >
            <option value="To Do">To Do</option>
            <option value="In Progress">In Progress</option>
            <option value="Done">Done</option>
          </select>

          <button
            type="button"
            onClick={() => onEdit(task)}
            className="p-2 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
            title="Edit task"
            aria-label={`Edit ${task.title}`}
          >
            <Edit3 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => onDelete(task)}
            className="p-2 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors"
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
