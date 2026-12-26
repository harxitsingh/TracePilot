import React from 'react';

/**
 * Minimal vector logo mark for TracePilot supporting both Light and Dark themes.
 * Represents an HTTP telemetry pulse with a secondary accent node.
 */
export default function Logo({ size = 28, showWordmark = true, className = '' }) {
  return (
    <span className={`inline-flex select-none items-center gap-2.5 ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect
          x="1"
          y="1"
          width="30"
          height="30"
          rx="7"
          className="fill-surface stroke-border"
          strokeWidth="1.5"
        />
        <path
          d="M6 17H10.5L13 11L17 22L19.75 15L21.75 17H26"
          className="stroke-primary-text"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="24" cy="9" r="2.2" className="fill-secondary" />
      </svg>
      {showWordmark && (
        <span className="text-[15px] font-semibold tracking-tight text-text">
          Trace<span className="text-primary-text">Pilot</span>
        </span>
      )}
    </span>
  );
}
