import React, { useId } from 'react';
import { AlertTriangle, Loader2 } from 'lucide-react';
import AccessibleModal from './AccessibleModal';

/**
 * Reusable accessible confirmation dialog for destructive actions
 * (delete alert, delete deployment, delete project, revoke key, etc.).
 */
export default function ConfirmModal({
  open,
  title,
  description,
  confirmLabel = 'Delete',
  cancelLabel = 'Cancel',
  variant = 'danger',
  loading = false,
  error = '',
  onConfirm,
  onCancel,
}) {
  const titleId = useId();
  const isDanger = variant === 'danger';

  return (
    <AccessibleModal
      open={open}
      onClose={loading ? undefined : onCancel}
      labelledBy={titleId}
      closeOnBackdrop={!loading}
      closeOnEscape={!loading}
    >
      <div className="flex items-start gap-3">
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border ${
            isDanger
              ? 'border-[#EF4444]/30 bg-[#EF4444]/10 text-[#EF4444]'
              : 'border-[#F59E0B]/30 bg-[#F59E0B]/10 text-[#F59E0B]'
          }`}
        >
          <AlertTriangle className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <h2 id={titleId} className="text-base font-semibold text-[#FAFAFA]">
            {title}
          </h2>
          <div className="mt-1.5 text-sm leading-relaxed text-[#A1A1AA]">{description}</div>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-4 rounded-lg border border-[#EF4444]/30 bg-[#EF4444]/10 px-3 py-2 text-xs text-[#FCA5A5]"
        >
          {error}
        </div>
      )}

      <div className="mt-6 flex justify-end gap-2">
        <button type="button" disabled={loading} onClick={onCancel} className="btn-secondary">
          {cancelLabel}
        </button>
        <button
          type="button"
          disabled={loading}
          onClick={onConfirm}
          className={
            isDanger
              ? 'inline-flex items-center justify-center gap-2 rounded-lg bg-[#EF4444] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#DC2626] disabled:opacity-50'
              : 'btn-primary'
          }
        >
          {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          {confirmLabel}
        </button>
      </div>
    </AccessibleModal>
  );
}
