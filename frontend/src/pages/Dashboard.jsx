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
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import StatCard from '../components/StatCard';
import TaskFormModal from '../components/TaskFormModal';
import { SkeletonCard } from '../components/LoadingSpinner';

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

function formatShortDate(dateStr) {
  if (!dateStr) return 'No due date';
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export default function Dashboard() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [createOpen, setCreateOpen] = useState(false);

  const todayLabel = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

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
          <div className="space-y-2">
            <div className="h-6 w-56 bg-tf-secondary rounded animate-pulse" />
            <div className="h-4 w-36 bg-tf-secondary rounded animate-pulse" />
          </div>
          <div className="h-10 w-28 bg-tf-secondary rounded-lg animate-pulse" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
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
      <div className="bg-tf-card rounded-xl border border-tf-terracotta-border p-6 text-center">
        <AlertCircle className="w-7 h-7 text-tf-terracotta mx-auto mb-2" />
        <p className="text-sm font-medium text-tf-text">{error}</p>
        <button
          type="button"
          onClick={fetchStats}
          className="mt-4 px-4 py-2 text-sm font-semibold text-tf-card bg-tf-brown-dark rounded-lg hover:bg-tf-brown"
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
  const completionPct = stats?.completion_percentage ?? 0;
  const firstName = user?.full_name?.split(' ')[0] || 'there';

  return (
    <div className="space-y-8">
      {/* A. Dashboard Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-tf-text">
            {getGreeting()}, {firstName}
          </h1>
          <p className="text-sm text-tf-muted mt-1">{todayLabel}</p>
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-tf-card bg-tf-brown-dark hover:bg-tf-brown rounded-lg shadow-card transition-colors shrink-0"
        >
          <Plus className="w-4 h-4" />
          Add Task
        </button>
      </div>

      {/* B. Statistics (4 essential cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <StatCard title="Total Tasks" value={total} icon={ListTodo} tone="brown" />
        <StatCard title="To Do" value={todo} icon={Circle} tone="muted" />
        <StatCard title="In Progress" value={inProgress} icon={Clock} tone="amber" />
        <StatCard title="Completed" value={completed} icon={CheckCircle2} tone="sage" />
      </div>

      {/* C. Task Overview */}
      <div className="bg-tf-card rounded-xl border border-tf-border p-6 shadow-card">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-tf-text">Task Completion Progress</h2>
          <span className="text-sm font-semibold text-tf-brown">{completionPct}%</span>
        </div>
        <div className="w-full h-2.5 bg-tf-secondary rounded-full overflow-hidden">
          <div
            className="h-full bg-tf-brown rounded-full transition-all duration-500"
            style={{ width: `${completionPct}%` }}
          />
        </div>
        <p className="mt-3 text-xs text-tf-muted">
          {completed} of {total} {total === 1 ? 'task' : 'tasks'} completed
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Tasks */}
        <div className="bg-tf-card rounded-xl border border-tf-border p-6 shadow-card flex flex-col">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-sm font-semibold text-tf-text">Recent Tasks</h2>
            <Link
              to="/tasks"
              className="inline-flex items-center gap-1 text-xs font-semibold text-tf-brown hover:text-tf-brown-dark"
            >
              View all <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {stats?.recent_tasks?.length ? (
            <ul className="divide-y divide-tf-border">
              {stats.recent_tasks.map((task) => (
                <li
                  key={task.id}
                  className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                >
                  <span className="text-sm font-medium text-tf-text truncate">{task.title}</span>
                  <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-tf-bg border border-tf-border text-tf-muted shrink-0">
                    {task.status}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-tf-muted py-8 text-center">No tasks created yet.</p>
          )}
        </div>

        {/* Upcoming Deadlines */}
        <div className="bg-tf-card rounded-xl border border-tf-border p-6 shadow-card flex flex-col">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-sm font-semibold text-tf-text">Upcoming Deadlines</h2>
            <Calendar className="w-4 h-4 text-tf-brown-soft" />
          </div>
          {stats?.upcoming_tasks?.length ? (
            <ul className="divide-y divide-tf-border">
              {stats.upcoming_tasks.map((task) => (
                <li
                  key={task.id}
                  className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                >
                  <span className="text-sm font-medium text-tf-text truncate">{task.title}</span>
                  <span className="text-xs font-medium text-tf-brown shrink-0">
                    {formatShortDate(task.due_date)}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-tf-muted py-8 text-center">No upcoming deadlines.</p>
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
