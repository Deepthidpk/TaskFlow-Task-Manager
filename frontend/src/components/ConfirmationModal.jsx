import { AlertTriangle, X } from 'lucide-react';
import { LoadingSpinner } from './LoadingSpinner';

export default function ConfirmationModal({
  isOpen,
  title = 'Delete Task',
  message = 'Are you sure you want to delete this task? This action cannot be undone.',
  confirmLabel = 'Delete',
  cancelLabel = 'Cancel',
  onConfirm,
  onCancel,
  loading = false,
}) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-tf-brown-dark/35 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-tf-card rounded-2xl border border-tf-border shadow-card-hover max-w-md w-full p-6">
        <div className="flex items-start gap-3.5">
          <div className="w-9 h-9 rounded-full bg-tf-terracotta-bg border border-tf-terracotta-border flex items-center justify-center shrink-0">
            <AlertTriangle className="w-4 h-4 text-tf-terracotta" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-tf-text">{title}</h3>
              <button
                type="button"
                onClick={onCancel}
                disabled={loading}
                className="text-tf-muted hover:text-tf-text transition-colors"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="mt-2 text-sm text-tf-muted leading-relaxed">{message}</p>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="px-4 py-2 text-sm font-medium text-tf-text bg-tf-bg border border-tf-border rounded-lg hover:bg-tf-secondary transition-colors disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-tf-card bg-tf-terracotta hover:opacity-90 rounded-lg transition-opacity disabled:opacity-60"
          >
            {loading && <LoadingSpinner size="sm" className="border-tf-card border-t-transparent" />}
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
