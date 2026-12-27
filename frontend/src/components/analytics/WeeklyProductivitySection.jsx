import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

export default function WeeklyProductivitySection({
  weekly,
  weekOffset,
  onPrevWeek,
  onNextWeek,
  onCurrentWeek,
}) {
  const days = weekly?.days || [];
  const hasAnyPoints = days.some((d) => d.completed > 0 || d.created > 0);

  return (
    <div className="bg-[#FFFDF9] rounded-2xl border border-[#E4D8C8] p-6 shadow-card space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-[#33251D]">Weekly Productivity</h2>
          <p className="text-xs text-[#817366] mt-0.5">{weekly?.week_label || 'Current Week'}</p>
        </div>

        <div className="inline-flex items-center rounded-lg border border-[#E4D8C8] bg-[#F5F0E8] p-0.5 self-start sm:self-auto">
          <button
            type="button"
            onClick={onPrevWeek}
            className="p-1.5 rounded-md text-[#6F4E37] hover:text-[#33251D] hover:bg-[#FFFDF9] transition-colors"
            aria-label="Previous week"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onCurrentWeek}
            disabled={weekOffset === 0}
            className="px-2.5 py-1 text-xs font-semibold text-[#33251D] hover:bg-[#FFFDF9] rounded-md transition-colors disabled:opacity-50"
          >
            Current Week
          </button>
          <button
            type="button"
            onClick={onNextWeek}
            disabled={weekOffset >= 0}
            className="p-1.5 rounded-md text-[#6F4E37] hover:text-[#33251D] hover:bg-[#FFFDF9] transition-colors disabled:opacity-40"
            aria-label="Next week"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Weekly Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3 rounded-xl bg-[#F5F0E8] border border-[#E4D8C8]">
          <p className="text-[11px] font-medium text-[#817366]">Created</p>
          <p className="mt-1 text-lg font-bold text-[#33251D]">{weekly?.created_this_week ?? 0}</p>
        </div>
        <div className="p-3 rounded-xl bg-[#EEF3EE] border border-[#C7D6C9]">
          <p className="text-[11px] font-medium text-[#4D6B53]">Completed</p>
          <p className="mt-1 text-lg font-bold text-[#33251D]">
            {weekly?.completed_this_week ?? 0}
          </p>
        </div>
        <div className="p-3 rounded-xl bg-[#F7EFE1] border border-[#E5D0AD]">
          <p className="text-[11px] font-medium text-[#946828]">Pending</p>
          <p className="mt-1 text-lg font-bold text-[#33251D]">{weekly?.pending_now ?? 0}</p>
        </div>
        <div className="p-3 rounded-xl bg-[#EAE0D2]/70 border border-[#D6C2A8]">
          <p className="text-[11px] font-medium text-[#6F4E37]">Weekly Rate</p>
          <p className="mt-1 text-lg font-bold text-[#33251D]">
            {weekly?.weekly_completion_percentage ?? 0}%
          </p>
        </div>
      </div>

      {/* Monday - Sunday Bar Chart */}
      <div className="h-56 w-full">
        {!hasAnyPoints ? (
          <div className="h-full flex items-center justify-center rounded-xl border border-dashed border-[#D6C2A8] text-xs text-[#817366]">
            No completed tasks recorded for this week.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={days} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E4D8C8" vertical={false} />
              <XAxis
                dataKey="day"
                tick={{ fontSize: 11, fill: '#817366' }}
                axisLine={{ stroke: '#E4D8C8' }}
                tickLine={false}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 11, fill: '#817366' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#FFFDF9',
                  borderColor: '#E4D8C8',
                  borderRadius: '10px',
                  fontSize: '12px',
                  color: '#33251D',
                }}
              />
              <Bar dataKey="completed" name="Completed" fill="#493323" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
