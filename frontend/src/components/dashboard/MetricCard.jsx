import React from 'react';
import { TrendingUp, TrendingDown } from 'lucide-react';

/**
 * Reusable KPI metric card supporting both Light and Dark themes.
 * Uses tabular numbers and whitespace-nowrap values to keep grids crisp.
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
    violet: 'bg-primary/10 text-primary-text border-primary/20',
    cyan: 'bg-secondary/10 text-secondary-text border-secondary/20',
    green: 'bg-success/10 text-success-text border-success/20',
    red: 'bg-danger/10 text-danger-text border-danger/20',
    amber: 'bg-warning/10 text-warning-text border-warning/20',
  };

  return (
    <div className="card-interactive flex flex-col justify-between p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-xs font-medium text-text-muted">{title}</p>
          <p className="mono-text tabular-nums-metric mt-2 whitespace-nowrap text-xl font-semibold tracking-tight text-text sm:text-2xl">
            {value}
          </p>
        </div>
        {Icon && (
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${
              accentStyles[accent] || accentStyles.violet
            }`}
          >
            <Icon className="h-4 w-4" />
          </div>
        )}
      </div>

      {(delta || subtitle) && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {delta && (
            <span
              className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium ${
                isPositiveChange
                  ? 'bg-success/10 text-success-text'
                  : 'bg-danger/10 text-danger-text'
              }`}
            >
              {isNegative ? (
                <TrendingDown className="h-3 w-3" />
              ) : (
                <TrendingUp className="h-3 w-3" />
              )}
              <span className="mono-text tabular-nums-metric">{delta}</span>
            </span>
          )}
          {subtitle && <span className="text-xs text-text-subtle">{subtitle}</span>}
        </div>
      )}
    </div>
  );
}
