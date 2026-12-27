import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRightLeft,
  CheckCircle2,
  Pencil,
  PlusCircle,
} from 'lucide-react';
import { taskService } from '../services/taskService';
import { extractApiError } from '../services/api';
import { LoadingSpinner } from './LoadingSpinner';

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

export default function TaskActivityTimeline({ taskId }) {
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchActivity = useCallback(async () => {
    if (!taskId) return;
    setLoading(true);
    setError('');
    try {
      const data = await taskService.getTaskActivity(taskId);
      setActivities(data.results || data || []);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load activity history.'));
    } finally {
      setLoading(false);
    }
  }, [taskId]);

  useEffect(() => {
    fetchActivity();
  }, [fetchActivity]);

  if (loading) {
    return (
      <div className="py-8 flex flex-col items-center justify-center gap-2">
        <LoadingSpinner size="md" />
        <p className="text-xs text-[#817366]">Loading activity history...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 rounded-xl bg-[#F7EBE8] border border-[#E3BFB8] text-center">
        <AlertCircle className="w-5 h-5 text-[#9E4737] mx-auto mb-1.5" />
        <p className="text-xs font-medium text-[#9E4737]">{error}</p>
        <button
          type="button"
          onClick={fetchActivity}
          className="mt-2.5 px-3 py-1 text-xs font-semibold text-[#FFFDF9] bg-[#493323] rounded-md hover:bg-[#33251D]"
        >
          Retry
        </button>
      </div>
    );
  }

  if (activities.length === 0) {
    return (
      <div className="py-8 text-center rounded-xl border border-dashed border-[#D6C2A8]">
        <p className="text-xs text-[#817366]">No activity recorded yet.</p>
      </div>
    );
  }

  return (
    <div className="max-h-64 overflow-y-auto pr-1">
      <ol className="relative ml-3 border-l border-[#E4D8C8] space-y-4 py-1">
        {activities.map((item) => {
          const meta = ACTION_META[item.action_type] || ACTION_META.UPDATED;
          const Icon = meta.icon;

          return (
            <li key={item.id} className="pl-6 relative">
              <span
                className={`absolute -left-3.5 top-0.5 w-7 h-7 rounded-full border border-[#E4D8C8] ${meta.iconBg} flex items-center justify-center`}
              >
                <Icon className={`w-3.5 h-3.5 ${meta.iconColor}`} />
              </span>

              <div className="space-y-0.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#33251D]">{meta.label}</span>
                  <time className="text-[11px] text-[#817366]">
                    {formatActivityTimestamp(item.created_at)}
                  </time>
                </div>
                <p className="text-xs text-[#6F4E37] leading-relaxed">{item.description}</p>
                {item.actor_name && (
                  <p className="text-[11px] text-[#817366]">By {item.actor_name}</p>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
