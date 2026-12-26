import React, { useState, useId } from 'react';

/**
 * Lightweight keyboard- and hover-accessible tooltip for truncated routes and icon hints.
 */
export default function Tooltip({ content, children, position = 'top' }) {
  const [open, setOpen] = useState(false);
  const tooltipId = useId();

  if (!content) return children;

  const posClasses =
    position === 'bottom'
      ? 'top-full left-1/2 mt-1.5 -translate-x-1/2'
      : 'bottom-full left-1/2 mb-1.5 -translate-x-1/2';

  return (
    <span
      className="relative inline-flex max-w-full items-center"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
    >
      <span aria-describedby={open ? tooltipId : undefined} className="min-w-0 max-w-full">
        {children}
      </span>
      {open && (
        <span
          id={tooltipId}
          role="tooltip"
          className={`mono-text pointer-events-none absolute z-50 w-max max-w-xs break-all rounded-lg border border-border bg-surface px-2.5 py-1.5 text-[11px] font-normal text-text shadow-popover ${posClasses}`}
        >
          {content}
        </span>
      )}
    </span>
  );
}
