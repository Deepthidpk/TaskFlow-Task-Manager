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
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#33251D]/40 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-[#FFFDF9] rounded-2xl border border-[#E4D8C8] shadow-card-hover max-w-lg w-full overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E4D8C8]">
          <h2 className="text-base font-semibold text-[#33251D]">
            {isEditing ? 'Edit Task' : 'Add Task'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="text-[#817366] hover:text-[#33251D] transition-colors"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {serverError && (
            <div className="p-3 rounded-lg bg-[#F7EBE8] border border-[#E3BFB8] text-sm text-[#9E4737]">
              {serverError}
            </div>
          )}

          <div>
            <label htmlFor="task-title" className="block text-sm font-medium text-[#33251D] mb-1.5">
              Task Title <span className="text-[#9E4737]">*</span>
            </label>
            <input
              id="task-title"
              name="title"
              type="text"
              value={form.title}
              onChange={handleChange}
              placeholder="e.g., Finalize quarterly roadmap"
              className={`w-full h-10 px-3.5 text-sm rounded-lg border bg-[#F5F0E8] text-[#33251D] placeholder:text-[#817366] focus:bg-[#FFFDF9] focus:outline-none focus:ring-2 transition-colors ${
                errors.title
                  ? 'border-[#9E4737] focus:ring-[#9E4737]/20 focus:border-[#9E4737]'
                  : 'border-[#E4D8C8] focus:ring-[#6F4E37]/15 focus:border-[#A07855]'
              }`}
            />
            {errors.title && <p className="mt-1 text-xs text-[#9E4737]">{errors.title}</p>}
          </div>

          <div>
            <label htmlFor="task-description" className="block text-sm font-medium text-[#33251D] mb-1.5">
              Description
            </label>
            <textarea
              id="task-description"
              name="description"
              rows={3}
              value={form.description}
              onChange={handleChange}
              placeholder="Optional notes or details..."
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#E4D8C8] bg-[#F5F0E8] text-[#33251D] placeholder:text-[#817366] focus:bg-[#FFFDF9] focus:outline-none focus:ring-2 focus:ring-[#6F4E37]/15 focus:border-[#A07855] transition-colors resize-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label htmlFor="task-due-date" className="block text-sm font-medium text-[#33251D] mb-1.5">
                Due Date
              </label>
              <input
                id="task-due-date"
                name="due_date"
                type="date"
                value={form.due_date}
                onChange={handleChange}
                className="w-full h-10 px-3 text-sm rounded-lg border border-[#E4D8C8] bg-[#F5F0E8] text-[#33251D] focus:bg-[#FFFDF9] focus:outline-none focus:ring-2 focus:ring-[#6F4E37]/15 focus:border-[#A07855] transition-colors"
              />
            </div>

            <div>
              <label htmlFor="task-priority" className="block text-sm font-medium text-[#33251D] mb-1.5">
                Priority
              </label>
              <select
                id="task-priority"
                name="priority"
                value={form.priority}
                onChange={handleChange}
                className="w-full h-10 px-3 text-sm rounded-lg border border-[#E4D8C8] bg-[#F5F0E8] text-[#33251D] focus:bg-[#FFFDF9] focus:outline-none focus:ring-2 focus:ring-[#6F4E37]/15 focus:border-[#A07855] transition-colors"
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
              </select>
            </div>

            <div>
              <label htmlFor="task-status" className="block text-sm font-medium text-[#33251D] mb-1.5">
                Status
              </label>
              <select
                id="task-status"
                name="status"
                value={form.status}
                onChange={handleChange}
                className="w-full h-10 px-3 text-sm rounded-lg border border-[#E4D8C8] bg-[#F5F0E8] text-[#33251D] focus:bg-[#FFFDF9] focus:outline-none focus:ring-2 focus:ring-[#6F4E37]/15 focus:border-[#A07855] transition-colors"
              >
                <option value="To Do">To Do</option>
                <option value="In Progress">In Progress</option>
                <option value="Done">Done</option>
              </select>
            </div>
          </div>

          <div className="pt-4 flex items-center justify-end gap-3 border-t border-[#E4D8C8]">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2 text-sm font-medium text-[#33251D] bg-[#FFFDF9] border border-[#E4D8C8] rounded-lg hover:bg-[#F5F0E8] transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#FFFDF9] bg-[#493323] rounded-lg hover:bg-[#33251D] transition-colors disabled:opacity-60"
            >
              {submitting && <LoadingSpinner size="sm" className="border-[#FFFDF9] border-t-transparent" />}
              {isEditing ? 'Save Changes' : 'Add Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
