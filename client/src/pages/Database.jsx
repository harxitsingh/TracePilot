import React, { useState } from 'react';
import { Database as DbIcon, Clock, AlertTriangle, Layers } from 'lucide-react';
import MetricCard from '../components/MetricCard';
import { CollectionBarChart } from '../components/Charts';
import DataTable from '../components/DataTable';
import { mongoQueries, collectionsData } from '../data/mockData';

export default function Database() {
  const [filterSlow, setFilterSlow] = useState(false);

  const visibleQueries = filterSlow
    ? mongoQueries.filter((q) => q.status === 'slow' || q.status === 'warning')
    : mongoQueries;

  const avgQueryMs = Math.round(
    mongoQueries.reduce((acc, q) => acc + q.avgDuration, 0) / mongoQueries.length
  );
  const collScans = mongoQueries.filter((q) => q.indexUsed === 'COLLSCAN').length;

  const columns = [
    {
      key: 'collection',
      label: 'Collection',
      render: (row) => <span className="mono-text font-medium text-[#22D3EE]">{row.collection}</span>,
    },
    {
      key: 'operation',
      label: 'Operation',
      render: (row) => (
        <span className="mono-text rounded border border-[#27272A] bg-[#09090B] px-1.5 py-0.5 text-[11px] text-[#A78BFA]">
          {row.operation}
        </span>
      ),
    },
    {
      key: 'filter',
      label: 'Filter Preview',
      render: (row) => (
        <span className="mono-text block max-w-[260px] truncate text-xs text-[#A1A1AA]">
          {row.filter}
        </span>
      ),
    },
    {
      key: 'indexUsed',
      label: 'Index',
      render: (row) => (
        <span
          className={`mono-text rounded border px-1.5 py-0.5 text-[11px] ${
            row.indexUsed === 'COLLSCAN'
              ? 'border-[#EF4444]/30 bg-[#EF4444]/10 text-[#EF4444]'
              : 'border-[#22C55E]/25 bg-[#22C55E]/10 text-[#22C55E]'
          }`}
        >
          {row.indexUsed}
        </span>
      ),
    },
    {
      key: 'avgDuration',
      label: 'Avg Time',
      align: 'right',
      render: (row) => (
        <span
          className={`mono-text font-medium ${
            row.avgDuration > 200
              ? 'text-[#EF4444]'
              : row.avgDuration > 100
              ? 'text-[#F59E0B]'
              : 'text-[#22C55E]'
          }`}
        >
          {row.avgDuration}ms
        </span>
      ),
    },
    {
      key: 'callsPerMin',
      label: 'Calls / min',
      align: 'right',
      render: (row) => <span className="mono-text text-[#A1A1AA]">{row.callsPerMin}</span>,
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-[#FAFAFA] sm:text-2xl">
          Database
        </h1>
        <p className="mt-1 text-sm text-[#A1A1AA]">
          Simulated MongoDB query statistics, slow queries, and collection latency.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          title="Tracked Collections"
          value={collectionsData.length}
          subtitle="ShopAPI MongoDB cluster"
          icon={Layers}
          accent="violet"
        />
        <MetricCard
          title="Avg Query Time"
          value={`${avgQueryMs}ms`}
          delta="-6.1%"
          trendGood={false}
          subtitle="across sampled queries"
          icon={Clock}
          accent="cyan"
        />
        <MetricCard
          title="Unindexed Scans"
          value={collScans}
          subtitle="COLLSCAN detected"
          icon={AlertTriangle}
          accent="red"
        />
        <MetricCard
          title="Total Storage"
          value="1.1 GB"
          subtitle="documents + indexes"
          icon={DbIcon}
          accent="green"
        />
      </div>

      <div className="card-surface p-5">
        <div className="mb-4">
          <h2 className="text-sm font-semibold text-[#FAFAFA]">
            Collection-wise Avg Query Time
          </h2>
          <p className="text-xs text-[#71717A]">
            Spot collections causing database bottlenecks
          </p>
        </div>
        <CollectionBarChart data={collectionsData} height={270} />
      </div>

      <div className="card-surface overflow-hidden">
        <div className="flex flex-col justify-between gap-3 border-b border-[#27272A] px-5 py-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-sm font-semibold text-[#FAFAFA]">Query Performance Table</h2>
            <p className="text-xs text-[#71717A]">
              COLLSCAN queries should be optimized with compound indexes
            </p>
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-xs text-[#A1A1AA]">
            <input
              type="checkbox"
              checked={filterSlow}
              onChange={(e) => setFilterSlow(e.target.checked)}
              className="h-3.5 w-3.5 accent-[#8B5CF6]"
            />
            Show slow &amp; warning queries only
          </label>
        </div>
        <DataTable columns={columns} rows={visibleQueries} />
      </div>
    </div>
  );
}
