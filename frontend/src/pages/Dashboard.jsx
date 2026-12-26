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
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { taskService } from '../services/taskService';
import { extractApiError } from '../services/api';
import StatCard from '../components/StatCard';
import TaskFormModal from '../components/TaskFormModal';
import { SkeletonCard } from '../components/LoadingSpinner';

function getTimeGreeting() {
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

const STATUS_BADGE = {
  'To Do': 'bg-[#EAE0D2]/70 text-[#6F4E37] border-[#D6C2A8]',
  'In Progress': 'bg-[#F7EFE1] text-[#946828] border-[#E5D0AD]',
  Done: 'bg-[#EEF3EE] text-[#4D6B53] border-[#C7D6C9]',
};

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
          <div className="h-8 w-56 bg-[#EAE0D2] rounded animate-pulse" />
          <div className="h-10 w-28 bg-[#EAE0D2] rounded-lg animate-pulse" />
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
      <div className="bg-[#FFFDF9] rounded-xl border border-[#E3BFB8] p-6 text-center">
        <AlertCircle className="w-7 h-7 text-[#9E4737] mx-auto mb-2" />
        <p className="text-sm font-medium text-[#33251D]">{error}</p>
        <button
          type="button"
          onClick={fetchStats}
          className="mt-4 px-4 py-2 text-sm font-medium text-[#FFFDF9] bg-[#493323] rounded-lg hover:bg-[#33251D]"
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

  return (
    <div className="space-y-6">
      {/* A. Dashboard Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#33251D]">
            {getTimeGreeting()}, {user?.full_name?.split(' ')[0] || 'there'}
          </h1>
          <p className="text-sm text-[#817366] mt-0.5">{todayLabel}</p>
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#FFFDF9] bg-[#493323] hover:bg-[#33251D] rounded-xl transition-colors"
        >
          <Plus className="w-4 h-4" />
          Add Task
        </button>
      </div>

      {/* B. Four Essential Statistics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard title="Total Tasks" value={total} icon={ListTodo} tone="brown" />
        <StatCard title="To Do" value={todo} icon={Circle} tone="beige" />
        <StatCard title="In Progress" value={inProgress} icon={Clock} tone="amber" />
        <StatCard title="Completed" value={completed} icon={CheckCircle2} tone="sage" />
      </div>

      {/* C. Task Overview */}
      <div className="bg-[#FFFDF9] rounded-xl border border-[#E4D8C8] p-6 shadow-card">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-[#33251D]">Task Completion Progress</h2>
          <span className="text-sm font-bold text-[#6F4E37]">{completionPct}%</span>
        </div>
        <div className="w-full h-2.5 bg-[#EAE0D2] rounded-full overflow-hidden">
          <div
            className="h-full bg-[#6F4E37] rounded-full transition-all duration-500"
            style={{ width: `${completionPct}%` }}
          />
        </div>
        <p className="mt-2.5 text-xs text-[#817366]">
          {completed} of {total} {total === 1 ? 'task' : 'tasks'} completed
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Tasks */}
        <div className="bg-[#FFFDF9] rounded-xl border border-[#E4D8C8] p-5 shadow-card flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-[#33251D]">Recent Tasks</h2>
            <Link
              to="/tasks"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#6F4E37] hover:text-[#493323]"
            >
              View all <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {stats?.recent_tasks?.length ? (
            <ul className="divide-y divide-[#E4D8C8]">
              {stats.recent_tasks.map((task) => (
                <li
                  key={task.id}
                  className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                >
                  <span className="text-sm font-medium text-[#33251D] truncate">{task.title}</span>
                  <span
                    className={`text-[11px] font-medium px-2.5 py-0.5 rounded-full border shrink-0 ${
                      STATUS_BADGE[task.status] || STATUS_BADGE['To Do']
                    }`}
                  >
                    {task.status}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-[#817366] py-6 text-center">No tasks created yet.</p>
          )}
        </div>

        {/* Upcoming Deadlines */}
        <div className="bg-[#FFFDF9] rounded-xl border border-[#E4D8C8] p-5 shadow-card flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-[#33251D]">Upcoming Deadlines</h2>
            <Calendar className="w-4 h-4 text-[#817366]" />
          </div>
          {stats?.upcoming_tasks?.length ? (
            <ul className="divide-y divide-[#E4D8C8]">
              {stats.upcoming_tasks.map((task) => (
                <li
                  key={task.id}
                  className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                >
                  <span className="text-sm font-medium text-[#33251D] truncate">{task.title}</span>
                  <span className="text-xs font-medium text-[#6F4E37] shrink-0">
                    {formatShortDate(task.due_date)}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-[#817366] py-6 text-center">No upcoming deadlines.</p>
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
