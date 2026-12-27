import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';

const STATUS_COLORS = {
  'To Do': '#A07855',
  'In Progress': '#946828',
  Done: '#4D6B53',
};

const STATUS_LABELS = {
  'To Do': 'To Do',
  'In Progress': 'In Progress',
  Done: 'Completed',
};

export default function StatusDistributionChart({ distribution, overview }) {
  const total = overview?.total_tasks ?? 0;
  const completed = overview?.completed_tasks ?? 0;
  const remaining = overview?.remaining_tasks ?? 0;
  const completionPct = overview?.completion_percentage ?? 0;

  const chartData = (distribution || []).map((item) => ({
    ...item,
    label: STATUS_LABELS[item.status] || item.status,
    color: STATUS_COLORS[item.status] || '#6F4E37',
  }));

  return (
    <div className="bg-[#FFFDF9] rounded-2xl border border-[#E4D8C8] p-6 shadow-card space-y-6">
      <div>
        <h2 className="text-base font-semibold text-[#33251D]">Task Status Distribution</h2>
        <p className="text-xs text-[#817366] mt-0.5">All-time breakdown across task statuses</p>
      </div>

      {/* Overall Completion Progress */}
      <div className="p-4 rounded-xl bg-[#F5F0E8] border border-[#E4D8C8]">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-semibold text-[#33251D]">Overall Completion</span>
          <span className="text-xs font-bold text-[#6F4E37]">{completionPct}%</span>
        </div>
        <div className="w-full h-2.5 bg-[#EAE0D2] rounded-full overflow-hidden">
          <div
            className="h-full bg-[#493323] rounded-full transition-all duration-500"
            style={{ width: `${completionPct}%` }}
          />
        </div>
        <div className="mt-2 flex items-center justify-between text-[11px] text-[#817366]">
          <span>{completed} completed</span>
          <span>{remaining} remaining</span>
        </div>
      </div>

      {/* Donut Chart + Legend */}
      {total === 0 ? (
        <div className="h-48 flex items-center justify-center rounded-xl border border-dashed border-[#D6C2A8] text-xs text-[#817366]">
          No tasks created yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  dataKey="count"
                  nameKey="label"
                  cx="50%"
                  cy="50%"
                  innerRadius={48}
                  outerRadius={74}
                  paddingAngle={3}
                >
                  {chartData.map((entry) => (
                    <Cell key={entry.status} fill={entry.color} stroke="#FFFDF9" strokeWidth={2} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value, name) => [`${value} tasks`, name]}
                  contentStyle={{
                    backgroundColor: '#FFFDF9',
                    borderColor: '#E4D8C8',
                    borderRadius: '10px',
                    fontSize: '12px',
                    color: '#33251D',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <ul className="space-y-2.5">
            {chartData.map((item) => (
              <li
                key={item.status}
                className="flex items-center justify-between p-2.5 rounded-lg bg-[#F5F0E8]/70 border border-[#E4D8C8]"
              >
                <div className="flex items-center gap-2">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="text-xs font-medium text-[#33251D]">{item.label}</span>
                </div>
                <span className="text-xs font-semibold text-[#6F4E37]">
                  {item.count} ({item.percentage}%)
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
