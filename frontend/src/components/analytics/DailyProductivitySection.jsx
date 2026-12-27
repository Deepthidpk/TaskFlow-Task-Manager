import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

const RANGE_LABELS = {
  '7d': 'Last 7 Days',
  '30d': 'Last 30 Days',
  month: 'This Month',
  year: 'This Year',
};

export default function DailyProductivitySection({ daily, range }) {
  const trend = daily?.trend || [];
  const hasAnyPoints = trend.some((p) => p.completed > 0 || p.created > 0);

  return (
    <div className="bg-[#FFFDF9] rounded-2xl border border-[#E4D8C8] p-6 shadow-card space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-[#33251D]">Daily Productivity</h2>
          <p className="text-xs text-[#817366] mt-0.5">
            Today&apos;s snapshot &amp; completion trend ({RANGE_LABELS[range] || 'Last 7 Days'})
          </p>
        </div>
        <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[#F5F0E8] text-[#6F4E37] border border-[#E4D8C8] self-start sm:self-auto">
          {daily?.daily_completion_percentage ?? 0}% daily rate
        </span>
      </div>

      {/* Daily Metrics */}
      <div className="grid grid-cols-3 gap-3">
        <div className="p-3 rounded-xl bg-[#F5F0E8] border border-[#E4D8C8]">
          <p className="text-[11px] font-medium text-[#817366]">Created Today</p>
          <p className="mt-1 text-lg font-bold text-[#33251D]">{daily?.created_today ?? 0}</p>
        </div>
        <div className="p-3 rounded-xl bg-[#EEF3EE] border border-[#C7D6C9]">
          <p className="text-[11px] font-medium text-[#4D6B53]">Completed Today</p>
          <p className="mt-1 text-lg font-bold text-[#33251D]">{daily?.completed_today ?? 0}</p>
        </div>
        <div className="p-3 rounded-xl bg-[#F7EFE1] border border-[#E5D0AD]">
          <p className="text-[11px] font-medium text-[#946828]">Pending Now</p>
          <p className="mt-1 text-lg font-bold text-[#33251D]">{daily?.pending_now ?? 0}</p>
        </div>
      </div>

      {/* Trend Chart */}
      <div className="h-56 w-full">
        {!hasAnyPoints ? (
          <div className="h-full flex items-center justify-center rounded-xl border border-dashed border-[#D6C2A8] text-xs text-[#817366]">
            No task completion activity recorded in this period yet.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={trend} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="brownFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6F4E37" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#6F4E37" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#E4D8C8" vertical={false} />
              <XAxis
                dataKey="label"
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
              <Area
                type="monotone"
                dataKey="completed"
                name="Completed"
                stroke="#6F4E37"
                strokeWidth={2}
                fill="url(#brownFill)"
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
