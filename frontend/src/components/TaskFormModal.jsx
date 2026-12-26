import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { LoadingSpinner } from './LoadingSpinner';
import { extractApiError, extractFieldErrors } from '../services/api';

const INITIAL_FORM = {
  title: '',
  description: '',
  due_date: '',
  priority: 'Medium',
  status: 'To Do',
};

export default function TaskFormModal({ isOpen, task = null, onClose, onSubmit }) {
  const isEditing = Boolean(task);
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      if (task) {
        setForm({
          title: task.title || '',
          description: task.description || '',
          due_date: task.due_date || '',
          priority: task.priority || 'Medium',
          status: task.status || 'To Do',
        });
      } else {
        setForm(INITIAL_FORM);
      }
      setErrors({});
      setServerError('');
    }
  }, [isOpen, task]);

  if (!isOpen) return null;

  const validate = () => {
    const nextErrors = {};
    const trimmedTitle = form.title.trim();
    if (!trimmedTitle) {
      nextErrors.title = 'Task title is required.';
    } else if (trimmedTitle.length < 2) {
      nextErrors.title = 'Task title must be at least 2 characters.';
    } else if (trimmedTitle.length > 200) {
      nextErrors.title = 'Task title cannot exceed 200 characters.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    if (!validate()) return;

    setSubmitting(true);
    try {
      await onSubmit({
        title: form.title.trim(),
        description: form.description.trim(),
        due_date: form.due_date || null,
        priority: form.priority,
        status: form.status,
      });
      onClose();
    } catch (err) {
      const fieldErrs = extractFieldErrors(err);
      if (Object.keys(fieldErrs).length > 0) {
        setErrors(fieldErrs);
      }
      setServerError(extractApiError(err, 'Failed to save task.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-tf-brown-dark/35 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-tf-card rounded-2xl border border-tf-border shadow-card-hover max-w-md w-full overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-tf-border">
          <h2 className="text-base font-semibold text-tf-text">
            {isEditing ? 'Edit Task' : 'Add Task'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="p-1 rounded-lg text-tf-muted hover:text-tf-text hover:bg-tf-secondary transition-colors"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {serverError && (
            <div className="p-3 rounded-lg bg-tf-terracotta-bg border border-tf-terracotta-border text-sm text-tf-terracotta">
              {serverError}
            </div>
          )}

          <div>
            <label htmlFor="task-title" className="block text-xs font-medium text-tf-text mb-1.5">
              Task Title <span className="text-tf-terracotta">*</span>
            </label>
            <input
              id="task-title"
              name="title"
              type="text"
              value={form.title}
              onChange={handleChange}
              placeholder="e.g., Review quarterly deliverables"
              className={`w-full h-10 px-3.5 text-sm rounded-lg border bg-tf-bg text-tf-text placeholder:text-tf-muted focus:bg-tf-card focus:outline-none focus:ring-2 transition-colors ${
                errors.title
                  ? 'border-tf-terracotta focus:ring-tf-terracotta/15'
                  : 'border-tf-border focus:ring-tf-brown/15 focus:border-tf-brown'
              }`}
            />
            {errors.title && <p className="mt-1 text-xs text-tf-terracotta">{errors.title}</p>}
          </div>

          <div>
            <label htmlFor="task-description" className="block text-xs font-medium text-tf-text mb-1.5">
              Description
            </label>
            <textarea
              id="task-description"
              name="description"
              rows={3}
              value={form.description}
              onChange={handleChange}
              placeholder="Optional notes..."
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-tf-border bg-tf-bg text-tf-text placeholder:text-tf-muted focus:bg-tf-card focus:outline-none focus:ring-2 focus:ring-tf-brown/15 focus:border-tf-brown transition-colors resize-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="task-due-date" className="block text-xs font-medium text-tf-text mb-1.5">
                Due Date
              </label>
              <input
                id="task-due-date"
                name="due_date"
                type="date"
                value={form.due_date}
                onChange={handleChange}
                className="w-full h-10 px-3 text-sm rounded-lg border border-tf-border bg-tf-bg text-tf-text focus:bg-tf-card focus:outline-none focus:ring-2 focus:ring-tf-brown/15 focus:border-tf-brown transition-colors"
              />
            </div>

            <div>
              <label htmlFor="task-priority" className="block text-xs font-medium text-tf-text mb-1.5">
                Priority
              </label>
              <select
                id="task-priority"
                name="priority"
                value={form.priority}
                onChange={handleChange}
                className="w-full h-10 px-3 text-sm rounded-lg border border-tf-border bg-tf-bg text-tf-text focus:bg-tf-card focus:outline-none focus:ring-2 focus:ring-tf-brown/15 focus:border-tf-brown transition-colors"
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
              </select>
            </div>

            <div>
              <label htmlFor="task-status" className="block text-xs font-medium text-tf-text mb-1.5">
                Status
              </label>
              <select
                id="task-status"
                name="status"
                value={form.status}
                onChange={handleChange}
                className="w-full h-10 px-3 text-sm rounded-lg border border-tf-border bg-tf-bg text-tf-text focus:bg-tf-card focus:outline-none focus:ring-2 focus:ring-tf-brown/15 focus:border-tf-brown transition-colors"
              >
                <option value="To Do">To Do</option>
                <option value="In Progress">In Progress</option>
                <option value="Done">Done</option>
              </select>
            </div>
          </div>

          <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-tf-border">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2 text-sm font-medium text-tf-text bg-tf-bg border border-tf-border rounded-lg hover:bg-tf-secondary transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-tf-card bg-tf-brown-dark hover:bg-tf-brown rounded-lg transition-colors disabled:opacity-60"
            >
              {submitting && <LoadingSpinner size="sm" className="border-tf-card border-t-transparent" />}
              {isEditing ? 'Save Changes' : 'Add Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
