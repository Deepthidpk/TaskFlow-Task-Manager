import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  Edit3,
  FolderKanban,
  ListPlus,
  Plus,
  Tag as TagIcon,
  Trash2,
  X,
} from 'lucide-react';
import { taskService } from '../services/taskService';
import { extractApiError } from '../services/api';
import { useToast } from '../context/ToastContext';
import ConfirmationModal from '../components/ConfirmationModal';
import { LoadingSpinner } from '../components/LoadingSpinner';

const COLOR_PRESETS = [
  '#6F4E37',
  '#493323',
  '#A07855',
  '#4D6B53',
  '#946828',
  '#9E4737',
  '#5B6B7C',
  '#7A5C61',
];

export default function CategoriesTags() {
  const { showToast } = useToast();

  const [categories, setCategories] = useState([]);
  const [tags, setTags] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Category form state
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catColor, setCatColor] = useState('#6F4E37');
  const [editingCat, setEditingCat] = useState(null);
  const [savingCat, setSavingCat] = useState(false);

  // Tag form state
  const [tagName, setTagName] = useState('');
  const [editingTag, setEditingTag] = useState(null);
  const [editingTagName, setEditingTagName] = useState('');
  const [savingTag, setSavingTag] = useState(false);

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState(null); // { type: 'category'|'tag', item }
  const [deleting, setDeleting] = useState(false);

  // Assign existing tasks modal
  const [assignCat, setAssignCat] = useState(null);
  const [allTasks, setAllTasks] = useState([]);
  const [loadingTasks, setLoadingTasks] = useState(false);
  const [selectedTaskIds, setSelectedTaskIds] = useState([]);
  const [savingAssign, setSavingAssign] = useState(false);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [catsData, tagsData] = await Promise.all([
        taskService.getCategories(),
        taskService.getTags(),
      ]);
      setCategories(catsData || []);
      setTags(tagsData || []);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load categories and tags.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const resetCategoryForm = () => {
    setEditingCat(null);
    setCatName('');
    setCatDesc('');
    setCatColor('#6F4E37');
  };

  const handleStartEditCategory = (cat) => {
    setEditingCat(cat);
    setCatName(cat.name);
    setCatDesc(cat.description || '');
    setCatColor(cat.color || '#6F4E37');
  };

  const handleSaveCategory = async (e) => {
    e.preventDefault();
    const trimmed = catName.trim();
    if (trimmed.length < 2) {
      showToast('Category name must be at least 2 characters.', 'error');
      return;
    }

    setSavingCat(true);
    try {
      const payload = {
        name: trimmed,
        description: catDesc.trim(),
        color: catColor,
      };
      if (editingCat) {
        await taskService.updateCategory(editingCat.id, payload);
        showToast('Category updated successfully.', 'success');
      } else {
        await taskService.createCategory(payload);
        showToast('Category created successfully.', 'success');
      }
      resetCategoryForm();
      await fetchAll();
    } catch (err) {
      showToast(extractApiError(err, 'Failed to save category.'), 'error');
    } finally {
      setSavingCat(false);
    }
  };

  const handleCreateTag = async (e) => {
    e.preventDefault();
    const trimmed = tagName.trim();
    if (trimmed.length < 2) {
      showToast('Tag name must be at least 2 characters.', 'error');
      return;
    }

    setSavingTag(true);
    try {
      await taskService.createTag({ name: trimmed });
      setTagName('');
      showToast('Tag created successfully.', 'success');
      await fetchAll();
    } catch (err) {
      showToast(extractApiError(err, 'Failed to create tag.'), 'error');
    } finally {
      setSavingTag(false);
    }
  };

  const handleSaveTagEdit = async (tag) => {
    const trimmed = editingTagName.trim();
    if (trimmed.length < 2) {
      showToast('Tag name must be at least 2 characters.', 'error');
      return;
    }
    try {
      await taskService.updateTag(tag.id, { name: trimmed });
      setEditingTag(null);
      setEditingTagName('');
      showToast('Tag updated successfully.', 'success');
      await fetchAll();
    } catch (err) {
      showToast(extractApiError(err, 'Failed to update tag.'), 'error');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      if (deleteTarget.type === 'category') {
        await taskService.deleteCategory(deleteTarget.item.id);
        showToast('Category deleted. Associated tasks are now uncategorized.', 'success');
      } else {
        await taskService.deleteTag(deleteTarget.item.id);
        showToast('Tag deleted successfully.', 'success');
      }
      setDeleteTarget(null);
      await fetchAll();
    } catch (err) {
      showToast(extractApiError(err, 'Failed to delete item.'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const handleOpenAssignModal = async (category) => {
    setAssignCat(category);
    setLoadingTasks(true);
    try {
      const collected = [];
      let page = 1;
      let hasNext = true;
      while (hasNext) {
        const data = await taskService.getTasks({ ordering: '-created_at', page });
        collected.push(...(data.results || []));
        hasNext = Boolean(data.next);
        page += 1;
      }
      setAllTasks(collected);
      setSelectedTaskIds(
        collected.filter((t) => t.category?.id === category.id).map((t) => t.id)
      );
    } catch (err) {
      showToast(extractApiError(err, 'Failed to load existing tasks.'), 'error');
      setAssignCat(null);
    } finally {
      setLoadingTasks(false);
    }
  };

  const handleToggleAssignTask = (taskId) => {
    setSelectedTaskIds((prev) =>
      prev.includes(taskId) ? prev.filter((id) => id !== taskId) : [...prev, taskId]
    );
  };

  const handleSaveAssignTasks = async () => {
    if (!assignCat) return;
    setSavingAssign(true);
    try {
      const updates = [];
      for (const task of allTasks) {
        const wasInCategory = task.category?.id === assignCat.id;
        const isNowSelected = selectedTaskIds.includes(task.id);
        if (!wasInCategory && isNowSelected) {
          updates.push(taskService.patchTask(task.id, { category_id: assignCat.id }));
        } else if (wasInCategory && !isNowSelected) {
          updates.push(taskService.patchTask(task.id, { category_id: null }));
        }
      }
      await Promise.all(updates);
      showToast(`Updated tasks in "${assignCat.name}".`, 'success');
      setAssignCat(null);
      await fetchAll();
    } catch (err) {
      showToast(extractApiError(err, 'Failed to update task categories.'), 'error');
    } finally {
      setSavingAssign(false);
    }
  };

  if (loading) {
    return (
      <div className="py-16 flex flex-col items-center justify-center gap-2">
        <LoadingSpinner size="lg" />
        <p className="text-sm text-[#817366]">Loading categories and tags...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-[#FFFDF9] rounded-2xl border border-[#E3BFB8] p-8 text-center">
        <AlertCircle className="w-7 h-7 text-[#9E4737] mx-auto mb-2" />
        <p className="text-sm font-medium text-[#9E4737]">{error}</p>
        <button
          type="button"
          onClick={fetchAll}
          className="mt-4 px-4 py-2 text-sm font-medium text-[#FFFDF9] bg-[#493323] rounded-lg hover:bg-[#33251D]"
        >
          Retry
        </button>
      </div>
    );
  }

  const defaultCategories = categories.filter((c) => c.is_default);
  const customCategories = categories.filter((c) => !c.is_default);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#33251D]">Categories &amp; Tags</h1>
        <p className="text-sm text-[#817366] mt-0.5">
          Organize your tasks with predefined or custom categories and reusable tags.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Categories Section */}
        <section className="lg:col-span-7 bg-[#FFFDF9] rounded-2xl border border-[#E4D8C8] p-6 shadow-card space-y-6">
          <div className="flex items-center gap-2">
            <FolderKanban className="w-5 h-5 text-[#6F4E37]" />
            <h2 className="text-base font-semibold text-[#33251D]">Categories</h2>
          </div>

          {/* Add / Edit Category Form */}
          <form
            onSubmit={handleSaveCategory}
            className="p-4 rounded-xl bg-[#F5F0E8] border border-[#E4D8C8] space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#6F4E37]">
                {editingCat ? `Edit "${editingCat.name}"` : 'New Custom Category'}
              </h3>
              {editingCat && (
                <button
                  type="button"
                  onClick={resetCategoryForm}
                  className="text-xs text-[#817366] hover:text-[#33251D]"
                >
                  Cancel edit
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                placeholder="Category name"
                maxLength={60}
                className="h-9 px-3 text-sm rounded-lg border border-[#E4D8C8] bg-[#FFFDF9] text-[#33251D] placeholder:text-[#B5A89B] focus:outline-none focus:ring-2 focus:ring-[#6F4E37]/15"
              />
              <input
                type="text"
                value={catDesc}
                onChange={(e) => setCatDesc(e.target.value)}
                placeholder="Short description (optional)"
                className="h-9 px-3 text-sm rounded-lg border border-[#E4D8C8] bg-[#FFFDF9] text-[#33251D] placeholder:text-[#B5A89B] focus:outline-none focus:ring-2 focus:ring-[#6F4E37]/15"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-[#817366] mr-1">Color:</span>
                {COLOR_PRESETS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setCatColor(hex)}
                    style={{ backgroundColor: hex }}
                    className={`w-6 h-6 rounded-full border-2 transition-transform ${
                      catColor === hex ? 'border-[#33251D] scale-110' : 'border-transparent'
                    }`}
                    aria-label={`Select color ${hex}`}
                  />
                ))}
              </div>

              <button
                type="submit"
                disabled={savingCat}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-[#FFFDF9] bg-[#493323] hover:bg-[#33251D] rounded-lg transition-colors disabled:opacity-60"
              >
                <Plus className="w-3.5 h-3.5" />
                {editingCat ? 'Update Category' : 'Add Category'}
              </button>
            </div>
          </form>

          {/* Default Categories */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#817366]">
              Default Categories
            </h3>
            <ul className="divide-y divide-[#E4D8C8] border border-[#E4D8C8] rounded-xl overflow-hidden">
              {defaultCategories.map((cat) => (
                <li
                  key={cat.id}
                  className="px-4 py-3 bg-[#FFFDF9] flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="w-3 h-3 rounded-full shrink-0"
                      style={{ backgroundColor: cat.color }}
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-[#33251D] truncate">
                          {cat.name}
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-[#EAE0D2] text-[#6F4E37]">
                          Default
                        </span>
                      </div>
                      {cat.description && (
                        <p className="text-xs text-[#817366] truncate">{cat.description}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs font-medium text-[#817366]">
                      {cat.task_count} {cat.task_count === 1 ? 'task' : 'tasks'}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleOpenAssignModal(cat)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[#6F4E37] bg-[#F5F0E8] hover:bg-[#EAE0D2] border border-[#E4D8C8] rounded-lg transition-colors"
                      title={`Assign tasks to ${cat.name}`}
                    >
                      <ListPlus className="w-3.5 h-3.5" />
                      Assign
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          {/* Custom Categories */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#817366]">
              Custom Categories ({customCategories.length})
            </h3>
            {customCategories.length === 0 ? (
              <p className="text-xs text-[#817366] py-4 text-center rounded-xl border border-dashed border-[#D6C2A8]">
                No custom categories yet. Create one above.
              </p>
            ) : (
              <ul className="divide-y divide-[#E4D8C8] border border-[#E4D8C8] rounded-xl overflow-hidden">
                {customCategories.map((cat) => (
                  <li
                    key={cat.id}
                    className="px-4 py-3 bg-[#FFFDF9] flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{ backgroundColor: cat.color }}
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#33251D] truncate">{cat.name}</p>
                        {cat.description && (
                          <p className="text-xs text-[#817366] truncate">{cat.description}</p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs font-medium text-[#817366] mr-1">
                        {cat.task_count} {cat.task_count === 1 ? 'task' : 'tasks'}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleOpenAssignModal(cat)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[#6F4E37] bg-[#F5F0E8] hover:bg-[#EAE0D2] border border-[#E4D8C8] rounded-lg transition-colors"
                        title={`Assign tasks to ${cat.name}`}
                      >
                        <ListPlus className="w-3.5 h-3.5" />
                        Assign
                      </button>
                      <button
                        type="button"
                        onClick={() => handleStartEditCategory(cat)}
                        className="p-1.5 rounded-lg text-[#817366] hover:text-[#493323] hover:bg-[#EAE0D2]/60"
                        title="Edit category"
                        aria-label={`Edit ${cat.name}`}
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget({ type: 'category', item: cat })}
                        className="p-1.5 rounded-lg text-[#817366] hover:text-[#9E4737] hover:bg-[#F7EBE8]"
                        title="Delete category"
                        aria-label={`Delete ${cat.name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        {/* Tags Section */}
        <section className="lg:col-span-5 bg-[#FFFDF9] rounded-2xl border border-[#E4D8C8] p-6 shadow-card space-y-5">
          <div className="flex items-center gap-2">
            <TagIcon className="w-5 h-5 text-[#6F4E37]" />
            <h2 className="text-base font-semibold text-[#33251D]">Tags ({tags.length})</h2>
          </div>

          <form onSubmit={handleCreateTag} className="flex items-center gap-2">
            <input
              type="text"
              value={tagName}
              onChange={(e) => setTagName(e.target.value)}
              placeholder="New tag name (e.g., Urgent)"
              maxLength={40}
              className="flex-1 h-9 px-3 text-sm rounded-lg border border-[#E4D8C8] bg-[#F5F0E8] text-[#33251D] placeholder:text-[#B5A89B] focus:bg-[#FFFDF9] focus:outline-none focus:ring-2 focus:ring-[#6F4E37]/15"
            />
            <button
              type="submit"
              disabled={savingTag}
              className="h-9 inline-flex items-center gap-1.5 px-3.5 text-xs font-semibold text-[#FFFDF9] bg-[#493323] hover:bg-[#33251D] rounded-lg transition-colors disabled:opacity-60 shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Tag
            </button>
          </form>

          {tags.length === 0 ? (
            <p className="text-xs text-[#817366] py-8 text-center rounded-xl border border-dashed border-[#D6C2A8]">
              No tags created yet. Add reusable tags above or while creating a task.
            </p>
          ) : (
            <ul className="divide-y divide-[#E4D8C8] border border-[#E4D8C8] rounded-xl overflow-hidden">
              {tags.map((tag) => {
                const isEditing = editingTag?.id === tag.id;
                return (
                  <li
                    key={tag.id}
                    className="px-4 py-3 bg-[#FFFDF9] flex items-center justify-between gap-2"
                  >
                    {isEditing ? (
                      <div className="flex items-center gap-2 flex-1">
                        <input
                          type="text"
                          value={editingTagName}
                          onChange={(e) => setEditingTagName(e.target.value)}
                          maxLength={40}
                          className="flex-1 h-8 px-2.5 text-xs rounded-md border border-[#A07855] bg-[#FFFDF9] text-[#33251D] focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => handleSaveTagEdit(tag)}
                          className="p-1.5 rounded-md text-[#4D6B53] hover:bg-[#EEF3EE]"
                          aria-label="Save tag"
                        >
                          <Check className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingTag(null)}
                          className="p-1.5 rounded-md text-[#817366] hover:bg-[#F5F0E8]"
                          aria-label="Cancel tag edit"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#F5F0E8] border border-[#E4D8C8] text-[#33251D] truncate">
                            {tag.name}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="text-xs text-[#817366] mr-1">
                            {tag.task_count} {tag.task_count === 1 ? 'task' : 'tasks'}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingTag(tag);
                              setEditingTagName(tag.name);
                            }}
                            className="p-1.5 rounded-lg text-[#817366] hover:text-[#493323] hover:bg-[#EAE0D2]/60"
                            title="Edit tag"
                            aria-label={`Edit ${tag.name}`}
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget({ type: 'tag', item: tag })}
                            className="p-1.5 rounded-lg text-[#817366] hover:text-[#9E4737] hover:bg-[#F7EBE8]"
                            title="Delete tag"
                            aria-label={`Delete ${tag.name}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      <ConfirmationModal
        isOpen={Boolean(deleteTarget)}
        title={deleteTarget?.type === 'category' ? 'Delete Category' : 'Delete Tag'}
        message={
          deleteTarget?.type === 'category'
            ? `Delete "${deleteTarget.item.name}"? Affected tasks will become uncategorized and will not be deleted.`
            : deleteTarget
            ? `Delete tag "${deleteTarget.item.name}"? It will be removed from any assigned tasks.`
            : ''
        }
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
        loading={deleting}
      />

      {/* Assign Existing Tasks Modal */}
      {assignCat && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#33251D]/40 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-[#FFFDF9] rounded-2xl border border-[#E4D8C8] shadow-card-hover max-w-lg w-full max-h-[85vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#E4D8C8]">
              <div className="flex items-center gap-2.5">
                <span
                  className="w-3 h-3 rounded-full shrink-0"
                  style={{ backgroundColor: assignCat.color }}
                />
                <h2 className="text-base font-semibold text-[#33251D]">
                  Assign Tasks to {assignCat.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setAssignCat(null)}
                disabled={savingAssign}
                className="text-[#817366] hover:text-[#33251D]"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto flex-1">
              {loadingTasks ? (
                <div className="py-10 flex flex-col items-center gap-2">
                  <LoadingSpinner size="md" />
                  <p className="text-xs text-[#817366]">Loading your tasks...</p>
                </div>
              ) : allTasks.length === 0 ? (
                <p className="text-sm text-[#817366] text-center py-8">
                  You don&apos;t have any tasks yet.
                </p>
              ) : (
                <ul className="divide-y divide-[#E4D8C8] border border-[#E4D8C8] rounded-xl overflow-hidden">
                  {allTasks.map((task) => {
                    const checked = selectedTaskIds.includes(task.id);
                    const otherCat =
                      task.category && task.category.id !== assignCat.id
                        ? task.category.name
                        : null;
                    return (
                      <li key={task.id} className="bg-[#FFFDF9] hover:bg-[#F5F0E8]/60">
                        <label className="flex items-center justify-between gap-3 px-4 py-3 cursor-pointer">
                          <div className="flex items-center gap-3 min-w-0">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => handleToggleAssignTask(task.id)}
                              className="rounded border-[#D6C2A8] text-[#493323] focus:ring-[#6F4E37]"
                            />
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-[#33251D] truncate">
                                {task.title}
                              </p>
                              <p className="text-[11px] text-[#817366]">
                                {task.status} · {task.priority}
                                {otherCat ? ` · Currently in ${otherCat}` : ''}
                              </p>
                            </div>
                          </div>
                        </label>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <div className="px-6 py-4 bg-[#F5F0E8]/60 border-t border-[#E4D8C8] flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setAssignCat(null)}
                disabled={savingAssign}
                className="px-4 py-2 text-sm font-medium text-[#33251D] bg-[#FFFDF9] border border-[#E4D8C8] rounded-lg hover:bg-[#F5F0E8]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveAssignTasks}
                disabled={savingAssign || loadingTasks}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-[#FFFDF9] bg-[#493323] hover:bg-[#33251D] rounded-lg disabled:opacity-60"
              >
                {savingAssign && (
                  <LoadingSpinner size="sm" className="border-[#FFFDF9] border-t-transparent" />
                )}
                Save Assignments
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
