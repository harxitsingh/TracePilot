import React from 'react';

export function SkeletonBox({ className = '' }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-lg bg-surface-hover ${className}`}
    />
  );
}

export function KpiGridSkeleton({ count = 4, colsClass = 'sm:grid-cols-2 xl:grid-cols-4' }) {
  return (
    <div
      role="status"
      aria-label="Loading metrics"
      className={`grid gap-4 ${colsClass}`}
    >
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="card-surface p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-2.5">
              <SkeletonBox className="h-3.5 w-24" />
              <SkeletonBox className="h-7 w-20" />
            </div>
            <SkeletonBox className="h-9 w-9" />
          </div>
          <SkeletonBox className="mt-3.5 h-3 w-28" />
        </div>
      ))}
    </div>
  );
}

export function ChartCardSkeleton({ heightClass = 'h-60' }) {
  return (
    <div role="status" aria-label="Loading chart" className="card-surface p-5">
      <div className="mb-4 space-y-1.5">
        <SkeletonBox className="h-4 w-36" />
        <SkeletonBox className="h-3 w-48" />
      </div>
      <SkeletonBox className={`w-full ${heightClass}`} />
    </div>
  );
}

export function TableSkeleton({ rows = 6, cols = 5 }) {
  return (
    <div role="status" aria-label="Loading table rows" className="card-surface overflow-hidden">
      <div className="border-b border-border bg-surface-inset px-4 py-3">
        <div className="grid gap-4" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
          {Array.from({ length: cols }).map((_, idx) => (
            <SkeletonBox key={idx} className="h-3 w-20" />
          ))}
        </div>
      </div>
      <div className="divide-y divide-border">
        {Array.from({ length: rows }).map((_, rIdx) => (
          <div
            key={rIdx}
            className="grid gap-4 px-4 py-3.5"
            style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
          >
            {Array.from({ length: cols }).map((__, cIdx) => (
              <SkeletonBox key={cIdx} className="h-4 w-full max-w-[140px]" />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div className="space-y-2">
          <SkeletonBox className="h-7 w-40" />
          <SkeletonBox className="h-4 w-64" />
        </div>
        <div className="flex gap-2">
          <SkeletonBox className="h-9 w-28" />
          <SkeletonBox className="h-9 w-28" />
        </div>
      </div>
      <KpiGridSkeleton count={4} />
      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCardSkeleton />
        <ChartCardSkeleton />
      </div>
      <TableSkeleton rows={5} cols={5} />
    </div>
  );
}
