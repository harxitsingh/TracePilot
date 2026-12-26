import React from 'react';

const METHOD_STYLES = {
  GET: 'bg-secondary/10 text-secondary-text border-secondary/30',
  POST: 'bg-primary/10 text-primary-text border-primary/30',
  PUT: 'bg-warning/10 text-warning-text border-warning/30',
  PATCH: 'bg-warning/10 text-warning-text border-warning/30',
  DELETE: 'bg-danger/10 text-danger-text border-danger/30',
};

export function MethodBadge({ method }) {
  return (
    <span
      className={`mono-text inline-flex items-center rounded border px-1.5 py-0.5 text-[11px] font-medium ${
        METHOD_STYLES[method] || 'border-border bg-surface-hover text-text-muted'
      }`}
    >
      {method}
    </span>
  );
}

export function StatusBadge({ code }) {
  let cls = 'border-success/30 bg-success/10 text-success-text';
  if (code >= 500) {
    cls = 'border-danger/30 bg-danger/10 text-danger-text';
  } else if (code >= 400) {
    cls = 'border-warning/30 bg-warning/10 text-warning-text';
  } else if (code >= 300) {
    cls = 'border-secondary/30 bg-secondary/10 text-secondary-text';
  }

  return (
    <span
      className={`mono-text inline-flex items-center rounded border px-1.5 py-0.5 text-[11px] font-medium ${cls}`}
    >
      {code}
    </span>
  );
}

const STATE_STYLES = {
  healthy: 'border-success/30 bg-success/10 text-success-text',
  active: 'border-success/30 bg-success/10 text-success-text',
  resolved: 'border-success/30 bg-success/10 text-success-text',
  online: 'border-success/30 bg-success/10 text-success-text',
  production: 'border-success/30 bg-success/10 text-success-text',
  warning: 'border-warning/30 bg-warning/10 text-warning-text',
  degraded: 'border-warning/30 bg-warning/10 text-warning-text',
  staging: 'border-warning/30 bg-warning/10 text-warning-text',
  critical: 'border-danger/30 bg-danger/10 text-danger-text',
  unresolved: 'border-danger/30 bg-danger/10 text-danger-text',
  revoked: 'border-danger/30 bg-danger/10 text-danger-text',
  offline: 'border-danger/30 bg-danger/10 text-danger-text',
  development: 'border-secondary/30 bg-secondary/10 text-secondary-text',
};

export default function SemanticBadge({ status, label, className = '' }) {
  const key = String(status || '').toLowerCase();
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium capitalize ${
        STATE_STYLES[key] || 'border-border bg-surface-hover text-text-muted'
      } ${className}`}
    >
      {label || status}
    </span>
  );
}
