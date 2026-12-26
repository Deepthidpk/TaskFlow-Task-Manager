import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ListTodo, Plus, RotateCcw, Search } from 'lucide-react';
import { taskService } from '../services/taskService';
import { extractApiError } from '../services/api';
import { useToast } from '../context/ToastContext';
import TaskCard from '../components/TaskCard';
import TaskFormModal from '../components/TaskFormModal';
import ConfirmationModal from '../components/ConfirmationModal';
import { SkeletonTaskRow } from '../components/LoadingSpinner';

export default function Tasks() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { showToast } = useToast();

  const initialStatus = searchParams.get('status') || '';
  const initialSearch = searchParams.get('search') || '';

  const [tasks, setTasks] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);
  const [hasNext, setHasNext] = useState(false);
  const [hasPrev, setHasPrev] = useState(false);

  const [search, setSearch] = useState(initialSearch);
  const [statusFilter, setStatusFilter] = useState(initialStatus);
  const [priorityFilter, setPriorityFilter] = useState('');
  const [ordering, setOrdering] = useState('-created_at');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState(null);

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Sync URL query params when sidebar/navbar navigates
  useEffect(() => {
    setStatusFilter(searchParams.get('status') || '');
    setSearch(searchParams.get('search') || '');
    setPage(1);
  }, [searchParams]);

  const fetchTasks = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await taskService.getTasks({
        search: search.trim(),
        status: statusFilter,
        priority: priorityFilter,
        ordering,
        page,
      });
      setTasks(data.results || []);
      setTotalCount(data.count || 0);
      setHasNext(Boolean(data.next));
      setHasPrev(Boolean(data.previous));
    } catch (err) {
      setError(extractApiError(err, 'Failed to load tasks.'));
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, priorityFilter, ordering, page]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchTasks();
    }, 200);
    return () => clearTimeout(timer);
  }, [fetchTasks]);

  const handleClearFilters = () => {
    setSearch('');
    setStatusFilter('');
    setPriorityFilter('');
    setOrdering('-created_at');
    setPage(1);
    setSearchParams({});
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
    await fetchTasks();
  };

  const handleStatusChange = async (task, newStatus) => {
    if (task.status === newStatus) return;
    setUpdatingId(task.id);
    try {
      await taskService.patchTask(task.id, { status: newStatus });
      showToast(`Task marked as "${newStatus}".`, 'success');
      await fetchTasks();
    } catch (err) {
      showToast(extractApiError(err, 'Failed to update task status.'), 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await taskService.deleteTask(deleteTarget.id);
      showToast('Task deleted successfully.', 'success');
      setDeleteTarget(null);
      await fetchTasks();
    } catch (err) {
      showToast(extractApiError(err, 'Failed to delete task.'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const hasActiveFilters = Boolean(search || statusFilter || priorityFilter || ordering !== '-created_at');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#33251D]">
            {statusFilter ? `${statusFilter} Tasks` : 'All Tasks'}
          </h1>
          <p className="text-sm text-[#817366] mt-0.5">
            {totalCount} {totalCount === 1 ? 'task' : 'tasks'}
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenCreate}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#FFFDF9] bg-[#493323] hover:bg-[#33251D] rounded-xl transition-colors"
        >
          <Plus className="w-4 h-4" />
          Add Task
        </button>
      </div>

      {/* Filters Toolbar */}
      <div className="bg-[#FFFDF9] rounded-xl border border-[#E4D8C8] p-4 shadow-card">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-center">
          <div className="lg:col-span-5 relative">
            <Search className="w-4 h-4 text-[#817366] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search tasks by title..."
              className="w-full h-10 pl-9 pr-3.5 text-sm rounded-lg border border-[#E4D8C8] bg-[#F5F0E8] text-[#33251D] placeholder:text-[#817366] focus:bg-[#FFFDF9] focus:outline-none focus:ring-2 focus:ring-[#6F4E37]/15 focus:border-[#A07855]"
            />
          </div>

          <div className="lg:col-span-2">
            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => {
                const val = e.target.value;
                setStatusFilter(val);
                setPage(1);
                if (val) {
                  setSearchParams({ status: val });
                } else {
                  setSearchParams({});
                }
              }}
              className="w-full h-10 px-3 text-sm rounded-lg border border-[#E4D8C8] bg-[#F5F0E8] text-[#33251D] focus:bg-[#FFFDF9] focus:outline-none focus:ring-2 focus:ring-[#6F4E37]/15 focus:border-[#A07855]"
            >
              <option value="">All Statuses</option>
              <option value="To Do">To Do</option>
              <option value="In Progress">In Progress</option>
              <option value="Done">Done</option>
            </select>
          </div>

          <div className="lg:col-span-2">
            <select
              aria-label="Filter by priority"
              value={priorityFilter}
              onChange={(e) => {
                setPriorityFilter(e.target.value);
                setPage(1);
              }}
              className="w-full h-10 px-3 text-sm rounded-lg border border-[#E4D8C8] bg-[#F5F0E8] text-[#33251D] focus:bg-[#FFFDF9] focus:outline-none focus:ring-2 focus:ring-[#6F4E37]/15 focus:border-[#A07855]"
            >
              <option value="">All Priorities</option>
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
            </select>
          </div>

          <div className="lg:col-span-2">
            <select
              aria-label="Sort tasks"
              value={ordering}
              onChange={(e) => {
                setOrdering(e.target.value);
                setPage(1);
              }}
              className="w-full h-10 px-3 text-sm rounded-lg border border-[#E4D8C8] bg-[#F5F0E8] text-[#33251D] focus:bg-[#FFFDF9] focus:outline-none focus:ring-2 focus:ring-[#6F4E37]/15 focus:border-[#A07855]"
            >
              <option value="-created_at">Newest First</option>
              <option value="created_at">Oldest First</option>
              <option value="due_date">Due Soonest</option>
              <option value="-due_date">Due Latest</option>
            </select>
          </div>

          <div className="lg:col-span-1 flex justify-end">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleClearFilters}
                className="h-10 inline-flex items-center gap-1.5 px-3 text-xs font-medium text-[#6F4E37] hover:text-[#33251D] bg-[#EAE0D2]/60 hover:bg-[#EAE0D2] rounded-lg transition-colors"
                title="Clear all filters"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Clear
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Task List */}
      {loading ? (
        <div className="space-y-3">
          <SkeletonTaskRow />
          <SkeletonTaskRow />
          <SkeletonTaskRow />
        </div>
      ) : error ? (
        <div className="bg-[#FFFDF9] rounded-xl border border-[#E3BFB8] p-8 text-center">
          <p className="text-sm font-medium text-[#9E4737]">{error}</p>
          <button
            type="button"
            onClick={fetchTasks}
            className="mt-4 px-4 py-2 text-sm font-medium text-[#FFFDF9] bg-[#493323] rounded-lg hover:bg-[#33251D]"
          >
            Retry
          </button>
        </div>
      ) : tasks.length === 0 ? (
        <div className="bg-[#FFFDF9] rounded-2xl border border-dashed border-[#D6C2A8] p-12 text-center">
          <div className="w-11 h-11 rounded-xl bg-[#EAE0D2] flex items-center justify-center mx-auto mb-3">
            <ListTodo className="w-5 h-5 text-[#6F4E37]" />
          </div>
          <h3 className="text-base font-semibold text-[#33251D]">
            {hasActiveFilters ? 'No matching tasks found' : 'No tasks yet'}
          </h3>
          <p className="mt-1 text-sm text-[#817366] max-w-sm mx-auto">
            {hasActiveFilters
              ? 'Try adjusting your search or clearing your filters.'
              : 'Create your first task to get started.'}
          </p>
          <div className="mt-5 flex items-center justify-center">
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={handleClearFilters}
                className="px-4 py-2 text-sm font-medium text-[#33251D] bg-[#FFFDF9] border border-[#E4D8C8] rounded-lg hover:bg-[#F5F0E8]"
              >
                Clear Filters
              </button>
            ) : (
              <button
                type="button"
                onClick={handleOpenCreate}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-[#FFFDF9] bg-[#493323] rounded-lg hover:bg-[#33251D]"
              >
                <Plus className="w-4 h-4" />
                Add Task
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-2.5">
          {tasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              onEdit={handleOpenEdit}
              onDelete={setDeleteTarget}
              onStatusChange={handleStatusChange}
              updatingStatus={updatingId === task.id}
            />
          ))}
        </div>
      )}

      {/* Pagination */}
      {(hasPrev || hasNext) && (
        <div className="flex items-center justify-between pt-2">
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

      <TaskFormModal
        isOpen={formModalOpen}
        task={editingTask}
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
