import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Circle,
  Clock,
  ListTodo,
  Plus,
} from 'lucide-react';
import { taskService } from '../services/taskService';
import { extractApiError } from '../services/api';
import { useToast } from '../context/ToastContext';
import StatCard from '../components/StatCard';
import TaskFormModal from '../components/TaskFormModal';
import { SkeletonCard } from '../components/LoadingSpinner';

function formatShortDate(dateStr) {
  if (!dateStr) return 'No due date';
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export default function Dashboard() {
  const { showToast } = useToast();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [createOpen, setCreateOpen] = useState(false);

  const fetchStats = useCallback(async () => {
    try {
      setError('');
      const data = await taskService.getDashboardStats();
      setStats(data);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load dashboard statistics.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  const handleCreateTask = async (payload) => {
    await taskService.createTask(payload);
    showToast('Task created successfully.', 'success');
    await fetchStats();
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="h-8 w-48 bg-slate-200 rounded animate-pulse" />
          <div className="h-10 w-32 bg-slate-200 rounded-lg animate-pulse" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-xl border border-rose-200 p-6 text-center">
        <AlertCircle className="w-8 h-8 text-rose-500 mx-auto mb-2" />
        <p className="text-sm font-medium text-slate-800">{error}</p>
        <button
          type="button"
          onClick={fetchStats}
          className="mt-4 px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700"
        >
          Retry
        </button>
      </div>
    );
  }

  const total = stats?.total_tasks ?? 0;
  const todo = stats?.todo_count ?? 0;
  const inProgress = stats?.in_progress_count ?? 0;
  const completed = stats?.completed_count ?? 0;
  const overdue = stats?.overdue_count ?? 0;
  const completionPct = stats?.completion_percentage ?? 0;

  const todoPct = total > 0 ? Math.round((todo / total) * 100) : 0;
  const inProgressPct = total > 0 ? Math.round((inProgress / total) * 100) : 0;
  const completedPct = total > 0 ? Math.max(0, 100 - todoPct - inProgressPct) : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Dashboard</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Real-time overview of your tasks, progress, and deadlines.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-xs transition-colors"
        >
          <Plus className="w-4 h-4" />
          New Task
        </button>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="Total Tasks"
          value={total}
          subtitle={`${overdue} overdue`}
          icon={ListTodo}
          tone="indigo"
        />
        <StatCard
          title="To Do"
          value={todo}
          subtitle="Waiting to start"
          icon={Circle}
          tone="slate"
        />
        <StatCard
          title="In Progress"
          value={inProgress}
          subtitle="Currently active"
          icon={Clock}
          tone="amber"
        />
        <StatCard
          title="Completed"
          value={completed}
          subtitle={`${completionPct}% completion rate`}
          icon={CheckCircle2}
          tone="emerald"
        />
      </div>

      {/* Progress & Status Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200/80 p-6 shadow-card">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-semibold text-slate-900">Overall Completion</h2>
            <span className="text-sm font-bold text-indigo-600">{completionPct}%</span>
          </div>
          <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-indigo-600 rounded-full transition-all duration-500"
              style={{ width: `${completionPct}%` }}
            />
          </div>
          <p className="mt-3 text-xs text-slate-500">
            {completed} of {total} {total === 1 ? 'task' : 'tasks'} marked as Done.
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200/80 p-6 shadow-card">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-semibold text-slate-900">Status Distribution</h2>
            <span className="text-xs text-slate-500">{total} total</span>
          </div>
          <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden flex">
            {total > 0 && (
              <>
                <div
                  className="bg-slate-400 h-full transition-all duration-500"
                  style={{ width: `${todoPct}%` }}
                  title={`To Do: ${todo}`}
                />
                <div
                  className="bg-indigo-500 h-full transition-all duration-500"
                  style={{ width: `${inProgressPct}%` }}
                  title={`In Progress: ${inProgress}`}
                />
                <div
                  className="bg-emerald-500 h-full transition-all duration-500"
                  style={{ width: `${completedPct}%` }}
                  title={`Done: ${completed}`}
                />
              </>
            )}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-slate-400" />
              To Do ({todo})
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-indigo-500" />
              In Progress ({inProgress})
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
              Done ({completed})
            </span>
          </div>
        </div>
      </div>

      {/* Recent Tasks, Upcoming Deadlines & Overdue */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Tasks */}
        <div className="lg:col-span-1 bg-white rounded-xl border border-slate-200/80 p-5 shadow-card flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-slate-900">Recent Tasks</h2>
            <Link
              to="/tasks"
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            >
              View all <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {stats?.recent_tasks?.length ? (
            <ul className="space-y-2.5 flex-1">
              {stats.recent_tasks.map((task) => (
                <li
                  key={task.id}
                  className="p-3 rounded-lg border border-slate-100 bg-slate-50/60 flex items-center justify-between gap-2"
                >
                  <span className="text-sm font-medium text-slate-800 truncate">{task.title}</span>
                  <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-600 shrink-0">
                    {task.status}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-400 py-6 text-center">No tasks created yet.</p>
          )}
        </div>

        {/* Upcoming Deadlines */}
        <div className="lg:col-span-1 bg-white rounded-xl border border-slate-200/80 p-5 shadow-card flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-slate-900">Upcoming Deadlines</h2>
            <Calendar className="w-4 h-4 text-slate-400" />
          </div>
          {stats?.upcoming_tasks?.length ? (
            <ul className="space-y-2.5 flex-1">
              {stats.upcoming_tasks.map((task) => (
                <li
                  key={task.id}
                  className="p-3 rounded-lg border border-slate-100 bg-slate-50/60 flex items-center justify-between gap-2"
                >
                  <span className="text-sm font-medium text-slate-800 truncate">{task.title}</span>
                  <span className="text-xs font-medium text-indigo-600 shrink-0">
                    {formatShortDate(task.due_date)}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-400 py-6 text-center">No upcoming deadlines.</p>
          )}
        </div>

        {/* Overdue Tasks */}
        <div className="lg:col-span-1 bg-white rounded-xl border border-slate-200/80 p-5 shadow-card flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-slate-900">Overdue Tasks</h2>
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
              {overdue}
            </span>
          </div>
          {stats?.overdue_tasks?.length ? (
            <ul className="space-y-2.5 flex-1">
              {stats.overdue_tasks.map((task) => (
                <li
                  key={task.id}
                  className="p-3 rounded-lg border border-rose-100 bg-rose-50/40 flex items-center justify-between gap-2"
                >
                  <span className="text-sm font-medium text-slate-800 truncate">{task.title}</span>
                  <span className="text-xs font-medium text-rose-600 shrink-0">
                    {formatShortDate(task.due_date)}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-400 py-6 text-center">
              All caught up! No overdue tasks.
            </p>
          )}
        </div>
      </div>

      <TaskFormModal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        onSubmit={handleCreateTask}
      />
    </div>
  );
}
