import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  Search,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  X,
  Download,
  RefreshCw,
} from 'lucide-react';
import DataTable from '../../components/common/DataTable';
import SemanticBadge, { MethodBadge } from '../../components/common/StatusBadge';
import EmptyWorkspace from '../../components/common/EmptyWorkspace';
import RetentionBanner from '../../components/common/RetentionBanner';
import ErrorState from '../../components/common/ErrorState';
import Tooltip from '../../components/common/Tooltip';
import { TableSkeleton } from '../../components/common/Skeleton';
import { initialEndpoints } from '../../data/mockData';
import { fetchProjectEndpoints, getApiErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { downloadCsv } from '../../utils/exportCsv';

const METHODS = ['ALL', 'GET', 'POST', 'PUT', 'PATCH', 'DELETE'];

export default function Endpoints() {
  const { isDemo, activeProject, timeRange } = useAuth();
  const { showToast } = useToast();
  const [realEndpoints, setRealEndpoints] = useState([]);
  const [retentionMeta, setRetentionMeta] = useState({ exceeds: false, days: 7 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [methodFilter, setMethodFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('requests');
  const [sortDir, setSortDir] = useState('desc');

  const load = useCallback(async () => {
    if (isDemo || !activeProject?.id) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetchProjectEndpoints(activeProject.id, timeRange);
      setRealEndpoints(res.endpoints || []);
      setRetentionMeta({
        exceeds: Boolean(res.exceedsRetention && timeRange === '30d'),
        days: res.retentionDays || 7,
      });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load endpoints.'));
    } finally {
      setLoading(false);
    }
  }, [isDemo, activeProject?.id, timeRange]);

  useEffect(() => {
    load();
  }, [load]);

  function toggleSort(field) {
    if (sortBy === field) setSortDir((prev) => (prev === 'desc' ? 'asc' : 'desc'));
    else {
      setSortBy(field);
      setSortDir('desc');
    }
  }

  const source = isDemo ? initialEndpoints : realEndpoints;
  const rows = useMemo(() => {
    const filtered = source.filter((ep) => {
      const matchSearch = !search.trim() || ep.path.toLowerCase().includes(search.toLowerCase());
      const matchMethod = methodFilter === 'ALL' || ep.method === methodFilter;
      return matchSearch && matchMethod;
    });
    return [...filtered].sort((a, b) => (a[sortBy] - b[sortBy]) * (sortDir === 'desc' ? -1 : 1));
  }, [source, search, methodFilter, sortBy, sortDir]);

  function handleExportCsv() {
    const ok = downloadCsv(
      `tracepilot-endpoints-${activeProject?.name || 'workspace'}-${timeRange}.csv`,
      [
        { header: 'Method', key: 'method' },
        { header: 'Endpoint', key: 'path' },
        { header: 'Requests', key: 'requests' },
        { header: 'Avg Latency (ms)', key: 'avgLatency' },
        { header: 'P95 Latency (ms)', key: 'p95Latency' },
        { header: 'Error Rate (%)', key: 'errorRate' },
        { header: 'Health', key: 'status' },
      ],
      rows
    );
    if (ok) {
      showToast({ type: 'success', message: `Exported ${rows.length} endpoint(s) to CSV.` });
    }
  }

  const columns = [
    { key: 'method', label: 'Method', render: (row) => <MethodBadge method={row.method} /> },
    {
      key: 'path',
      label: 'Endpoint Path',
      render: (row) => (
        <Tooltip content={row.path}>
          <span className="mono-text block max-w-[260px] truncate font-medium text-text">
            {row.path}
          </span>
        </Tooltip>
      ),
    },
    {
      key: 'requests',
      label: `Requests (${timeRange})`,
      align: 'right',
      render: (row) => (
        <span className="mono-text text-text-muted">{row.requests.toLocaleString()}</span>
      ),
    },
    {
      key: 'avgLatency',
      label: 'Avg Response',
      align: 'right',
      render: (row) => (
        <span
          className={`mono-text font-medium ${
            row.avgLatency > 300
              ? 'text-danger-text'
              : row.avgLatency > 200
              ? 'text-warning-text'
              : 'text-success-text'
          }`}
        >
          {row.avgLatency}ms
        </span>
      ),
    },
    {
      key: 'p95Latency',
      label: 'P95',
      align: 'right',
      render: (row) => <span className="mono-text text-text-muted">{row.p95Latency}ms</span>,
    },
    {
      key: 'errorRate',
      label: 'Error %',
      align: 'right',
      render: (row) => (
        <span
          className={`mono-text ${
            row.errorRate >= 3
              ? 'text-danger-text'
              : row.errorRate >= 2
              ? 'text-warning-text'
              : 'text-text-muted'
          }`}
        >
          {row.errorRate}%
        </span>
      ),
    },
    {
      key: 'status',
      label: 'Health',
      align: 'right',
      render: (row) => <SemanticBadge status={row.status} />,
    },
  ];

  // Show retention banner even if 30d window yields 0 rows so users know why older data isn't shown
  if (!isDemo && !loading && !error && realEndpoints.length === 0) {
    return (
      <div className="space-y-4 py-4">
        <RetentionBanner
          exceedsRetention={retentionMeta.exceeds && timeRange === '30d'}
          range={timeRange}
          retentionDays={retentionMeta.days}
        />
        <EmptyWorkspace hasProjects={true} projectName={activeProject?.name || ''} />
      </div>
    );
  }

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-text sm:text-2xl">Endpoints</h1>
          <p className="mt-1 text-sm text-text-muted">
            Grouped by HTTP method and normalized route pattern ({timeRange}).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={rows.length === 0}
            className="btn-secondary"
          >
            <Download className="h-3.5 w-3.5" /> Export CSV
          </button>
          {!isDemo && (
            <button type="button" onClick={load} disabled={loading} className="btn-secondary">
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
            </button>
          )}
        </div>
      </div>

      {error && <ErrorState message={error} onRetry={load} retrying={loading} />}
      {!isDemo && (
        <RetentionBanner
          exceedsRetention={retentionMeta.exceeds && timeRange === '30d'}
          range={timeRange}
          retentionDays={retentionMeta.days}
        />
      )}

      <div className="card-surface flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1 sm:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-subtle" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search endpoint path..."
              aria-label="Search endpoint path"
              className="input-field pl-9 pr-8"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Clear endpoint search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-text-subtle hover:text-text"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div
            role="group"
            aria-label="Filter by HTTP method"
            className="flex flex-wrap items-center gap-1 rounded-lg border border-border bg-surface-inset p-1"
          >
            {METHODS.map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={methodFilter === m}
                onClick={() => setMethodFilter(m)}
                className={`mono-text rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                  methodFilter === m
                    ? 'bg-primary text-white'
                    : 'text-text-muted hover:text-text'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs" role="group" aria-label="Sort endpoints">
          <span className="text-text-subtle">Sort:</span>
          {[
            ['requests', 'Requests'],
            ['avgLatency', 'Avg Time'],
            ['errorRate', 'Error %'],
            ['p95Latency', 'P95'],
          ].map(([key, label]) => {
            const active = sortBy === key;
            return (
              <button
                key={key}
                type="button"
                aria-pressed={active}
                onClick={() => toggleSort(key)}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 font-medium transition-colors ${
                  active
                    ? 'border-primary/50 bg-primary/15 text-text'
                    : 'border-border bg-surface-inset text-text-muted hover:text-text'
                }`}
              >
                {label}
                {active ? (
                  sortDir === 'asc' ? (
                    <ArrowUp className="h-3 w-3 text-primary-text" />
                  ) : (
                    <ArrowDown className="h-3 w-3 text-primary-text" />
                  )
                ) : (
                  <ArrowUpDown className="h-3 w-3" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {loading && realEndpoints.length === 0 ? (
        <TableSkeleton rows={6} cols={7} />
      ) : (
        <div className="card-surface overflow-hidden">
          <DataTable columns={columns} rows={rows} />
        </div>
      )}
    </div>
  );
}
