import React from 'react';
import { RequestVolumeChart, ResponseTimeChart } from './Charts';

/**
 * Isolated lazy chunk for the Landing Page interactive preview charts so
 * Recharts (~446 kB) is split away from the initial `/` critical render bundle.
 */
export default function LandingPreviewCharts({ previewData, previewRange }) {
  return (
    <div className="mt-4 grid gap-4 lg:grid-cols-2">
      <div className="rounded-xl border border-border bg-surface p-4">
        <div className="mb-3 flex items-center justify-between">
          <p className="text-xs font-medium text-text">Request Volume</p>
          <span className="mono-text text-[11px] text-text-subtle">ShopAPI · {previewRange}</span>
        </div>
        <RequestVolumeChart data={previewData.requestVolume} height={210} />
      </div>
      <div className="rounded-xl border border-border bg-surface p-4">
        <div className="mb-3 flex items-center justify-between">
          <p className="text-xs font-medium text-text">Response Latency (Avg vs P95)</p>
          <span className="mono-text text-[11px] text-text-subtle">milliseconds</span>
        </div>
        <ResponseTimeChart data={previewData.responseTime} height={210} />
      </div>
    </div>
  );
}
