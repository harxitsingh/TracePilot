import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

/**
 * Consistent error banner with optional Retry action for API-backed views.
 */
export default function ErrorState({ message, onRetry, retrying = false }) {
  if (!message) return null;

  return (
    <div
      role="alert"
      className="flex flex-col justify-between gap-3 rounded-xl border border-danger/30 bg-danger/10 px-4 py-3.5 text-sm sm:flex-row sm:items-center"
    >
      <div className="flex items-start gap-2.5">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-danger-text" />
        <span className="text-xs leading-relaxed text-danger-text sm:text-sm">{message}</span>
      </div>
      {typeof onRetry === 'function' && (
        <button
          type="button"
          onClick={onRetry}
          disabled={retrying}
          className="btn-secondary shrink-0 px-3 py-1.5 text-xs"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${retrying ? 'animate-spin' : ''}`} />
          Retry
        </button>
      )}
    </div>
  );
}
