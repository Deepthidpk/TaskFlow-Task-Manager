import { Calendar, Edit3, Trash2 } from 'lucide-react';

const PRIORITY_STYLES = {
  Low: 'bg-tf-sage-bg text-tf-sage border-tf-sage-border',
  Medium: 'bg-tf-amber-bg text-tf-amber border-tf-amber-border',
  High: 'bg-tf-terracotta-bg text-tf-terracotta border-tf-terracotta-border',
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
  onStatusChange,
  updatingStatus = false,
  viewMode = 'list',
}) {
  const isDone = task.status === 'Done';

  return (
    <div
      className={`bg-tf-card rounded-xl border px-5 py-4 shadow-card hover:shadow-card-hover transition-all duration-150 ${
        task.is_overdue ? 'border-tf-terracotta-border' : 'border-tf-border hover:border-tf-accent'
      }`}
    >
      <div
        className={`flex ${
          viewMode === 'grid'
            ? 'flex-col gap-3.5'
            : 'flex-col sm:flex-row sm:items-center sm:justify-between gap-3'
        }`}
      >
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 min-w-0">
            <h3
              className={`text-sm font-semibold truncate ${
                isDone ? 'line-through text-tf-muted' : 'text-tf-text'
              }`}
            >
              {task.title}
            </h3>
            {task.is_overdue && (
              <span className="shrink-0 px-2 py-0.5 rounded-full text-[11px] font-medium bg-tf-terracotta-bg text-tf-terracotta border border-tf-terracotta-border">
                Overdue
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <span
            className={`inline-flex items-center gap-1.5 text-xs ${
              task.is_overdue ? 'text-tf-terracotta font-medium' : 'text-tf-muted'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            {formatDate(task.due_date)}
          </span>

          <span
            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${
              PRIORITY_STYLES[task.priority] || PRIORITY_STYLES.Medium
            }`}
          >
            {task.priority}
          </span>

          <select
            aria-label={`Change status for ${task.title}`}
            value={task.status}
            disabled={updatingStatus}
            onChange={(e) => onStatusChange(task, e.target.value)}
            className="text-xs font-medium rounded-lg border border-tf-border bg-tf-bg hover:bg-tf-secondary/60 text-tf-text px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-tf-brown/15 focus:border-tf-brown transition-colors disabled:opacity-50 cursor-pointer"
          >
            <option value="To Do">To Do</option>
            <option value="In Progress">In Progress</option>
            <option value="Done">Done</option>
          </select>

          <div className="flex items-center gap-1 pl-1 border-l border-tf-border">
            <button
              type="button"
              onClick={() => onEdit(task)}
              className="p-1.5 rounded-lg text-tf-muted hover:text-tf-brown-dark hover:bg-tf-secondary transition-colors"
              title="Edit task"
              aria-label={`Edit ${task.title}`}
            >
              <Edit3 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onDelete(task)}
              className="p-1.5 rounded-lg text-tf-muted hover:text-tf-terracotta hover:bg-tf-terracotta-bg transition-colors"
              title="Delete task"
              aria-label={`Delete ${task.title}`}
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
