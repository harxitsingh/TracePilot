import React, { useState, useEffect, useCallback } from 'react';
import {
  Database as DbIcon,
  Clock,
  AlertTriangle,
  Layers,
  RefreshCw,
  Download,
} from 'lucide-react';
import MetricCard from '../../components/dashboard/MetricCard';
import EmptyWorkspace from '../../components/common/EmptyWorkspace';
import RetentionBanner from '../../components/common/RetentionBanner';
import ErrorState from '../../components/common/ErrorState';
import { DashboardSkeleton } from '../../components/common/Skeleton';
import { CollectionBarChart } from '../../components/charts/Charts';
import DataTable from '../../components/common/DataTable';
import { mongoQueries, collectionsData } from '../../data/mockData';
import { fetchProjectDatabase, getApiErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatShortTime } from '../../utils/formatters';
import { downloadCsv } from '../../utils/exportCsv';

export default function Database() {
  const { isDemo, activeProject, timeRange } = useAuth();
  const { showToast } = useToast();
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
    if (loading && !data) return <DashboardSkeleton />;
    if (error) return <ErrorState message={error} onRetry={loadDb} retrying={loading} />;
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
      {
        key: 'modelName',
        label: 'Model',
        render: (r) => <span className="mono-text font-medium text-secondary-text">{r.modelName}</span>,
      },
      {
        key: 'operation',
        label: 'Operation',
        render: (r) => (
          <span className="mono-text rounded border border-border bg-surface-inset px-1.5 py-0.5 text-[11px] text-primary-text">
            {r.operation}
          </span>
        ),
      },
      {
        key: 'durationMs',
        label: 'Duration',
        align: 'right',
        render: (r) => (
          <span
            className={`mono-text font-medium ${
              r.durationMs > 200
                ? 'text-danger-text'
                : r.durationMs > 100
                ? 'text-warning-text'
                : 'text-success-text'
            }`}
          >
            {r.durationMs}ms
          </span>
        ),
      },
      {
        key: 'success',
        label: 'Result',
        align: 'right',
        render: (r) => (
          <span className={`text-xs font-medium ${r.success ? 'text-success-text' : 'text-danger-text'}`}>
            {r.success ? 'success' : 'failed'}
          </span>
        ),
      },
      {
        key: 'timestamp',
        label: 'Time',
        align: 'right',
        render: (r) => <span className="mono-text text-xs text-text-subtle">{formatShortTime(r.timestamp)}</span>,
      },
    ];

    function handleExportRealCsv() {
      const ok = downloadCsv(
        `tracepilot-database-${activeProject?.name || 'workspace'}-${timeRange}.csv`,
        [
          { header: 'Model', key: 'modelName' },
          { header: 'Operation', key: 'operation' },
          { header: 'Duration (ms)', key: 'durationMs' },
          { header: 'Result', value: (r) => (r.success ? 'success' : 'failed') },
          { header: 'Timestamp', value: (r) => formatShortTime(r.timestamp) },
        ],
        data.slowOperations || []
      );
      if (ok) {
        showToast({ type: 'success', message: 'Exported Mongoose operations to CSV.' });
      }
    }

    return (
      <div className="space-y-6 animate-fade-in">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-text sm:text-2xl">Database</h1>
            <p className="mt-1 text-sm text-text-muted">
              MongoDB / Mongoose operation metadata only — documents and query values are never
              captured.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportRealCsv}
              disabled={(data.slowOperations || []).length === 0}
              className="btn-secondary"
            >
              <Download className="h-3.5 w-3.5" /> Export CSV
            </button>
            <button type="button" onClick={loadDb} disabled={loading} className="btn-secondary">
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
            </button>
          </div>
        </div>

        <RetentionBanner
          exceedsRetention={Boolean(data.exceedsRetention && timeRange === '30d')}
          range={timeRange}
          retentionDays={data.retentionDays || 7}
        />

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard
            title="Total Operations"
            value={data.summary.totalOps.toLocaleString()}
            subtitle={`last ${timeRange}`}
            icon={DbIcon}
            accent="violet"
          />
          <MetricCard
            title="Avg Duration"
            value={`${data.summary.avgDurationMs}ms`}
            icon={Clock}
            accent="cyan"
          />
          <MetricCard
            title="Failure Rate"
            value={`${data.summary.failureRate}%`}
            icon={AlertTriangle}
            accent="red"
          />
          <MetricCard
            title="Models Tracked"
            value={data.summary.modelsTracked}
            icon={Layers}
            accent="green"
          />
        </div>

        <div className="card-surface p-5">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-text">Model-wise Avg Duration (ms)</h2>
          </div>
          <CollectionBarChart data={data.models} height={270} />
        </div>

        <div className="card-surface overflow-hidden">
          <div className="border-b border-border px-5 py-4">
            <h2 className="text-sm font-semibold text-text">Slowest Mongoose Operations</h2>
          </div>
          <DataTable columns={opColumns} rows={data.slowOperations} />
        </div>
      </div>
    );
  }

  // --- DEMO MODE (ShopAPI) ---
  const visibleQueries = filterSlow
    ? mongoQueries.filter((q) => q.status === 'slow' || q.status === 'warning')
    : mongoQueries;
  const avgQueryMs = Math.round(
    mongoQueries.reduce((acc, q) => acc + q.avgDuration, 0) / mongoQueries.length
  );
  const collScans = mongoQueries.filter((q) => q.indexUsed === 'COLLSCAN').length;

  function handleExportDemoCsv() {
    const ok = downloadCsv(
      'tracepilot-database-demo.csv',
      [
        { header: 'Collection', key: 'collection' },
        { header: 'Operation', key: 'operation' },
        { header: 'Filter Preview', key: 'filter' },
        { header: 'Index', key: 'indexUsed' },
        { header: 'Avg Time (ms)', key: 'avgDuration' },
        { header: 'Calls per Min', key: 'callsPerMin' },
      ],
      visibleQueries
    );
    if (ok) {
      showToast({ type: 'success', message: 'Exported demo query metrics to CSV.' });
    }
  }

  const columns = [
    {
      key: 'collection',
      label: 'Collection',
      render: (row) => <span className="mono-text font-medium text-secondary-text">{row.collection}</span>,
    },
    {
      key: 'operation',
      label: 'Operation',
      render: (row) => (
        <span className="mono-text rounded border border-border bg-surface-inset px-1.5 py-0.5 text-[11px] text-primary-text">
          {row.operation}
        </span>
      ),
    },
    {
      key: 'filter',
      label: 'Filter Preview',
      render: (row) => (
        <span className="mono-text block max-w-[260px] truncate text-xs text-text-muted">
          {row.filter}
        </span>
      ),
    },
    {
      key: 'indexUsed',
      label: 'Index',
      render: (row) => (
        <span
          className={`mono-text rounded border px-1.5 py-0.5 text-[11px] font-medium ${
            row.indexUsed === 'COLLSCAN'
              ? 'border-danger/30 bg-danger/10 text-danger-text'
              : 'border-success/30 bg-success/10 text-success-text'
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
              ? 'text-danger-text'
              : row.avgDuration > 100
              ? 'text-warning-text'
              : 'text-success-text'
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
      render: (row) => <span className="mono-text text-text-muted">{row.callsPerMin}</span>,
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-text sm:text-2xl">Database</h1>
          <p className="mt-1 text-sm text-text-muted">
            Simulated MongoDB query statistics, slow queries, and collection latency.
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportDemoCsv}
          disabled={visibleQueries.length === 0}
          className="btn-secondary"
        >
          <Download className="h-3.5 w-3.5" /> Export CSV
        </button>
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
          <h2 className="text-sm font-semibold text-text">Collection-wise Avg Query Time</h2>
        </div>
        <CollectionBarChart data={collectionsData} height={270} />
      </div>

      <div className="card-surface overflow-hidden">
        <div className="flex flex-col justify-between gap-3 border-b border-border px-5 py-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-sm font-semibold text-text">Query Performance Table</h2>
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-xs text-text-muted">
            <input
              type="checkbox"
              checked={filterSlow}
              onChange={(e) => setFilterSlow(e.target.checked)}
              className="h-3.5 w-3.5 accent-primary"
            />
            Show slow &amp; warning queries only
          </label>
        </div>
        <DataTable columns={columns} rows={visibleQueries} />
      </div>
    </div>
  );
}
