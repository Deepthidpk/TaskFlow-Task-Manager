import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRightLeft,
  CheckCircle2,
  History,
  Pencil,
  PlusCircle,
} from 'lucide-react';
import { taskService } from '../services/taskService';
import { extractApiError } from '../services/api';
import { LoadingSpinner } from '../components/LoadingSpinner';

const ACTION_FILTERS = [
  { id: '', label: 'All Activity' },
  { id: 'CREATED', label: 'Created' },
  { id: 'UPDATED', label: 'Updated' },
  { id: 'STATUS_CHANGED', label: 'Status Changed' },
  { id: 'COMPLETED', label: 'Completed' },
];

const ACTION_META = {
  CREATED: {
    label: 'Task Created',
    icon: PlusCircle,
    iconBg: 'bg-[#EAE0D2]',
    iconColor: 'text-[#6F4E37]',
  },
  UPDATED: {
    label: 'Task Updated',
    icon: Pencil,
    iconBg: 'bg-[#F7EFE1]',
    iconColor: 'text-[#946828]',
  },
  STATUS_CHANGED: {
    label: 'Status Changed',
    icon: ArrowRightLeft,
    iconBg: 'bg-[#EAE0D2]',
    iconColor: 'text-[#493323]',
  },
  COMPLETED: {
    label: 'Task Completed',
    icon: CheckCircle2,
    iconBg: 'bg-[#EEF3EE]',
    iconColor: 'text-[#4D6B53]',
  },
};

function formatActivityTimestamp(isoString) {
  if (!isoString) return '';
  return new Date(isoString).toLocaleString('en-US', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export default function ActivityHistory() {
  const [activities, setActivities] = useState([]);
  const [actionFilter, setActionFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [hasNext, setHasNext] = useState(false);
  const [hasPrev, setHasPrev] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchFeed = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await taskService.getAllActivity({
        action_type: actionFilter,
        page,
      });
      setActivities(data.results || []);
      setTotalCount(data.count || 0);
      setHasNext(Boolean(data.next));
      setHasPrev(Boolean(data.previous));
    } catch (err) {
      setError(extractApiError(err, 'Failed to load task activity history.'));
    } finally {
      setLoading(false);
    }
  }, [actionFilter, page]);

  useEffect(() => {
    fetchFeed();
  }, [fetchFeed]);

  return (
    <div className="space-y-6">
      {/* Header + Action Filter */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#33251D]">Activity History</h1>
          <p className="text-sm text-[#817366] mt-0.5">
            {totalCount} {totalCount === 1 ? 'recorded event' : 'recorded events'} across your
            tasks
          </p>
        </div>

        <div
          className="inline-flex flex-wrap items-center rounded-xl border border-[#E4D8C8] bg-[#FFFDF9] p-1 shadow-card self-start lg:self-auto"
          role="group"
          aria-label="Filter by action type"
        >
          {ACTION_FILTERS.map((item) => (
            <button
              key={item.id || 'all'}
              type="button"
              onClick={() => {
                setActionFilter(item.id);
                setPage(1);
              }}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                actionFilter === item.id
                  ? 'bg-[#493323] text-[#FFFDF9]'
                  : 'text-[#6F4E37] hover:text-[#33251D] hover:bg-[#F5F0E8]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Timeline Card */}
      <div className="bg-[#FFFDF9] rounded-2xl border border-[#E4D8C8] p-6 shadow-card">
        {loading ? (
          <div className="py-12 flex flex-col items-center justify-center gap-2">
            <LoadingSpinner size="md" />
            <p className="text-xs text-[#817366]">Loading activity history...</p>
          </div>
        ) : error ? (
          <div className="py-8 text-center">
            <AlertCircle className="w-7 h-7 text-[#9E4737] mx-auto mb-2" />
            <p className="text-sm font-medium text-[#9E4737]">{error}</p>
            <button
              type="button"
              onClick={fetchFeed}
              className="mt-4 px-4 py-2 text-sm font-medium text-[#FFFDF9] bg-[#493323] rounded-lg hover:bg-[#33251D]"
            >
              Retry
            </button>
          </div>
        ) : activities.length === 0 ? (
          <div className="py-12 text-center">
            <div className="w-11 h-11 rounded-xl bg-[#EAE0D2] flex items-center justify-center mx-auto mb-3">
              <History className="w-5 h-5 text-[#6F4E37]" />
            </div>
            <p className="text-sm font-semibold text-[#33251D]">No activity recorded yet.</p>
            <p className="text-xs text-[#817366] mt-1">
              Create, edit, or complete tasks to see your audit timeline here.
            </p>
          </div>
        ) : (
          <ol className="relative ml-3 border-l border-[#E4D8C8] space-y-6 py-1">
            {activities.map((item) => {
              const meta = ACTION_META[item.action_type] || ACTION_META.UPDATED;
              const Icon = meta.icon;

              return (
                <li key={item.id} className="pl-7 relative">
                  <span
                    className={`absolute -left-4 top-0.5 w-8 h-8 rounded-full border border-[#E4D8C8] ${meta.iconBg} flex items-center justify-center`}
                  >
                    <Icon className={`w-4 h-4 ${meta.iconColor}`} />
                  </span>

                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-1.5">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-[#33251D]">{meta.label}</span>
                        {item.task_title && (
                          <span className="text-xs font-medium px-2 py-0.5 rounded-md bg-[#F5F0E8] border border-[#E4D8C8] text-[#6F4E37] truncate max-w-xs">
                            {item.task_title}
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-[#6F4E37] leading-relaxed">{item.description}</p>
                      {item.actor_name && (
                        <p className="text-xs text-[#817366]">By {item.actor_name}</p>
                      )}
                    </div>

                    <time className="text-xs text-[#817366] shrink-0">
                      {formatActivityTimestamp(item.created_at)}
                    </time>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </div>

      {/* Pagination */}
      {(hasPrev || hasNext) && (
        <div className="flex items-center justify-between pt-1">
          <button
            type="button"
            disabled={!hasPrev}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="px-4 py-2 text-sm font-medium text-[#33251D] bg-[#FFFDF9] border border-[#E4D8C8] rounded-lg hover:bg-[#EAE0D2]/50 disabled:opacity-40"
          >
            Previous
          </button>
          <span className="text-xs font-medium text-[#817366]">Page {page}</span>
          <button
            type="button"
            disabled={!hasNext}
            onClick={() => setPage((p) => p + 1)}
            className="px-4 py-2 text-sm font-medium text-[#33251D] bg-[#FFFDF9] border border-[#E4D8C8] rounded-lg hover:bg-[#EAE0D2]/50 disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
