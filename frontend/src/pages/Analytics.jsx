import { useCallback, useEffect, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { taskService } from '../services/taskService';
import { extractApiError } from '../services/api';
import { useToast } from '../context/ToastContext';
import { SkeletonCard, SkeletonTaskRow } from '../components/LoadingSpinner';
import TaskFormModal from '../components/TaskFormModal';
import AnalyticsSummaryCards from '../components/analytics/AnalyticsSummaryCards';
import DailyProductivitySection from '../components/analytics/DailyProductivitySection';
import WeeklyProductivitySection from '../components/analytics/WeeklyProductivitySection';
import StatusDistributionChart from '../components/analytics/StatusDistributionChart';
import OverdueTasksSection from '../components/analytics/OverdueTasksSection';

const DATE_RANGES = [
  { id: '7d', label: 'Last 7 Days' },
  { id: '30d', label: 'Last 30 Days' },
  { id: 'month', label: 'This Month' },
  { id: 'year', label: 'This Year' },
];

export default function Analytics() {
  const { showToast } = useToast();

  const [range, setRange] = useState('7d');
  const [weekOffset, setWeekOffset] = useState(0);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [editingTask, setEditingTask] = useState(null);

  const fetchAnalytics = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await taskService.getAnalytics({
        range,
        week_offset: weekOffset,
      });
      setData(res);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load productivity analytics.'));
    } finally {
      setLoading(false);
    }
  }, [range, weekOffset]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  const handleUpdateTask = async (payload) => {
    if (!editingTask) return;
    await taskService.updateTask(editingTask.id, payload);
    showToast('Task updated successfully.', 'success');
    await fetchAnalytics();
  };

  return (
    <div className="space-y-6">
      {/* Header + Date-Range Filter */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#33251D]">
            Productivity Analytics
          </h1>
          <p className="text-sm text-[#817366] mt-0.5">
            Track your daily, weekly, and overall task completion metrics.
          </p>
        </div>

        <div
          className="inline-flex flex-wrap items-center rounded-xl border border-[#E4D8C8] bg-[#FFFDF9] p-1 shadow-card self-start lg:self-auto"
          role="group"
          aria-label="Date range filter"
        >
          {DATE_RANGES.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setRange(item.id)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                range === item.id
                  ? 'bg-[#493323] text-[#FFFDF9]'
                  : 'text-[#6F4E37] hover:text-[#33251D] hover:bg-[#F5F0E8]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {loading && !data ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <SkeletonTaskRow />
            <SkeletonTaskRow />
          </div>
        </div>
      ) : error ? (
        <div className="bg-[#FFFDF9] rounded-2xl border border-[#E3BFB8] p-8 text-center">
          <AlertCircle className="w-7 h-7 text-[#9E4737] mx-auto mb-2" />
          <p className="text-sm font-medium text-[#9E4737]">{error}</p>
          <button
            type="button"
            onClick={fetchAnalytics}
            className="mt-4 px-4 py-2 text-sm font-medium text-[#FFFDF9] bg-[#493323] rounded-lg hover:bg-[#33251D]"
          >
            Retry
          </button>
        </div>
      ) : (
        <>
          {/* All-Time Summary Cards */}
          <AnalyticsSummaryCards overview={data?.overview} />

          {/* Date-Range Summary Strip */}
          <div className="bg-[#EAE0D2]/55 rounded-xl border border-[#E4D8C8] px-5 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
            <span className="font-medium text-[#6F4E37]">
              Selected Range ({DATE_RANGES.find((r) => r.id === range)?.label}):{' '}
              <strong className="text-[#33251D]">
                {data?.range_summary?.created_in_range ?? 0} created
              </strong>{' '}
              ·{' '}
              <strong className="text-[#4D6B53]">
                {data?.range_summary?.completed_in_range ?? 0} completed
              </strong>
            </span>
            <span className="text-[#817366]">
              Summary cards above reflect all-time totals
            </span>
          </div>

          {/* Daily & Weekly Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <DailyProductivitySection daily={data?.daily} range={range} />
            <WeeklyProductivitySection
              weekly={data?.weekly}
              weekOffset={weekOffset}
              onPrevWeek={() => setWeekOffset((w) => w - 1)}
              onNextWeek={() => setWeekOffset((w) => Math.min(0, w + 1))}
              onCurrentWeek={() => setWeekOffset(0)}
            />
          </div>

          {/* Status Distribution & Overdue Tasks */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <StatusDistributionChart
              distribution={data?.status_distribution}
              overview={data?.overview}
            />
            <OverdueTasksSection
              overdueList={data?.overdue_list}
              onSelectTask={(task) => setEditingTask(task)}
            />
          </div>
        </>
      )}

      <TaskFormModal
        isOpen={Boolean(editingTask)}
        task={editingTask}
        onClose={() => setEditingTask(null)}
        onSubmit={handleUpdateTask}
      />
    </div>
  );
}
