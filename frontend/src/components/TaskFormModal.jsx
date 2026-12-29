import { useEffect, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { LoadingSpinner } from './LoadingSpinner';
import { extractApiError, extractFieldErrors } from '../services/api';
import { taskService } from '../services/taskService';

const INITIAL_FORM = {
  title: '',
  description: '',
  due_date: '',
  priority: 'Medium',
  status: 'To Do',
  category_id: '',
  tag_ids: [],
};

const VALID_PRIORITIES = ['Low', 'Medium', 'High'];
const VALID_STATUSES = ['To Do', 'In Progress', 'Done'];

function toLocalISODate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getDateBounds() {
  const today = new Date();
  const minDate = toLocalISODate(today);

  const twoYearsLater = new Date(today);
  twoYearsLater.setFullYear(today.getFullYear() + 2);
  const maxDate = toLocalISODate(twoYearsLater);

  return { minDate, maxDate };
}

function validateTaskField(name, value, minDate, maxDate) {
  switch (name) {
    case 'title': {
      const trimmed = (value || '').trim();
      if (!trimmed) return 'Task title is required.';
      if (!/^[A-Za-z\s]+$/.test(value)) {
        return 'Only letters and spaces are allowed. Numbers and special characters are not allowed.';
      }
      if (trimmed.length < 3) return 'Task title must be at least 3 characters.';
      if (trimmed.length > 200) return 'Task title cannot exceed 200 characters.';
      return '';
    }
    case 'description': {
      const trimmed = (value || '').trim();
      if (trimmed && trimmed.length < 5) {
        return 'Description must be at least 5 characters if provided.';
      }
      if (trimmed.length > 1000) return 'Description cannot exceed 1000 characters.';
      return '';
    }
    case 'due_date': {
      if (!value) return '';
      if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return 'Please enter a valid date.';
      if (value < minDate) return 'Due date cannot be in the past.';
      if (value > maxDate) return 'Due date must be within 2 years from today.';
      return '';
    }
    case 'priority': {
      if (!VALID_PRIORITIES.includes(value)) return 'Please select a valid priority.';
      return '';
    }
    case 'status': {
      if (!VALID_STATUSES.includes(value)) return 'Please select a valid status.';
      return '';
    }
    default:
      return '';
  }
}

export default function TaskFormModal({
  isOpen,
  task = null,
  defaultDueDate = '',
  onClose,
  onSubmit,
}) {
  const isEditing = Boolean(task);
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [categories, setCategories] = useState([]);
  const [tags, setTags] = useState([]);
  const [showNewCat, setShowNewCat] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [creatingCat, setCreatingCat] = useState(false);

  const [newTagName, setNewTagName] = useState('');
  const [creatingTag, setCreatingTag] = useState(false);

  const { minDate, maxDate } = getDateBounds();

  useEffect(() => {
    if (!isOpen) return;

    let active = true;
    Promise.all([taskService.getCategories(), taskService.getTags()])
      .then(([catsData, tagsData]) => {
        if (!active) return;
        setCategories(catsData || []);
        setTags(tagsData || []);
      })
      .catch(() => {});

    if (task) {
      setForm({
        title: task.title || '',
        description: task.description || '',
        due_date: task.due_date || '',
        priority: task.priority || 'Medium',
        status: task.status || 'To Do',
        category_id: task.category?.id ? String(task.category.id) : '',
        tag_ids: (task.tags || []).map((t) => t.id),
      });
    } else {
      setForm({
        ...INITIAL_FORM,
        due_date: defaultDueDate || '',
      });
    }
    setErrors({});
    setServerError('');
    setShowNewCat(false);
    setNewCatName('');
    setNewTagName('');

    return () => {
      active = false;
    };
  }, [isOpen, task, defaultDueDate]);

  if (!isOpen) return null;

  const validateAll = () => {
    const nextErrors = {
      title: validateTaskField('title', form.title, minDate, maxDate),
      description: validateTaskField('description', form.description, minDate, maxDate),
      due_date: validateTaskField('due_date', form.due_date, minDate, maxDate),
      priority: validateTaskField('priority', form.priority, minDate, maxDate),
      status: validateTaskField('status', form.status, minDate, maxDate),
    };
    const filtered = Object.fromEntries(
      Object.entries(nextErrors).filter(([, msg]) => Boolean(msg))
    );
    setErrors(filtered);
    return Object.keys(filtered).length === 0;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    const fieldMsg = validateTaskField(name, value, minDate, maxDate);
    setErrors((prev) => ({ ...prev, [name]: fieldMsg }));
  };

  const handleToggleTag = (tagId) => {
    setForm((prev) => {
      const exists = prev.tag_ids.includes(tagId);
      return {
        ...prev,
        tag_ids: exists
          ? prev.tag_ids.filter((id) => id !== tagId)
          : [...prev.tag_ids, tagId],
      };
    });
  };

  const handleQuickCreateCategory = async () => {
    const trimmed = newCatName.trim();
    if (!trimmed) {
      setServerError('Category name is required.');
      return;
    }
    if (!/^[A-Za-z\s]+$/.test(newCatName)) {
      setServerError('Category name: only letters and spaces are allowed.');
      return;
    }
    if (trimmed.length < 2) {
      setServerError('Category name must be at least 2 characters.');
      return;
    }
    setCreatingCat(true);
    setServerError('');
    try {
      const created = await taskService.createCategory({ name: trimmed, color: '#6F4E37' });
      setCategories((prev) => [...prev, created]);
      setForm((prev) => ({ ...prev, category_id: String(created.id) }));
      setNewCatName('');
      setShowNewCat(false);
    } catch (err) {
      setServerError(extractApiError(err, 'Failed to create category.'));
    } finally {
      setCreatingCat(false);
    }
  };

  const handleQuickCreateTag = async () => {
    const trimmed = newTagName.trim();
    if (!trimmed) {
      setServerError('Tag name is required.');
      return;
    }
    if (!/^[A-Za-z\s]+$/.test(newTagName)) {
      setServerError('Tag name: only letters and spaces are allowed.');
      return;
    }
    if (trimmed.length < 2) {
      setServerError('Tag name must be at least 2 characters.');
      return;
    }
    setCreatingTag(true);
    setServerError('');
    try {
      const created = await taskService.createTag({ name: trimmed });
      setTags((prev) => [...prev, created]);
      setForm((prev) => ({
        ...prev,
        tag_ids: prev.tag_ids.includes(created.id) ? prev.tag_ids : [...prev.tag_ids, created.id],
      }));
      setNewTagName('');
    } catch (err) {
      setServerError(extractApiError(err, 'Failed to create tag.'));
    } finally {
      setCreatingTag(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    if (!validateAll()) return;

    setSubmitting(true);
    try {
      await onSubmit({
        title: form.title.trim(),
        description: form.description.trim(),
        due_date: form.due_date || null,
        priority: form.priority,
        status: form.status,
        category_id: form.category_id ? Number(form.category_id) : null,
        tag_ids: form.tag_ids,
      });
      onClose();
    } catch (err) {
      const fieldErrs = extractFieldErrors(err);
      if (Object.keys(fieldErrs).length > 0) {
        setErrors(fieldErrs);
        setServerError('');
      } else {
        setServerError(extractApiError(err, 'Failed to save task.'));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const selectedTags = tags.filter((t) => form.tag_ids.includes(t.id));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#33251D]/40 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-[#FFFDF9] rounded-2xl border border-[#E4D8C8] shadow-card-hover max-w-lg w-full max-h-[90vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E4D8C8] shrink-0">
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

        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto" noValidate>
          {serverError && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-600">
              {serverError}
            </div>
          )}

          <div>
            <label htmlFor="task-title" className="block text-sm font-medium text-[#33251D] mb-1.5">
              Task Title <span className="text-red-600">*</span>
            </label>
            <input
              id="task-title"
              name="title"
              type="text"
              value={form.title}
              onChange={handleChange}
              placeholder="e.g., Finalize quarterly roadmap"
              className={`w-full h-10 px-3.5 text-sm rounded-lg border bg-[#F5F0E8] text-[#33251D] placeholder:text-[#B5A89B] focus:bg-[#FFFDF9] focus:outline-none focus:ring-2 transition-colors ${
                errors.title
                  ? 'border-red-500 focus:ring-red-500/20 focus:border-red-500'
                  : 'border-[#E4D8C8] focus:ring-[#6F4E37]/15 focus:border-[#A07855]'
              }`}
            />
            {errors.title && <p className="mt-1 text-xs text-red-600">{errors.title}</p>}
          </div>

          <div>
            <label htmlFor="task-description" className="block text-sm font-medium text-[#33251D] mb-1.5">
              Description
            </label>
            <textarea
              id="task-description"
              name="description"
              rows={2}
              value={form.description}
              onChange={handleChange}
              placeholder="Optional notes or details..."
              className={`w-full px-3.5 py-2 text-sm rounded-lg border bg-[#F5F0E8] text-[#33251D] placeholder:text-[#B5A89B] focus:bg-[#FFFDF9] focus:outline-none focus:ring-2 transition-colors resize-none ${
                errors.description
                  ? 'border-red-500 focus:ring-red-500/20 focus:border-red-500'
                  : 'border-[#E4D8C8] focus:ring-[#6F4E37]/15 focus:border-[#A07855]'
              }`}
            />
            {errors.description && (
              <p className="mt-1 text-xs text-red-600">{errors.description}</p>
            )}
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
                min={minDate}
                max={maxDate}
                value={form.due_date}
                onChange={handleChange}
                className={`w-full h-10 px-3 text-sm rounded-lg border bg-[#F5F0E8] text-[#33251D] focus:bg-[#FFFDF9] focus:outline-none focus:ring-2 transition-colors ${
                  errors.due_date
                    ? 'border-red-500 focus:ring-red-500/20 focus:border-red-500'
                    : 'border-[#E4D8C8] focus:ring-[#6F4E37]/15 focus:border-[#A07855]'
                }`}
              />
              {errors.due_date && (
                <p className="mt-1 text-xs text-red-600">{errors.due_date}</p>
              )}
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
                className="w-full h-10 px-3 text-sm rounded-lg border border-[#E4D8C8] bg-[#F5F0E8] text-[#33251D] focus:bg-[#FFFDF9] focus:outline-none focus:ring-2 focus:ring-[#6F4E37]/15 focus:border-[#A07855]"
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
                className="w-full h-10 px-3 text-sm rounded-lg border border-[#E4D8C8] bg-[#F5F0E8] text-[#33251D] focus:bg-[#FFFDF9] focus:outline-none focus:ring-2 focus:ring-[#6F4E37]/15 focus:border-[#A07855]"
              >
                <option value="To Do">To Do</option>
                <option value="In Progress">In Progress</option>
                <option value="Done">Done</option>
              </select>
            </div>
          </div>

          {/* Category */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="task-category" className="block text-sm font-medium text-[#33251D]">
                Category
              </label>
              <button
                type="button"
                onClick={() => setShowNewCat((prev) => !prev)}
                className="text-xs font-medium text-[#6F4E37] hover:text-[#493323]"
              >
                {showNewCat ? 'Cancel' : '+ New Category'}
              </button>
            </div>

            {showNewCat ? (
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  placeholder="New category name..."
                  maxLength={60}
                  className="flex-1 h-9 px-3 text-sm rounded-lg border border-[#E4D8C8] bg-[#F5F0E8] text-[#33251D] focus:bg-[#FFFDF9] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleQuickCreateCategory}
                  disabled={creatingCat}
                  className="h-9 px-3 text-xs font-semibold text-[#FFFDF9] bg-[#493323] hover:bg-[#33251D] rounded-lg disabled:opacity-60"
                >
                  {creatingCat ? 'Adding...' : 'Add'}
                </button>
              </div>
            ) : (
              <select
                id="task-category"
                name="category_id"
                value={form.category_id}
                onChange={handleChange}
                className="w-full h-10 px-3 text-sm rounded-lg border border-[#E4D8C8] bg-[#F5F0E8] text-[#33251D] focus:bg-[#FFFDF9] focus:outline-none focus:ring-2 focus:ring-[#6F4E37]/15"
              >
                <option value="">Uncategorized</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Tags */}
          <div>
            <label className="block text-sm font-medium text-[#33251D] mb-1.5">Tags</label>

            {selectedTags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mb-2">
                {selectedTags.map((tag) => (
                  <span
                    key={tag.id}
                    className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#493323] text-[#FFFDF9]"
                  >
                    {tag.name}
                    <button
                      type="button"
                      onClick={() => handleToggleTag(tag.id)}
                      className="hover:text-[#EAE0D2]"
                      aria-label={`Remove tag ${tag.name}`}
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}

            {tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mb-2.5">
                {tags
                  .filter((t) => !form.tag_ids.includes(t.id))
                  .map((tag) => (
                    <button
                      key={tag.id}
                      type="button"
                      onClick={() => handleToggleTag(tag.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#F5F0E8] hover:bg-[#EAE0D2] text-[#6F4E37] border border-[#E4D8C8] transition-colors"
                    >
                      <Plus className="w-3 h-3" />
                      {tag.name}
                    </button>
                  ))}
              </div>
            )}

            <div className="flex items-center gap-2">
              <input
                type="text"
                value={newTagName}
                onChange={(e) => setNewTagName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleQuickCreateTag();
                  }
                }}
                placeholder="Create a new tag..."
                maxLength={40}
                className="flex-1 h-9 px-3 text-xs rounded-lg border border-[#E4D8C8] bg-[#F5F0E8] text-[#33251D] placeholder:text-[#B5A89B] focus:bg-[#FFFDF9] focus:outline-none"
              />
              <button
                type="button"
                onClick={handleQuickCreateTag}
                disabled={creatingTag || !newTagName.trim()}
                className="h-9 px-3 text-xs font-semibold text-[#33251D] bg-[#EAE0D2] hover:bg-[#D6C2A8] rounded-lg transition-colors disabled:opacity-50"
              >
                {creatingTag ? 'Adding...' : 'Add Tag'}
              </button>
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
              {submitting && (
                <LoadingSpinner size="sm" className="border-[#FFFDF9] border-t-transparent" />
              )}
              {isEditing ? 'Save Changes' : 'Add Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
