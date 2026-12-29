import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { LayoutGrid, List, ListTodo, Plus, RotateCcw, Search } from 'lucide-react';
import { taskService } from '../services/taskService';
import { extractApiError } from '../services/api';
import { useToast } from '../context/ToastContext';
import TaskCard from '../components/TaskCard';
import TaskFormModal from '../components/TaskFormModal';
import TaskActivityModal from '../components/TaskActivityModal';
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
  const [categoryFilter, setCategoryFilter] = useState('');
  const [tagFilter, setTagFilter] = useState('');
  const [categories, setCategories] = useState([]);
  const [tags, setTags] = useState([]);
  const [ordering, setOrdering] = useState('-created_at');
  const [viewMode, setViewMode] = useState('list');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState(null);

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [activityTask, setActivityTask] = useState(null);

  useEffect(() => {
    setStatusFilter(searchParams.get('status') || '');
    setSearch(searchParams.get('search') || '');
    setPage(1);
  }, [searchParams]);

  useEffect(() => {
    Promise.all([taskService.getCategories(), taskService.getTags()])
      .then(([catsData, tagsData]) => {
        setCategories(catsData || []);
        setTags(tagsData || []);
      })
      .catch(() => {});
  }, []);

  const fetchTasks = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await taskService.getTasks({
        search: search.trim(),
        status: statusFilter,
        priority: priorityFilter,
        category: categoryFilter,
        tag: tagFilter,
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
  }, [search, statusFilter, priorityFilter, categoryFilter, tagFilter, ordering, page]);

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
    setCategoryFilter('');
    setTagFilter('');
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

  const hasActiveFilters = Boolean(
    search ||
      statusFilter ||
      priorityFilter ||
      categoryFilter ||
      tagFilter ||
      ordering !== '-created_at'
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-baseline gap-3">
          <h1 className="text-2xl font-bold tracking-tight text-tf-text">
            {statusFilter ? `${statusFilter} Tasks` : 'All Tasks'}
          </h1>
          <span className="text-xs font-medium text-tf-muted">
            {totalCount} {totalCount === 1 ? 'task' : 'tasks'}
          </span>
        </div>

        <button
          type="button"
          onClick={handleOpenCreate}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-tf-card bg-tf-brown-dark hover:bg-tf-brown rounded-lg transition-colors"
        >
          <Plus className="w-4 h-4" />
          Add Task
        </button>
      </div>

      {/* Filters Toolbar */}
      <div className="bg-tf-card rounded-xl border border-tf-border p-3.5 shadow-card">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-center">
          <div className="lg:col-span-4 relative">
            <Search className="w-4 h-4 text-tf-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search by task title..."
              className="w-full h-9 pl-9 pr-3 text-sm rounded-lg border border-tf-border bg-tf-bg text-tf-text placeholder:text-tf-muted focus:bg-tf-card focus:outline-none focus:ring-2 focus:ring-tf-brown/15 focus:border-tf-brown"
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
              className="w-full h-9 px-3 text-sm rounded-lg border border-tf-border bg-tf-bg text-tf-text focus:bg-tf-card focus:outline-none focus:ring-2 focus:ring-tf-brown/15 focus:border-tf-brown"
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
              className="w-full h-9 px-3 text-sm rounded-lg border border-tf-border bg-tf-bg text-tf-text focus:bg-tf-card focus:outline-none focus:ring-2 focus:ring-tf-brown/15 focus:border-tf-brown"
            >
              <option value="">All Priorities</option>
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
            </select>
          </div>

          <div className="lg:col-span-2">
            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setPage(1);
              }}
              className="w-full h-9 px-3 text-sm rounded-lg border border-tf-border bg-tf-bg text-tf-text focus:bg-tf-card focus:outline-none focus:ring-2 focus:ring-tf-brown/15 focus:border-tf-brown"
            >
              <option value="">All Categories</option>
              <option value="uncategorized">Uncategorized</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <select
              aria-label="Filter by tag"
              value={tagFilter}
              onChange={(e) => {
                setTagFilter(e.target.value);
                setPage(1);
              }}
              className="w-full h-9 px-3 text-sm rounded-lg border border-tf-border bg-tf-bg text-tf-text focus:bg-tf-card focus:outline-none focus:ring-2 focus:ring-tf-brown/15 focus:border-tf-brown"
            >
              <option value="">All Tags</option>
              {tags.map((tag) => (
                <option key={tag.id} value={tag.id}>
                  #{tag.name}
                </option>
              ))}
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
              className="w-full h-9 px-3 text-sm rounded-lg border border-tf-border bg-tf-bg text-tf-text focus:bg-tf-card focus:outline-none focus:ring-2 focus:ring-tf-brown/15 focus:border-tf-brown"
            >
              <option value="-created_at">Newest First</option>
              <option value="created_at">Oldest First</option>
              <option value="due_date">Due Date (Soonest)</option>
              <option value="-due_date">Due Date (Latest)</option>
            </select>
          </div>

          <div className="lg:col-span-2 flex items-center justify-end gap-2">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleClearFilters}
                className="inline-flex items-center gap-1.5 px-2.5 h-9 text-xs font-medium text-tf-text bg-tf-secondary hover:bg-tf-accent/60 rounded-lg transition-colors"
                title="Clear all filters"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Clear
              </button>
            )}

            <div className="inline-flex rounded-lg border border-tf-border p-0.5 bg-tf-bg">
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`p-1.5 rounded-md transition-colors ${viewMode === 'list' ? 'bg-tf-card text-tf-brown-dark shadow-card' : 'text-tf-muted hover:text-tf-text'
                  }`}
                aria-label="List view"
              >
                <List className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`p-1.5 rounded-md transition-colors ${viewMode === 'grid' ? 'bg-tf-card text-tf-brown-dark shadow-card' : 'text-tf-muted hover:text-tf-text'
                  }`}
                aria-label="Grid view"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Task List / Grid */}
      {loading ? (
        <div className="space-y-3">
          <SkeletonTaskRow />
          <SkeletonTaskRow />
          <SkeletonTaskRow />
        </div>
      ) : error ? (
        <div className="bg-tf-card rounded-xl border border-tf-terracotta-border p-8 text-center">
          <p className="text-sm font-medium text-tf-terracotta">{error}</p>
          <button
            type="button"
            onClick={fetchTasks}
            className="mt-4 px-4 py-2 text-sm font-semibold text-tf-card bg-tf-brown-dark rounded-lg hover:bg-tf-brown"
          >
            Retry
          </button>
        </div>
      ) : tasks.length === 0 ? (
        <div className="bg-tf-card rounded-xl border border-dashed border-tf-accent p-12 text-center">
          <div className="w-11 h-11 rounded-xl bg-tf-secondary flex items-center justify-center mx-auto mb-3.5">
            <ListTodo className="w-5 h-5 text-tf-brown" />
          </div>
          <h3 className="text-sm font-semibold text-tf-text">
            {hasActiveFilters ? 'No matching tasks found' : 'No tasks yet'}
          </h3>
          <p className="mt-1 text-xs text-tf-muted max-w-xs mx-auto">
            {hasActiveFilters
              ? 'Try adjusting your search or clearing active filters.'
              : 'Add your first task to get started.'}
          </p>
          <div className="mt-5">
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={handleClearFilters}
                className="px-4 py-2 text-xs font-semibold text-tf-text bg-tf-bg border border-tf-border rounded-lg hover:bg-tf-secondary"
              >
                Clear Filters
              </button>
            ) : (
              <button
                type="button"
                onClick={handleOpenCreate}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-tf-card bg-tf-brown-dark rounded-lg hover:bg-tf-brown"
              >
                <Plus className="w-4 h-4" />
                Add Task
              </button>
            )}
          </div>
        </div>
      ) : (
        <div
          className={
            viewMode === 'grid'
              ? 'grid grid-cols-1 md:grid-cols-2 gap-3.5'
              : 'space-y-2.5'
          }
        >
          {tasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              viewMode={viewMode}
              onEdit={handleOpenEdit}
              onDelete={setDeleteTarget}
              onViewActivity={setActivityTask}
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
            className="px-4 py-2 text-xs font-semibold text-tf-text bg-tf-card border border-tf-border rounded-lg hover:bg-tf-secondary disabled:opacity-40"
          >
            Previous
          </button>
          <span className="text-xs font-medium text-tf-muted">Page {page}</span>
          <button
            type="button"
            disabled={!hasNext}
            onClick={() => setPage((p) => p + 1)}
            className="px-4 py-2 text-xs font-semibold text-tf-text bg-tf-card border border-tf-border rounded-lg hover:bg-tf-secondary disabled:opacity-40"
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
