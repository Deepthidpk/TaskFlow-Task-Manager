import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { taskService } from '../services/taskService';
import { extractApiError } from '../services/api';
import { useToast } from '../context/ToastContext';
import TaskFormModal from '../components/TaskFormModal';
import TaskActivityTimeline from '../components/TaskActivityTimeline';
import ConfirmationModal from '../components/ConfirmationModal';
import { SkeletonTaskRow } from '../components/LoadingSpinner';
import {
  WEEKDAY_NAMES,
  addDays,
  addMonths,
  formatMonthYear,
  formatReadableDateKey,
  formatWeekRange,
  getMonthGridDates,
  getTodayKey,
  getWeekDates,
  parseDateKey,
} from '../utils/calendarUtils';

const PRIORITY_STYLES = {
  Low: 'bg-[#F5F0E8] text-[#817366] border-[#E4D8C8]',
  Medium: 'bg-[#F7EFE1] text-[#946828] border-[#E5D0AD]',
  High: 'bg-[#F7EBE8] text-[#9E4737] border-[#E3BFB8]',
};

const PRIORITY_DOTS = {
  Low: 'bg-[#A07855]',
  Medium: 'bg-[#946828]',
  High: 'bg-[#9E4737]',
};

const STATUS_STYLES = {
  'To Do': 'bg-[#EAE0D2]/70 text-[#6F4E37] border-[#D6C2A8]',
  'In Progress': 'bg-[#F7EFE1] text-[#946828] border-[#E5D0AD]',
  Done: 'bg-[#EEF3EE] text-[#4D6B53] border-[#C7D6C9]',
};

function TaskDetailsModal({ task, onClose, onEdit, onDelete }) {
  if (!task) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#33251D]/40 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-[#FFFDF9] rounded-2xl border border-[#E4D8C8] shadow-card-hover max-w-md w-full overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E4D8C8]">
          <h2 className="text-base font-semibold text-[#33251D]">Task Details</h2>
          <button
            type="button"
            onClick={onClose}
            className="text-[#817366] hover:text-[#33251D] transition-colors"
            aria-label="Close details"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div>
            <h3 className="text-lg font-bold text-[#33251D] leading-snug">{task.title}</h3>
            {task.description ? (
              <p className="mt-2 text-sm text-[#817366] leading-relaxed whitespace-pre-line">
                {task.description}
              </p>
            ) : (
              <p className="mt-2 text-xs italic text-[#817366]">No description provided.</p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                PRIORITY_STYLES[task.priority] || PRIORITY_STYLES.Medium
              }`}
            >
              {task.priority} Priority
            </span>
            <span
              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                STATUS_STYLES[task.status] || STATUS_STYLES['To Do']
              }`}
            >
              {task.status}
            </span>
            {task.category && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#F5F0E8] border border-[#E4D8C8] text-[#33251D]">
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: task.category.color || '#6F4E37' }}
                />
                {task.category.name}
              </span>
            )}
          </div>

          {task.tags?.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {task.tags.map((tag) => (
                <span
                  key={tag.id}
                  className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#EAE0D2]/70 text-[#6F4E37]"
                >
                  #{tag.name}
                </span>
              ))}
            </div>
          )}

          <div className="p-3.5 rounded-xl bg-[#F5F0E8] border border-[#E4D8C8] flex items-center gap-2.5 text-sm">
            <CalendarIcon className="w-4 h-4 text-[#6F4E37] shrink-0" />
            <span className="text-[#33251D] font-medium">
              {formatReadableDateKey(task.due_date)}
            </span>
          </div>

          <div className="pt-2 border-t border-[#E4D8C8]">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#817366] mb-3">
              Activity History
            </h4>
            <TaskActivityTimeline taskId={task.id} />
          </div>
        </div>

        <div className="px-6 py-4 bg-[#F5F0E8]/60 border-t border-[#E4D8C8] flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              onClose();
              onDelete(task);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-[#9E4737] bg-[#F7EBE8] hover:bg-[#E3BFB8]/40 border border-[#E3BFB8] rounded-lg transition-colors"
          >
            <Trash2 className="w-4 h-4" />
            Delete
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onEdit(task);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-[#FFFDF9] bg-[#493323] hover:bg-[#33251D] rounded-lg transition-colors"
          >
            <Edit3 className="w-4 h-4" />
            Edit Task
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Calendar() {
  const { showToast } = useToast();
  const todayKey = getTodayKey();

  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [viewMode, setViewMode] = useState('monthly'); // 'monthly' | 'weekly'
  const [cursorDate, setCursorDate] = useState(() => new Date());
  const [selectedDateKey, setSelectedDateKey] = useState(() => todayKey);

  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [tagFilter, setTagFilter] = useState('');
  const [categories, setCategories] = useState([]);
  const [tags, setTags] = useState([]);

  const [detailsTask, setDetailsTask] = useState(null);
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [formDefaultDueDate, setFormDefaultDueDate] = useState('');

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    Promise.all([taskService.getCategories(), taskService.getTags()])
      .then(([catsData, tagsData]) => {
        setCategories(catsData || []);
        setTags(tagsData || []);
      })
      .catch(() => {});
  }, []);

  const fetchAllTasks = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const collected = [];
      let page = 1;
      let hasNext = true;

      while (hasNext) {
        const data = await taskService.getTasks({
          ordering: 'due_date',
          status: statusFilter,
          priority: priorityFilter,
          category: categoryFilter,
          tag: tagFilter,
          page,
        });
        collected.push(...(data.results || []));
        hasNext = Boolean(data.next);
        page += 1;
      }

      setTasks(collected);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load calendar tasks.'));
    } finally {
      setLoading(false);
    }
  }, [statusFilter, priorityFilter, categoryFilter, tagFilter]);

  useEffect(() => {
    fetchAllTasks();
  }, [fetchAllTasks]);

  const filteredTasks = tasks;

  const { tasksByDate, unscheduledTasks } = useMemo(() => {
    const map = {};
    const unscheduled = [];
    for (const task of filteredTasks) {
      if (task.due_date) {
        if (!map[task.due_date]) map[task.due_date] = [];
        map[task.due_date].push(task);
      } else {
        unscheduled.push(task);
      }
    }
    return { tasksByDate: map, unscheduledTasks: unscheduled };
  }, [filteredTasks]);

  const monthGrid = useMemo(
    () => getMonthGridDates(cursorDate.getFullYear(), cursorDate.getMonth()),
    [cursorDate]
  );

  const weekDates = useMemo(() => getWeekDates(cursorDate), [cursorDate]);

  const selectedDayTasks = tasksByDate[selectedDateKey] || [];

  const handlePrev = () => {
    setCursorDate((prev) =>
      viewMode === 'monthly' ? addMonths(prev, -1) : addDays(prev, -7)
    );
  };

  const handleNext = () => {
    setCursorDate((prev) =>
      viewMode === 'monthly' ? addMonths(prev, 1) : addDays(prev, 7)
    );
  };

  const handleToday = () => {
    const now = new Date();
    setCursorDate(now);
    setSelectedDateKey(todayKey);
  };

  const handleSelectDate = (dateKey, isCurrentMonth = true) => {
    setSelectedDateKey(dateKey);
    if (!isCurrentMonth) {
      const parsed = parseDateKey(dateKey);
      if (parsed) setCursorDate(parsed);
    }
  };

  const handleOpenCreateForDate = (dateKey = selectedDateKey) => {
    setEditingTask(null);
    setFormDefaultDueDate(dateKey >= todayKey ? dateKey : todayKey);
    setFormModalOpen(true);
  };

  const handleOpenEdit = (task) => {
    setEditingTask(task);
    setFormDefaultDueDate('');
    setFormModalOpen(true);
  };

  const handleFormSubmit = async (payload) => {
    if (editingTask) {
      await taskService.updateTask(editingTask.id, payload);
      showToast('Task updated successfully.', 'success');
    } else {
      await taskService.createTask(payload);
      showToast('Task created successfully.', 'success');
    }
    await fetchAllTasks();
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await taskService.deleteTask(deleteTarget.id);
      showToast('Task deleted successfully.', 'success');
      setDeleteTarget(null);
      await fetchAllTasks();
    } catch (err) {
      showToast(extractApiError(err, 'Failed to delete task.'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const headerRangeLabel =
    viewMode === 'monthly' ? formatMonthYear(cursorDate) : formatWeekRange(weekDates);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#33251D]">Calendar</h1>
          <p className="text-sm text-[#817366] mt-0.5">
            Visualize and manage your tasks by due date.
          </p>
        </div>

        <button
          type="button"
          onClick={() => handleOpenCreateForDate(selectedDateKey)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#FFFDF9] bg-[#493323] hover:bg-[#33251D] rounded-xl transition-colors"
        >
          <Plus className="w-4 h-4" />
          Add Task
        </button>
      </div>

      {/* Controls & Filters Bar */}
      <div className="bg-[#FFFDF9] rounded-2xl border border-[#E4D8C8] p-4 shadow-card flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center rounded-lg border border-[#E4D8C8] bg-[#F5F0E8] p-0.5">
            <button
              type="button"
              onClick={handlePrev}
              className="p-1.5 rounded-md text-[#6F4E37] hover:text-[#33251D] hover:bg-[#FFFDF9] transition-colors"
              aria-label={viewMode === 'monthly' ? 'Previous month' : 'Previous week'}
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleToday}
              className="px-3 py-1 text-xs font-semibold text-[#33251D] hover:bg-[#FFFDF9] rounded-md transition-colors"
            >
              Today
            </button>
            <button
              type="button"
              onClick={handleNext}
              className="p-1.5 rounded-md text-[#6F4E37] hover:text-[#33251D] hover:bg-[#FFFDF9] transition-colors"
              aria-label={viewMode === 'monthly' ? 'Next month' : 'Next week'}
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <h2 className="text-base font-bold text-[#33251D] px-1">{headerRangeLabel}</h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Filter calendar by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 px-3 text-xs font-medium rounded-lg border border-[#E4D8C8] bg-[#F5F0E8] text-[#33251D] focus:bg-[#FFFDF9] focus:outline-none focus:ring-2 focus:ring-[#6F4E37]/15"
          >
            <option value="">All Tasks</option>
            <option value="To Do">To Do</option>
            <option value="In Progress">In Progress</option>
            <option value="Done">Completed</option>
          </select>

          <select
            aria-label="Filter calendar by priority"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="h-9 px-3 text-xs font-medium rounded-lg border border-[#E4D8C8] bg-[#F5F0E8] text-[#33251D] focus:bg-[#FFFDF9] focus:outline-none focus:ring-2 focus:ring-[#6F4E37]/15"
          >
            <option value="">All Priorities</option>
            <option value="Low">Low</option>
            <option value="Medium">Medium</option>
            <option value="High">High</option>
          </select>

          <select
            aria-label="Filter calendar by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="h-9 px-3 text-xs font-medium rounded-lg border border-[#E4D8C8] bg-[#F5F0E8] text-[#33251D] focus:bg-[#FFFDF9] focus:outline-none focus:ring-2 focus:ring-[#6F4E37]/15"
          >
            <option value="">All Categories</option>
            <option value="uncategorized">Uncategorized</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter calendar by tag"
            value={tagFilter}
            onChange={(e) => setTagFilter(e.target.value)}
            className="h-9 px-3 text-xs font-medium rounded-lg border border-[#E4D8C8] bg-[#F5F0E8] text-[#33251D] focus:bg-[#FFFDF9] focus:outline-none focus:ring-2 focus:ring-[#6F4E37]/15"
          >
            <option value="">All Tags</option>
            {tags.map((tag) => (
              <option key={tag.id} value={tag.id}>
                #{tag.name}
              </option>
            ))}
          </select>

          <div className="inline-flex rounded-lg border border-[#E4D8C8] bg-[#F5F0E8] p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('monthly')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                viewMode === 'monthly'
                  ? 'bg-[#493323] text-[#FFFDF9]'
                  : 'text-[#6F4E37] hover:text-[#33251D]'
              }`}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setViewMode('weekly')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                viewMode === 'weekly'
                  ? 'bg-[#493323] text-[#FFFDF9]'
                  : 'text-[#6F4E37] hover:text-[#33251D]'
              }`}
            >
              Weekly
            </button>
          </div>
        </div>
      </div>

      {/* Calendar Grid */}
      {loading ? (
        <div className="space-y-3">
          <SkeletonTaskRow />
          <SkeletonTaskRow />
          <SkeletonTaskRow />
        </div>
      ) : error ? (
        <div className="bg-[#FFFDF9] rounded-2xl border border-[#E3BFB8] p-8 text-center">
          <AlertCircle className="w-7 h-7 text-[#9E4737] mx-auto mb-2" />
          <p className="text-sm font-medium text-[#9E4737]">{error}</p>
          <button
            type="button"
            onClick={fetchAllTasks}
            className="mt-4 px-4 py-2 text-sm font-medium text-[#FFFDF9] bg-[#493323] rounded-lg hover:bg-[#33251D]"
          >
            Retry
          </button>
        </div>
      ) : viewMode === 'monthly' ? (
        <div className="bg-[#FFFDF9] rounded-2xl border border-[#E4D8C8] shadow-card overflow-hidden">
          {/* Weekday Headers */}
          <div className="grid grid-cols-7 border-b border-[#E4D8C8] bg-[#EAE0D2]/55">
            {WEEKDAY_NAMES.map((day) => (
              <div
                key={day}
                className="py-2.5 text-center text-[11px] font-semibold uppercase tracking-wider text-[#6F4E37]"
              >
                {day}
              </div>
            ))}
          </div>

          {/* Month Cells */}
          <div className="grid grid-cols-7 divide-x divide-y divide-[#E4D8C8]">
            {monthGrid.map((cell) => {
              const dayTasks = tasksByDate[cell.dateKey] || [];
              const isToday = cell.dateKey === todayKey;
              const isPast = cell.dateKey < todayKey;
              const isSelected = cell.dateKey === selectedDateKey;
              const visibleTasks = dayTasks.slice(0, 2);
              const extraCount = dayTasks.length - visibleTasks.length;

              return (
                <div
                  key={cell.dateKey}
                  onClick={() => handleSelectDate(cell.dateKey, cell.isCurrentMonth)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleSelectDate(cell.dateKey, cell.isCurrentMonth);
                    }
                  }}
                  className={`group min-h-[76px] sm:min-h-[112px] p-1.5 sm:p-2 transition-colors cursor-pointer flex flex-col ${
                    isSelected
                      ? 'bg-[#EAE0D2]/45 ring-2 ring-inset ring-[#493323]'
                      : cell.isCurrentMonth
                      ? 'bg-[#FFFDF9] hover:bg-[#F5F0E8]/70'
                      : 'bg-[#F5F0E8]/60 text-[#817366]/70 hover:bg-[#F5F0E8]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <span
                      className={`w-6 h-6 rounded-full text-xs font-semibold flex items-center justify-center ${
                        isToday
                          ? 'bg-[#493323] text-[#FFFDF9]'
                          : cell.isCurrentMonth
                          ? 'text-[#33251D]'
                          : 'text-[#817366]/70'
                      }`}
                    >
                      {cell.dayNumber}
                    </span>

                    {!isPast && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSelectDate(cell.dateKey, cell.isCurrentMonth);
                          handleOpenCreateForDate(cell.dateKey);
                        }}
                        className="hidden sm:inline-flex opacity-0 group-hover:opacity-100 w-5 h-5 rounded-md items-center justify-center text-[#6F4E37] hover:bg-[#EAE0D2] transition-opacity"
                        title={`Add task on ${cell.dateKey}`}
                        aria-label={`Add task on ${cell.dateKey}`}
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {/* Mobile compact dots */}
                  {dayTasks.length > 0 && (
                    <div className="flex sm:hidden flex-wrap gap-1 mt-1">
                      {dayTasks.slice(0, 3).map((t) => (
                        <span
                          key={t.id}
                          className={`w-1.5 h-1.5 rounded-full ${
                            PRIORITY_DOTS[t.priority] || PRIORITY_DOTS.Medium
                          }`}
                        />
                      ))}
                      {dayTasks.length > 3 && (
                        <span className="text-[10px] font-semibold text-[#6F4E37]">
                          +{dayTasks.length - 3}
                        </span>
                      )}
                    </div>
                  )}

                  {/* Desktop compact task chips */}
                  <div className="hidden sm:flex flex-col gap-1 flex-1 min-w-0">
                    {visibleTasks.map((task) => {
                      const isDone = task.status === 'Done';
                      return (
                        <button
                          key={task.id}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setDetailsTask(task);
                          }}
                          className={`w-full text-left px-1.5 py-1 rounded-md border text-[11px] font-medium flex items-center gap-1.5 truncate transition-colors hover:brightness-95 ${
                            STATUS_STYLES[task.status] || STATUS_STYLES['To Do']
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                              PRIORITY_DOTS[task.priority] || PRIORITY_DOTS.Medium
                            }`}
                          />
                          <span className={`truncate ${isDone ? 'line-through opacity-75' : ''}`}>
                            {task.title}
                          </span>
                        </button>
                      );
                    })}
                    {extraCount > 0 && (
                      <span className="text-[10px] font-semibold text-[#6F4E37] px-1">
                        +{extraCount} more
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* Weekly View */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
          {weekDates.map((day) => {
            const dayTasks = tasksByDate[day.dateKey] || [];
            const isToday = day.dateKey === todayKey;
            const isPast = day.dateKey < todayKey;
            const isSelected = day.dateKey === selectedDateKey;

            return (
              <div
                key={day.dateKey}
                onClick={() => handleSelectDate(day.dateKey, true)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleSelectDate(day.dateKey, true);
                  }
                }}
                className={`rounded-2xl border p-3.5 min-h-[220px] flex flex-col transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-[#FFFDF9] border-[#493323] ring-2 ring-[#493323]/20'
                    : 'bg-[#FFFDF9] border-[#E4D8C8] hover:border-[#D6C2A8]'
                }`}
              >
                <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-[#E4D8C8]">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#817366]">
                      {day.weekdayShort}
                    </p>
                    <p
                      className={`mt-0.5 text-sm font-bold inline-flex items-center justify-center w-7 h-7 rounded-full ${
                        isToday ? 'bg-[#493323] text-[#FFFDF9]' : 'text-[#33251D]'
                      }`}
                    >
                      {day.dayNumber}
                    </p>
                  </div>

                  {!isPast && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSelectDate(day.dateKey, true);
                        handleOpenCreateForDate(day.dateKey);
                      }}
                      className="p-1.5 rounded-lg text-[#6F4E37] hover:bg-[#EAE0D2]/70 transition-colors"
                      title={`Add task on ${day.dateKey}`}
                      aria-label={`Add task on ${day.dateKey}`}
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {dayTasks.length === 0 ? (
                  <div className="flex-1 flex items-center justify-center text-center">
                    <p className="text-[11px] text-[#817366]">No tasks</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {dayTasks.map((task) => (
                      <button
                        key={task.id}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setDetailsTask(task);
                        }}
                        className="w-full text-left p-2.5 rounded-xl border border-[#E4D8C8] bg-[#F5F0E8]/70 hover:bg-[#EAE0D2]/50 transition-colors"
                      >
                        <p
                          className={`text-xs font-semibold truncate ${
                            task.status === 'Done'
                              ? 'line-through text-[#817366]'
                              : 'text-[#33251D]'
                          }`}
                        >
                          {task.title}
                        </p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-1">
                          <span
                            className={`px-1.5 py-0.5 rounded-full text-[10px] font-medium border ${
                              PRIORITY_STYLES[task.priority] || PRIORITY_STYLES.Medium
                            }`}
                          >
                            {task.priority}
                          </span>
                          <span
                            className={`px-1.5 py-0.5 rounded-full text-[10px] font-medium border ${
                              STATUS_STYLES[task.status] || STATUS_STYLES['To Do']
                            }`}
                          >
                            {task.status}
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Selected Date Task Panel */}
      <div className="bg-[#FFFDF9] rounded-2xl border border-[#E4D8C8] p-6 shadow-card">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-[#E4D8C8]">
          <div>
            <h2 className="text-base font-bold text-[#33251D]">
              {formatReadableDateKey(selectedDateKey)}
            </h2>
            <p className="text-xs text-[#817366] mt-0.5">
              {selectedDayTasks.length}{' '}
              {selectedDayTasks.length === 1 ? 'task scheduled' : 'tasks scheduled'}
            </p>
          </div>

          {selectedDateKey >= todayKey && (
            <button
              type="button"
              onClick={() => handleOpenCreateForDate(selectedDateKey)}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#FFFDF9] bg-[#493323] hover:bg-[#33251D] rounded-lg transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Task for This Day
            </button>
          )}
        </div>

        {selectedDayTasks.length === 0 ? (
          <div className="py-8 text-center">
            <p className="text-sm text-[#817366]">No tasks scheduled for this day.</p>
            {selectedDateKey >= todayKey && (
              <button
                type="button"
                onClick={() => handleOpenCreateForDate(selectedDateKey)}
                className="mt-3 inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-[#33251D] bg-[#F5F0E8] hover:bg-[#EAE0D2] border border-[#E4D8C8] rounded-lg transition-colors"
              >
                <Plus className="w-3.5 h-3.5 text-[#6F4E37]" />
                Create Task
              </button>
            )}
          </div>
        ) : (
          <ul className="divide-y divide-[#E4D8C8]">
            {selectedDayTasks.map((task) => (
              <li
                key={task.id}
                className="py-3.5 first:pt-4 last:pb-0 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
              >
                <button
                  type="button"
                  onClick={() => setDetailsTask(task)}
                  className="text-left min-w-0 flex-1 group"
                >
                  <p
                    className={`text-sm font-semibold truncate group-hover:text-[#6F4E37] transition-colors ${
                      task.status === 'Done' ? 'line-through text-[#817366]' : 'text-[#33251D]'
                    }`}
                  >
                    {task.title}
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-medium border ${
                        PRIORITY_STYLES[task.priority] || PRIORITY_STYLES.Medium
                      }`}
                    >
                      {task.priority}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-medium border ${
                        STATUS_STYLES[task.status] || STATUS_STYLES['To Do']
                      }`}
                    >
                      {task.status}
                    </span>
                  </div>
                </button>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleOpenEdit(task)}
                    className="p-2 rounded-lg text-[#817366] hover:text-[#493323] hover:bg-[#EAE0D2]/60 transition-colors"
                    title="Edit task"
                    aria-label={`Edit ${task.title}`}
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(task)}
                    className="p-2 rounded-lg text-[#817366] hover:text-[#9E4737] hover:bg-[#F7EBE8] transition-colors"
                    title="Delete task"
                    aria-label={`Delete ${task.title}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Tasks Without Due Date */}
      {unscheduledTasks.length > 0 && (
        <div className="bg-[#FFFDF9] rounded-2xl border border-[#E4D8C8] p-5 shadow-card">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-[#33251D]">
              Tasks Without a Due Date ({unscheduledTasks.length})
            </h2>
          </div>
          <div className="flex flex-wrap gap-2">
            {unscheduledTasks.map((task) => (
              <button
                key={task.id}
                type="button"
                onClick={() => setDetailsTask(task)}
                className="px-3 py-1.5 rounded-lg border border-[#E4D8C8] bg-[#F5F0E8] hover:bg-[#EAE0D2]/70 text-xs font-medium text-[#33251D] transition-colors"
              >
                {task.title}
              </button>
            ))}
          </div>
        </div>
      )}

      <TaskDetailsModal
        task={detailsTask}
        onClose={() => setDetailsTask(null)}
        onEdit={handleOpenEdit}
        onDelete={setDeleteTarget}
      />

      <TaskFormModal
        isOpen={formModalOpen}
        task={editingTask}
        defaultDueDate={formDefaultDueDate}
        onClose={() => setFormModalOpen(false)}
        onSubmit={handleFormSubmit}
      />

      <ConfirmationModal
        isOpen={Boolean(deleteTarget)}
        title="Delete Task"
        message={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.title}"? This action cannot be undone.`
            : ''
        }
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
        loading={deleting}
      />
    </div>
  );
}
