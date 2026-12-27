import { History, X } from 'lucide-react';
import TaskActivityTimeline from './TaskActivityTimeline';

export default function TaskActivityModal({ task, onClose }) {
  if (!task) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#33251D]/40 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-[#FFFDF9] rounded-2xl border border-[#E4D8C8] shadow-card-hover max-w-lg w-full overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E4D8C8]">
          <div className="flex items-center gap-2 min-w-0">
            <History className="w-4 h-4 text-[#6F4E37] shrink-0" />
            <h2 className="text-base font-semibold text-[#33251D] truncate">
              Activity History
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-[#817366] hover:text-[#33251D] transition-colors"
            aria-label="Close activity history"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div className="px-3.5 py-2.5 rounded-xl bg-[#F5F0E8] border border-[#E4D8C8]">
            <p className="text-[11px] font-medium uppercase tracking-wider text-[#817366]">
              Task
            </p>
            <p className="text-sm font-semibold text-[#33251D] truncate">{task.title}</p>
          </div>

          <TaskActivityTimeline taskId={task.id} />
        </div>
      </div>
    </div>
  );
}
