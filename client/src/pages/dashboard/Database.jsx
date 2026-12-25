import React, { useState, useEffect, useCallback } from 'react';
import { Database as DbIcon, Clock, AlertTriangle, Layers, Loader2 } from 'lucide-react';
import MetricCard from '../../components/dashboard/MetricCard';
import EmptyWorkspace from '../../components/common/EmptyWorkspace';
import RetentionBanner from '../../components/common/RetentionBanner';
import { CollectionBarChart } from '../../components/charts/Charts';
import DataTable from '../../components/common/DataTable';
import { mongoQueries, collectionsData } from '../../data/mockData';
import { fetchProjectDatabase, getApiErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

export default function Database() {
  const { isDemo, activeProject, timeRange } = useAuth();
  const [filterSlow, setFilterSlow] = useState(false);

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const loadDb = useCallback(async () => {
    if (isDemo || !activeProject?.id) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetchProjectDatabase(activeProject.id, timeRange);
      setData(res);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load database stats.'));
    } finally {
      setLoading(false);
    }
  }, [isDemo, activeProject?.id, timeRange]);

  useEffect(() => {
    loadDb();
  }, [loadDb]);

  if (!isDemo) {
    if (loading && !data) {
      return <div className="card-surface flex items-center justify-center gap-2 py-14 text-sm text-[#A1A1AA]"><Loader2 className="h-5 w-5 animate-spin text-[#8B5CF6]" /> Loading MongoDB/Mongoose metrics...</div>;
    }
    if (error) return <div className="rounded-lg border border-[#EF4444]/30 bg-[#EF4444]/10 p-4 text-xs text-[#FCA5A5]">{error}</div>;
    if (!data?.hasData) {
      return (
        <div className="py-6">
          <EmptyWorkspace
            hasProjects={true}
            projectName={activeProject?.name || ''}
            title="No database operation telemetry yet"
            description="Call monitor.monitorMongoose(mongoose) in your Express app to track MongoDB/Mongoose operation durations without capturing documents or query values."
          />
        </div>
      );
    }

    const opColumns = [
      { key: 'modelName', label: 'Model', render: (r) => <span className="mono-text font-medium text-[#22D3EE]">{r.modelName}</span> },
      { key: 'operation', label: 'Operation', render: (r) => <span className="mono-text rounded border border-[#27272A] bg-[#09090B] px-1.5 py-0.5 text-[11px] text-[#A78BFA]">{r.operation}</span> },
      { key: 'durationMs', label: 'Duration', align: 'right', render: (r) => <span className={`mono-text font-medium ${r.durationMs > 200 ? 'text-[#EF4444]' : r.durationMs > 100 ? 'text-[#F59E0B]' : 'text-[#22C55E]'}`}>{r.durationMs}ms</span> },
      { key: 'success', label: 'Result', align: 'right', render: (r) => <span className={r.success ? 'text-xs text-[#22C55E]' : 'text-xs text-[#EF4444]'}>{r.success ? 'success' : 'failed'}</span> },
      { key: 'timestamp', label: 'Time', align: 'right', render: (r) => <span className="mono-text text-xs text-[#71717A]">{new Date(r.timestamp).toLocaleTimeString()}</span> },
    ];

    return (
      <div className="space-y-6 animate-fade-in">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#FAFAFA] sm:text-2xl">Database</h1>
          <p className="mt-1 text-sm text-[#A1A1AA]">MongoDB / Mongoose operation metadata only — documents and query values are never captured.</p>
        </div>

        <RetentionBanner
          exceedsRetention={Boolean(data.exceedsRetention && timeRange === '30d')}
          range={timeRange}
          retentionDays={data.retentionDays || 7}
        />

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard title="Total Operations" value={data.summary.totalOps.toLocaleString()} subtitle={`last ${timeRange}`} icon={DbIcon} accent="violet" />
          <MetricCard title="Avg Duration" value={`${data.summary.avgDurationMs}ms`} icon={Clock} accent="cyan" />
          <MetricCard title="Failure Rate" value={`${data.summary.failureRate}%`} icon={AlertTriangle} accent="red" />
          <MetricCard title="Models Tracked" value={data.summary.modelsTracked} icon={Layers} accent="green" />
        </div>

        <div className="card-surface p-5">
          <div className="mb-4"><h2 className="text-sm font-semibold text-[#FAFAFA]">Model-wise Avg Duration (ms)</h2></div>
          <CollectionBarChart data={data.models} height={270} />
        </div>

        <div className="card-surface overflow-hidden">
          <div className="border-b border-[#27272A] px-5 py-4"><h2 className="text-sm font-semibold text-[#FAFAFA]">Slowest Mongoose Operations</h2></div>
          <DataTable columns={opColumns} rows={data.slowOperations} />
        </div>
      </div>
    );
  }

  // --- DEMO MODE (ShopAPI) ---
  const visibleQueries = filterSlow ? mongoQueries.filter((q) => q.status === 'slow' || q.status === 'warning') : mongoQueries;
  const avgQueryMs = Math.round(mongoQueries.reduce((acc, q) => acc + q.avgDuration, 0) / mongoQueries.length);
  const collScans = mongoQueries.filter((q) => q.indexUsed === 'COLLSCAN').length;

  const columns = [
    { key: 'collection', label: 'Collection', render: (row) => <span className="mono-text font-medium text-[#22D3EE]">{row.collection}</span> },
    { key: 'operation', label: 'Operation', render: (row) => <span className="mono-text rounded border border-[#27272A] bg-[#09090B] px-1.5 py-0.5 text-[11px] text-[#A78BFA]">{row.operation}</span> },
    { key: 'filter', label: 'Filter Preview', render: (row) => <span className="mono-text block max-w-[260px] truncate text-xs text-[#A1A1AA]">{row.filter}</span> },
    { key: 'indexUsed', label: 'Index', render: (row) => <span className={`mono-text rounded border px-1.5 py-0.5 text-[11px] ${row.indexUsed === 'COLLSCAN' ? 'border-[#EF4444]/30 bg-[#EF4444]/10 text-[#EF4444]' : 'border-[#22C55E]/25 bg-[#22C55E]/10 text-[#22C55E]'}`}>{row.indexUsed}</span> },
    { key: 'avgDuration', label: 'Avg Time', align: 'right', render: (row) => <span className={`mono-text font-medium ${row.avgDuration > 200 ? 'text-[#EF4444]' : row.avgDuration > 100 ? 'text-[#F59E0B]' : 'text-[#22C55E]'}`}>{row.avgDuration}ms</span> },
    { key: 'callsPerMin', label: 'Calls / min', align: 'right', render: (row) => <span className="mono-text text-[#A1A1AA]">{row.callsPerMin}</span> },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div><h1 className="text-xl font-semibold tracking-tight text-[#FAFAFA] sm:text-2xl">Database</h1><p className="mt-1 text-sm text-[#A1A1AA]">Simulated MongoDB query statistics, slow queries, and collection latency.</p></div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard title="Tracked Collections" value={collectionsData.length} subtitle="ShopAPI MongoDB cluster" icon={Layers} accent="violet" />
        <MetricCard title="Avg Query Time" value={`${avgQueryMs}ms`} delta="-6.1%" trendGood={false} subtitle="across sampled queries" icon={Clock} accent="cyan" />
        <MetricCard title="Unindexed Scans" value={collScans} subtitle="COLLSCAN detected" icon={AlertTriangle} accent="red" />
        <MetricCard title="Total Storage" value="1.1 GB" subtitle="documents + indexes" icon={DbIcon} accent="green" />
      </div>
      <div className="card-surface p-5"><div className="mb-4"><h2 className="text-sm font-semibold text-[#FAFAFA]">Collection-wise Avg Query Time</h2></div><CollectionBarChart data={collectionsData} height={270} /></div>
      <div className="card-surface overflow-hidden">
        <div className="flex flex-col justify-between gap-3 border-b border-[#27272A] px-5 py-4 sm:flex-row sm:items-center">
          <div><h2 className="text-sm font-semibold text-[#FAFAFA]">Query Performance Table</h2></div>
          <label className="flex cursor-pointer items-center gap-2 text-xs text-[#A1A1AA]">
            <input type="checkbox" checked={filterSlow} onChange={(e) => setFilterSlow(e.target.checked)} className="h-3.5 w-3.5 accent-[#8B5CF6]" />
            Show slow &amp; warning queries only
          </label>
        </div>
        <DataTable columns={columns} rows={visibleQueries} />
      </div>
    </div>
  );
}
