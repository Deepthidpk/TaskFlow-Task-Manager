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
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#33251D]/40 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-[#FFFDF9] rounded-2xl border border-[#E4D8C8] shadow-card-hover max-w-md w-full p-6">
        <div className="flex items-start gap-4">
          <div className="w-10 h-10 rounded-full bg-[#F7EBE8] border border-[#E3BFB8] flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5 text-[#9E4737]" />
          </div>
          <div className="flex-1">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[#33251D]">{title}</h3>
              <button
                type="button"
                onClick={onCancel}
                disabled={loading}
                className="text-[#817366] hover:text-[#33251D] transition-colors"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="mt-2 text-sm text-[#817366] leading-relaxed">{message}</p>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="px-4 py-2 text-sm font-medium text-[#33251D] bg-[#FFFDF9] border border-[#E4D8C8] rounded-lg hover:bg-[#F5F0E8] transition-colors disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#FFFDF9] bg-[#9E4737] rounded-lg hover:bg-[#853A2C] transition-colors disabled:opacity-60"
          >
            {loading && <LoadingSpinner size="sm" className="border-[#FFFDF9] border-t-transparent" />}
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
