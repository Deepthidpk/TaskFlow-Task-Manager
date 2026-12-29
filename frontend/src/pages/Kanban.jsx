import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  Edit3,
  GripVertical,
  History,
  Plus,
  Trash2,
} from 'lucide-react';
import { taskService } from '../services/taskService';
import { extractApiError } from '../services/api';
import { useToast } from '../context/ToastContext';
import TaskFormModal from '../components/TaskFormModal';
import TaskActivityModal from '../components/TaskActivityModal';
import ConfirmationModal from '../components/ConfirmationModal';
import { SkeletonTaskRow } from '../components/LoadingSpinner';

const COLUMNS = [
  {
    id: 'To Do',
    title: 'To Do',
    dotClass: 'bg-[#A07855]',
    badgeClass: 'bg-[#EAE0D2]/80 text-[#6F4E37] border-[#D6C2A8]',
  },
  {
    id: 'In Progress',
    title: 'In Progress',
    dotClass: 'bg-[#946828]',
    badgeClass: 'bg-[#F7EFE1] text-[#946828] border-[#E5D0AD]',
  },
  {
    id: 'Done',
    title: 'Done',
    dotClass: 'bg-[#4D6B53]',
    badgeClass: 'bg-[#EEF3EE] text-[#4D6B53] border-[#C7D6C9]',
  },
];

const PRIORITY_STYLES = {
  Low: 'bg-[#F5F0E8] text-[#817366] border-[#E4D8C8]',
  Medium: 'bg-[#F7EFE1] text-[#946828] border-[#E5D0AD]',
  High: 'bg-[#F7EBE8] text-[#9E4737] border-[#E3BFB8]',
};

const STATUS_STYLES = {
  'To Do': 'bg-[#EAE0D2]/70 text-[#6F4E37] border-[#D6C2A8]',
  'In Progress': 'bg-[#F7EFE1] text-[#946828] border-[#E5D0AD]',
  Done: 'bg-[#EEF3EE] text-[#4D6B53] border-[#C7D6C9]',
};

function formatDate(dateStr) {
  if (!dateStr) return 'No due date';
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export default function Kanban() {
  const { showToast } = useToast();

  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [draggedTaskId, setDraggedTaskId] = useState(null);
  const [dragOverColumn, setDragOverColumn] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [activityTask, setActivityTask] = useState(null);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [tagFilter, setTagFilter] = useState('');
  const [categories, setCategories] = useState([]);
  const [tags, setTags] = useState([]);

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
          ordering: '-created_at',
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
      setError(extractApiError(err, 'Failed to load Kanban board tasks.'));
    } finally {
      setLoading(false);
    }
  }, [categoryFilter, tagFilter]);

  useEffect(() => {
    fetchAllTasks();
  }, [fetchAllTasks]);

  const moveTaskToStatus = async (task, targetStatus) => {
    if (!task || task.status === targetStatus) return;

    const previousTasks = tasks;
    // Optimistic update
    setTasks((prev) =>
      prev.map((item) => (item.id === task.id ? { ...item, status: targetStatus } : item))
    );
    setUpdatingId(task.id);

    try {
      const updated = await taskService.patchTask(task.id, { status: targetStatus });
      setTasks((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      showToast(`Moved "${task.title}" to ${targetStatus}.`, 'success');
    } catch (err) {
      // Revert UI on API failure
      setTasks(previousTasks);
      showToast(extractApiError(err, 'Failed to update task status. Reverted changes.'), 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDragStart = (e, task) => {
    setDraggedTaskId(task.id);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', String(task.id));
  };

  const handleDragEnd = () => {
    setDraggedTaskId(null);
    setDragOverColumn(null);
  };

  const handleDragOver = (e, columnId) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverColumn !== columnId) {
      setDragOverColumn(columnId);
    }
  };

  const handleDragLeave = (e, columnId) => {
    if (!e.currentTarget.contains(e.relatedTarget) && dragOverColumn === columnId) {
      setDragOverColumn(null);
    }
  };

  const handleDrop = (e, targetStatus) => {
    e.preventDefault();
    setDragOverColumn(null);

    const droppedId = Number(e.dataTransfer.getData('text/plain')) || draggedTaskId;
    setDraggedTaskId(null);

    const task = tasks.find((t) => t.id === droppedId);
    if (task) {
      moveTaskToStatus(task, targetStatus);
    }
  };

  const handleOpenCreate = () => {
    setEditingTask(null);
    setFormModalOpen(true);
  };

  const handleOpenEdit = (task) => {
    setEditingTask(task);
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

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#33251D]">Kanban Board</h1>
          <p className="text-sm text-[#817366] mt-0.5">
            Drag and drop tasks across columns to update their status.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Filter Kanban by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="h-10 px-3 text-xs font-medium rounded-xl border border-[#E4D8C8] bg-[#FFFDF9] text-[#33251D] focus:outline-none focus:ring-2 focus:ring-[#6F4E37]/15"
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
            aria-label="Filter Kanban by tag"
            value={tagFilter}
            onChange={(e) => setTagFilter(e.target.value)}
            className="h-10 px-3 text-xs font-medium rounded-xl border border-[#E4D8C8] bg-[#FFFDF9] text-[#33251D] focus:outline-none focus:ring-2 focus:ring-[#6F4E37]/15"
          >
            <option value="">All Tags</option>
            {tags.map((tag) => (
              <option key={tag.id} value={tag.id}>
                #{tag.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleOpenCreate}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#FFFDF9] bg-[#493323] hover:bg-[#33251D] rounded-xl transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add Task
          </button>
        </div>
      </div>

      {/* Board Content */}
      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {COLUMNS.map((col) => (
            <div
              key={col.id}
              className="bg-[#EAE0D2]/50 rounded-2xl border border-[#E4D8C8] p-4 space-y-3"
            >
              <div className="h-5 w-28 bg-[#EAE0D2] rounded animate-pulse" />
              <SkeletonTaskRow />
              <SkeletonTaskRow />
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="bg-[#FFFDF9] rounded-xl border border-[#E3BFB8] p-8 text-center">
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
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
          {COLUMNS.map((column) => {
            const columnTasks = tasks.filter((t) => t.status === column.id);
            const isOver = dragOverColumn === column.id;

            return (
              <section
                key={column.id}
                onDragOver={(e) => handleDragOver(e, column.id)}
                onDragLeave={(e) => handleDragLeave(e, column.id)}
                onDrop={(e) => handleDrop(e, column.id)}
                aria-label={`${column.title} column`}
                className={`rounded-2xl border p-4 transition-colors duration-150 min-h-[320px] flex flex-col ${
                  isOver
                    ? 'bg-[#EAE0D2]/80 border-[#6F4E37] ring-2 ring-[#6F4E37]/20'
                    : 'bg-[#EAE0D2]/45 border-[#E4D8C8]'
                }`}
              >
                {/* Column Header */}
                <div className="flex items-center justify-between pb-3 mb-3 border-b border-[#E4D8C8]">
                  <div className="flex items-center gap-2">
                    <span className={`w-2.5 h-2.5 rounded-full ${column.dotClass}`} />
                    <h2 className="text-sm font-semibold text-[#33251D]">{column.title}</h2>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-xs font-semibold border ${column.badgeClass}`}
                  >
                    {columnTasks.length}
                  </span>
                </div>

                {/* Column Cards */}
                {columnTasks.length === 0 ? (
                  <div className="flex-1 flex items-center justify-center rounded-xl border border-dashed border-[#D6C2A8] p-6 text-center">
                    <p className="text-xs text-[#817366]">
                      {isOver ? `Drop task into ${column.title}` : `No tasks in ${column.title}`}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {columnTasks.map((task) => {
                      const isDragging = draggedTaskId === task.id;
                      const isDone = task.status === 'Done';

                      return (
                        <article
                          key={task.id}
                          draggable
                          onDragStart={(e) => handleDragStart(e, task)}
                          onDragEnd={handleDragEnd}
                          className={`bg-[#FFFDF9] rounded-xl border p-4 shadow-card transition-all duration-150 cursor-grab active:cursor-grabbing ${
                            isDragging
                              ? 'opacity-50 scale-[0.98] border-[#6F4E37]'
                              : task.is_overdue
                              ? 'border-[#E3BFB8] hover:shadow-card-hover'
                              : 'border-[#E4D8C8] hover:border-[#D6C2A8] hover:shadow-card-hover'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-start gap-2 min-w-0">
                              <GripVertical className="w-4 h-4 text-[#A07855] mt-0.5 shrink-0" />
                              <h3
                                className={`text-sm font-semibold leading-snug break-words ${
                                  isDone ? 'line-through text-[#817366]' : 'text-[#33251D]'
                                }`}
                              >
                                {task.title}
                              </h3>
                            </div>

                            <div className="flex items-center gap-0.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => setActivityTask(task)}
                                className="p-1.5 rounded-lg text-[#817366] hover:text-[#493323] hover:bg-[#EAE0D2]/60 transition-colors"
                                title="Activity history"
                                aria-label={`Activity history for ${task.title}`}
                              >
                                <History className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleOpenEdit(task)}
                                className="p-1.5 rounded-lg text-[#817366] hover:text-[#493323] hover:bg-[#EAE0D2]/60 transition-colors"
                                title="Edit task"
                                aria-label={`Edit ${task.title}`}
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(task)}
                                className="p-1.5 rounded-lg text-[#817366] hover:text-[#9E4737] hover:bg-[#F7EBE8] transition-colors"
                                title="Delete task"
                                aria-label={`Delete ${task.title}`}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          {task.description && (
                            <p className="mt-2 pl-6 text-xs text-[#817366] line-clamp-2 leading-relaxed">
                              {task.description}
                            </p>
                          )}

                          <div className="mt-3 pl-6 flex flex-wrap items-center gap-1.5">
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium border ${
                                PRIORITY_STYLES[task.priority] || PRIORITY_STYLES.Medium
                              }`}
                            >
                              {task.priority}
                            </span>

                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium border ${
                                STATUS_STYLES[task.status] || STATUS_STYLES['To Do']
                              }`}
                            >
                              {task.status}
                            </span>

                            {task.is_overdue && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#F7EBE8] text-[#9E4737] border border-[#E3BFB8]">
                                Overdue
                              </span>
                            )}

                            {task.category && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#F5F0E8] border border-[#E4D8C8] text-[#33251D]">
                                <span
                                  className="w-1.5 h-1.5 rounded-full shrink-0"
                                  style={{ backgroundColor: task.category.color || '#6F4E37' }}
                                />
                                {task.category.name}
                              </span>
                            )}

                            {task.tags?.slice(0, 2).map((tag) => (
                              <span
                                key={tag.id}
                                className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-[#EAE0D2]/70 text-[#6F4E37]"
                              >
                                #{tag.name}
                              </span>
                            ))}
                            {task.tags?.length > 2 && (
                              <span className="text-[10px] font-medium text-[#817366]">
                                +{task.tags.length - 2}
                              </span>
                            )}
                          </div>

                          <div className="mt-3 pt-2.5 pl-6 border-t border-[#E4D8C8]/70 flex items-center justify-between gap-2">
                            <span
                              className={`inline-flex items-center gap-1 text-[11px] ${
                                task.is_overdue ? 'text-[#9E4737] font-medium' : 'text-[#817366]'
                              }`}
                            >
                              <Calendar className="w-3 h-3" />
                              {formatDate(task.due_date)}
                            </span>

                            <select
                              aria-label={`Move ${task.title} to column`}
                              value={task.status}
                              disabled={updatingId === task.id}
                              onChange={(e) => moveTaskToStatus(task, e.target.value)}
                              className="h-7 text-[11px] font-medium rounded-md border border-[#E4D8C8] bg-[#F5F0E8] text-[#33251D] px-2 focus:outline-none focus:ring-2 focus:ring-[#6F4E37]/15 cursor-pointer disabled:opacity-50"
                            >
                              <option value="To Do">To Do</option>
                              <option value="In Progress">In Progress</option>
                              <option value="Done">Done</option>
                            </select>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      <TaskFormModal
        isOpen={formModalOpen}
        task={editingTask}
        onClose={() => setFormModalOpen(false)}
        onSubmit={handleFormSubmit}
      />

      <TaskActivityModal
        task={activityTask}
        onClose={() => setActivityTask(null)}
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
