import React from 'react';
import { TrendingUp, TrendingDown } from 'lucide-react';

/**
 * Reusable KPI metric card for Overview, Performance, Database, and Server Health pages.
 * `trendGood` tells the card whether an upward or downward change should appear green.
 */
export default function MetricCard({
  title,
  value,
  subtitle,
  delta,
  trendGood = true,
  icon: Icon,
  accent = 'violet',
}) {
  const isNegative = typeof delta === 'string' && delta.trim().startsWith('-');
  const isPositiveChange = isNegative ? !trendGood : trendGood;

  const accentStyles = {
    violet: 'bg-[#8B5CF6]/12 text-[#8B5CF6]',
    cyan: 'bg-[#22D3EE]/12 text-[#22D3EE]',
    green: 'bg-[#22C55E]/12 text-[#22C55E]',
    red: 'bg-[#EF4444]/12 text-[#EF4444]',
    amber: 'bg-[#F59E0B]/12 text-[#F59E0B]',
  };

  return (
    <div className="card-interactive p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-[#A1A1AA]">{title}</p>
          <p className="mono-text mt-2 text-2xl font-semibold tracking-tight text-[#FAFAFA]">
            {value}
          </p>
        </div>
        {Icon && (
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#27272A] ${
              accentStyles[accent] || accentStyles.violet
            }`}
          >
            <Icon className="h-4 w-4" />
          </div>
        )}
      </div>

      <div className="mt-3 flex items-center gap-2">
        {delta && (
          <span
            className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium ${
              isPositiveChange
                ? 'bg-[#22C55E]/10 text-[#22C55E]'
                : 'bg-[#EF4444]/10 text-[#EF4444]'
            }`}
          >
            {isNegative ? (
              <TrendingDown className="h-3 w-3" />
            ) : (
              <TrendingUp className="h-3 w-3" />
            )}
            <span className="mono-text">{delta}</span>
          </span>
        )}
        {subtitle && <span className="text-xs text-[#71717A]">{subtitle}</span>}
      </div>
    </div>
  );
}
