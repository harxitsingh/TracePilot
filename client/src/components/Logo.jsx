import React from 'react';

/**
 * Original minimal SVG logo mark for TracePilot.
 * Represents a live request trace pulse with a cyan telemetry node.
 */
export default function Logo({ size = 28, showWordmark = true, className = '' }) {
  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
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
          fill="#141417"
          stroke="#27272A"
          strokeWidth="1.5"
        />
        <path
          d="M6 17H10.5L13 11L17 22L19.75 15L21.75 17H26"
          stroke="#8B5CF6"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="24" cy="9" r="2" fill="#22D3EE" />
      </svg>
      {showWordmark && (
        <span className="text-[15px] font-semibold tracking-tight text-[#FAFAFA]">
          Trace<span className="text-[#8B5CF6]">Pilot</span>
        </span>
      )}
    </span>
  );
}
