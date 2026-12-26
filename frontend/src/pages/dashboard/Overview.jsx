import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  Clock,
  AlertTriangle,
  Gauge,
  ArrowRight,
  Radio,
  CheckCircle2,
  Zap,
} from 'lucide-react';
import MetricCard from '../../components/dashboard/MetricCard';
import EmptyWorkspace from '../../components/common/EmptyWorkspace';
import RetentionBanner from '../../components/common/RetentionBanner';
import ErrorState from '../../components/common/ErrorState';
import { DashboardSkeleton } from '../../components/common/Skeleton';
import DataTable from '../../components/common/DataTable';
import { MethodBadge, StatusBadge } from '../../components/common/StatusBadge';
import {
  RequestVolumeChart,
  ResponseTimeChart,
  StatusPieChart,
  ErrorRateChart,
} from '../../components/charts/Charts';
import {
  getMetricsByRange,
  initialEndpoints,
  initialErrors,
  createSimulatedRequest,
  generateInitialLiveRequests,
} from '../../data/mockData';
import { fetchOverview, getApiErrorMessage } from '../../services/api';
import { getSocket } from '../../services/socket';
import { useAuth } from '../../context/AuthContext';
import { formatShortTime } from '../../utils/formatters';

const RANGE_MINUTES = {
  '1h': 60,
  '24h': 1440,
  '7d': 10080,
  '30d': 43200,
};

export default function Overview() {
  const { isDemo, activeProject, timeRange } = useAuth();

  // Demo state (ShopAPI)
  const demoMetrics = getMetricsByRange(timeRange, activeProject?.id);
  const [demoStream, setDemoStream] = useState(() => generateInitialLiveRequests(6));

  useEffect(() => {
    if (!isDemo) return undefined;
    const timer = setInterval(() => {
      setDemoStream((prev) => [createSimulatedRequest(), ...prev.slice(0, 5)]);
    }, 2800);
    return () => clearInterval(timer);
  }, [isDemo]);

  // Real MongoDB state
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [liveRequests, setLiveRequests] = useState([]);

  const loadOverview = useCallback(async () => {
    if (isDemo || !activeProject?.id) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetchOverview(activeProject.id, timeRange);
      setData(res);
      setLiveRequests(res.recentRequests || []);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load overview metrics.'));
    } finally {
      setLoading(false);
    }
  }, [isDemo, activeProject?.id, timeRange]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  // Socket.IO live request updates for real project
  useEffect(() => {
    if (isDemo || !activeProject?.id) return undefined;
    const socket = getSocket();
    const join = () => socket.emit('project:join', activeProject.id);
    if (socket.connected) join();
    socket.on('connect', join);

    const onRequest = (reqEvt) => {
      setLiveRequests((prev) => [{ ...reqEvt, isNew: true }, ...prev.slice(0, 5)]);
    };
    socket.on('request:new', onRequest);

    return () => {
      socket.off('connect', join);
      socket.off('request:new', onRequest);
    };
  }, [isDemo, activeProject?.id]);

  const endpointColumns = [
    { key: 'method', label: 'Method', render: (row) => <MethodBadge method={row.method} /> },
    {
      key: 'path',
      label: 'Endpoint',
      render: (row) => <span className="mono-text font-medium text-text">{row.path}</span>,
    },
    {
      key: 'requests',
      label: 'Requests',
      align: 'right',
      render: (row) => (
        <span className="mono-text text-text-muted">{row.requests.toLocaleString()}</span>
      ),
    },
    {
      key: 'avgLatency',
      label: 'Avg Time',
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
      key: 'errorRate',
      label: 'Error %',
      align: 'right',
      render: (row) => (
        <span className={`mono-text ${row.errorRate >= 3 ? 'text-danger-text' : 'text-text-muted'}`}>
          {row.errorRate}%
        </span>
      ),
    },
  ];

  // --- REAL USER VIEW ---
  if (!isDemo) {
    if (loading && !data) return <DashboardSkeleton />;
    if (error) return <ErrorState message={error} onRetry={loadOverview} retrying={loading} />;
    if (!data?.hasData) {
      return (
        <div className="py-6">
          <EmptyWorkspace hasProjects={true} projectName={activeProject?.name || ''} />
        </div>
      );
    }

    return (
      <div className="space-y-6 animate-fade-in">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-text sm:text-2xl">Overview</h1>
            <p className="mt-1 text-sm text-text-muted">
              Live telemetry for <span className="font-medium text-text">{activeProject?.name}</span>{' '}
              ({timeRange} window).
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link to="/dashboard/live-requests" className="btn-secondary">
              <Radio className="h-3.5 w-3.5 text-success-text" />
              Open Live Stream
            </Link>
            <Link to="/dashboard/deployments" className="btn-primary">
              Deployments
            </Link>
          </div>
        </div>

        <RetentionBanner
          exceedsRetention={Boolean(data.exceedsRetention && timeRange === '30d')}
          range={data.range || timeRange}
          retentionDays={data.retentionDays || 7}
        />

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <MetricCard
            title="Total Requests"
            value={data.kpis.totalRequests.toLocaleString()}
            subtitle={`last ${timeRange}`}
            icon={Activity}
            accent="violet"
          />
          <MetricCard
            title="Average Response Time"
            value={`${data.kpis.avgLatency}ms`}
            subtitle="monotonic hrtime"
            icon={Clock}
            accent="cyan"
          />
          <MetricCard
            title="P95 Latency"
            value={`${data.kpis.p95Latency}ms`}
            subtitle="95th percentile"
            icon={Gauge}
            accent="amber"
          />
          <MetricCard
            title="Error Rate"
            value={`${data.kpis.errorRate}%`}
            subtitle="4xx & 5xx responses"
            icon={AlertTriangle}
            accent="red"
          />
          <MetricCard
            title="Success Rate"
            value={`${data.kpis.successRate}%`}
            subtitle="2xx & 3xx responses"
            icon={CheckCircle2}
            accent="green"
          />
          <MetricCard
            title="Requests / Min"
            value={data.kpis.rpm}
            subtitle="average throughput"
            icon={Zap}
            accent="violet"
          />
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <div className="card-surface p-5">
            <div className="mb-4">
              <h2 className="text-sm font-semibold text-text">Request Volume</h2>
              <p className="text-xs text-text-subtle">Actual ingested requests</p>
            </div>
            <RequestVolumeChart data={data.requestVolume} height={250} />
          </div>
          <div className="card-surface p-5">
            <div className="mb-4">
              <h2 className="text-sm font-semibold text-text">Response Latency</h2>
              <p className="text-xs text-text-subtle">Average, P95, and P99 latency (ms)</p>
            </div>
            <ResponseTimeChart data={data.responseTime} height={250} showP99={true} />
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          <div className="card-surface p-5">
            <div className="mb-3">
              <h2 className="text-sm font-semibold text-text">HTTP Status Distribution</h2>
            </div>
            <StatusPieChart data={data.statusDistribution} height={210} />
            <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
              {data.statusDistribution.map((entry) => (
                <div
                  key={entry.name}
                  className="flex items-center justify-between rounded-md border border-border bg-surface-inset px-2.5 py-1.5"
                >
                  <span className="flex items-center gap-1.5 text-text-muted">
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: entry.color }} />
                    {entry.name}
                  </span>
                  <span className="mono-text tabular-nums-metric font-medium text-text">
                    {entry.value}%
                  </span>
                </div>
              ))}
            </div>
          </div>
          <div className="card-surface p-5 lg:col-span-2">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-text">Error Rate Trend</h2>
                <p className="text-xs text-text-subtle">Failed HTTP requests (%)</p>
              </div>
              <Link
                to="/dashboard/errors"
                className="inline-flex items-center gap-1 text-xs font-medium text-primary-text hover:underline"
              >
                Inspect errors <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
            <ErrorRateChart data={data.errorRateSeries} height={250} />
          </div>
        </div>

        <div className="card-surface overflow-hidden">
          <div className="flex items-center justify-between border-b border-border px-5 py-4">
            <h2 className="text-sm font-semibold text-text">Slowest Endpoints</h2>
            <Link
              to="/dashboard/endpoints"
              className="inline-flex items-center gap-1 text-xs font-medium text-primary-text hover:underline"
            >
              View all <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          <DataTable columns={endpointColumns} rows={data.slowestEndpoints} />
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <div className="card-surface overflow-hidden">
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <h2 className="text-sm font-semibold text-text">Recent Errors</h2>
              <Link
                to="/dashboard/errors"
                className="inline-flex items-center gap-1 text-xs font-medium text-primary-text hover:underline"
              >
                All errors <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
            {data.recentErrors.length === 0 ? (
              <p className="px-5 py-8 text-center text-xs text-text-subtle">
                No errors recorded for this project.
              </p>
            ) : (
              <div className="divide-y divide-border">
                {data.recentErrors.map((err) => (
                  <div key={err.id} className="px-5 py-3.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="mono-text text-xs font-semibold text-danger-text">
                            {err.errorType}
                          </span>
                          <StatusBadge code={err.statusCode} />
                        </div>
                        <p className="mt-1 truncate text-xs text-text-muted">{err.message}</p>
                        <p className="mono-text mt-1 text-[11px] text-text-subtle">
                          {err.method} {err.endpoint} · {err.occurrences}x
                        </p>
                      </div>
                      <span className="mono-text shrink-0 text-[11px] text-text-subtle">
                        {formatShortTime(err.lastSeen)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="card-surface overflow-hidden">
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <div className="flex items-center gap-2">
                <span className="animate-pulse-dot h-2 w-2 rounded-full bg-success" />
                <h2 className="text-sm font-semibold text-text">Live API Request Stream</h2>
              </div>
              <Link
                to="/dashboard/live-requests"
                className="inline-flex items-center gap-1 text-xs font-medium text-primary-text hover:underline"
              >
                Full stream <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
            <div className="divide-y divide-border">
              {liveRequests.map((req) => (
                <div
                  key={req.id}
                  className={`flex items-center justify-between gap-3 px-5 py-2.5 text-xs ${
                    req.isNew ? 'animate-row-flash' : ''
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="mono-text hidden text-[11px] text-text-subtle sm:inline">
                      {formatShortTime(req.timestamp)}
                    </span>
                    <MethodBadge method={req.method} />
                    <span className="mono-text truncate text-text">{req.endpoint}</span>
                  </div>
                  <div className="flex shrink-0 items-center gap-2.5">
                    <span className="mono-text tabular-nums-metric text-text-muted">
                      {req.durationMs}ms
                    </span>
                    <StatusBadge code={req.statusCode} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // --- DEMO MODE VIEW (ShopAPI) — matches 6-KPI grid layout for consistent UX ---
  const slowestEndpoints = [...initialEndpoints]
    .sort((a, b) => b.avgLatency - a.avgLatency)
    .slice(0, 5);
  const recentErrors = initialErrors.slice(0, 4);
  const demoSuccessRate = Number((100 - demoMetrics.kpis.errorRate).toFixed(2));
  const demoRpm = Number(
    (demoMetrics.kpis.totalRequests / (RANGE_MINUTES[timeRange] || 1440)).toFixed(1)
  );

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-text sm:text-2xl">Overview</h1>
          <p className="mt-1 text-sm text-text-muted">
            Simulated demo telemetry for{' '}
            <span className="font-medium text-text">{activeProject?.name}</span> ({timeRange} window).
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/dashboard/live-requests" className="btn-secondary">
            <Radio className="h-3.5 w-3.5 text-success-text" />
            Open Live Stream
          </Link>
          <Link to="/dashboard/deployments" className="btn-primary">
            Compare Releases
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <MetricCard
          title="Total Requests"
          value={demoMetrics.kpis.totalRequests.toLocaleString()}
          delta={demoMetrics.kpis.totalRequestsDelta}
          trendGood={true}
          subtitle={`vs previous ${timeRange}`}
          icon={Activity}
          accent="violet"
        />
        <MetricCard
          title="Average Response Time"
          value={`${demoMetrics.kpis.avgLatency}ms`}
          delta={demoMetrics.kpis.avgLatencyDelta}
          trendGood={false}
          subtitle="lower is better"
          icon={Clock}
          accent="cyan"
        />
        <MetricCard
          title="P95 Latency"
          value={`${demoMetrics.kpis.p95Latency}ms`}
          delta={demoMetrics.kpis.p95LatencyDelta}
          trendGood={false}
          subtitle="95th percentile"
          icon={Gauge}
          accent="amber"
        />
        <MetricCard
          title="Error Rate"
          value={`${demoMetrics.kpis.errorRate}%`}
          delta={demoMetrics.kpis.errorRateDelta}
          trendGood={false}
          subtitle="4xx & 5xx responses"
          icon={AlertTriangle}
          accent="red"
        />
        <MetricCard
          title="Success Rate"
          value={`${demoSuccessRate}%`}
          subtitle="2xx & 3xx responses"
          icon={CheckCircle2}
          accent="green"
        />
        <MetricCard
          title="Requests / Min"
          value={demoRpm}
          subtitle="average throughput"
          icon={Zap}
          accent="violet"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card-surface p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-text">Request Volume</h2>
              <p className="text-xs text-text-subtle">Simulated HTTP traffic over time</p>
            </div>
            <span className="mono-text rounded border border-border bg-surface-inset px-2 py-0.5 text-[11px] text-text-muted">
              {timeRange}
            </span>
          </div>
          <RequestVolumeChart data={demoMetrics.requestVolume} height={250} />
        </div>
        <div className="card-surface p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-text">Response Latency</h2>
              <p className="text-xs text-text-subtle">Average, P95, and P99 latency (ms)</p>
            </div>
            <span className="mono-text rounded border border-border bg-surface-inset px-2 py-0.5 text-[11px] text-text-muted">
              ms
            </span>
          </div>
          <ResponseTimeChart data={demoMetrics.responseTime} height={250} showP99={true} />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="card-surface p-5">
          <div className="mb-3">
            <h2 className="text-sm font-semibold text-text">HTTP Status Distribution</h2>
            <p className="text-xs text-text-subtle">Response class breakdown</p>
          </div>
          <StatusPieChart data={demoMetrics.statusDistribution} height={210} />
          <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
            {demoMetrics.statusDistribution.map((entry) => (
              <div
                key={entry.name}
                className="flex items-center justify-between rounded-md border border-border bg-surface-inset px-2.5 py-1.5"
              >
                <span className="flex items-center gap-1.5 text-text-muted">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: entry.color }} />
                  {entry.name}
                </span>
                <span className="mono-text tabular-nums-metric font-medium text-text">
                  {entry.value}%
                </span>
              </div>
            ))}
          </div>
        </div>
        <div className="card-surface p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-text">Error Rate Trend</h2>
              <p className="text-xs text-text-subtle">Percentage of failed API requests</p>
            </div>
            <Link
              to="/dashboard/errors"
              className="inline-flex items-center gap-1 text-xs font-medium text-primary-text hover:underline"
            >
              Inspect errors <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          <ErrorRateChart data={demoMetrics.errorRateSeries} height={250} />
        </div>
      </div>

      <div className="card-surface overflow-hidden">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <div>
            <h2 className="text-sm font-semibold text-text">Slowest Endpoints</h2>
            <p className="text-xs text-text-subtle">Sorted by highest average latency</p>
          </div>
          <Link
            to="/dashboard/endpoints"
            className="inline-flex items-center gap-1 text-xs font-medium text-primary-text hover:underline"
          >
            View all <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
        <DataTable columns={endpointColumns} rows={slowestEndpoints} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card-surface overflow-hidden">
          <div className="flex items-center justify-between border-b border-border px-5 py-4">
            <h2 className="text-sm font-semibold text-text">Recent Errors</h2>
            <Link
              to="/dashboard/errors"
              className="inline-flex items-center gap-1 text-xs font-medium text-primary-text hover:underline"
            >
              All errors <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          <div className="divide-y divide-border">
            {recentErrors.map((err) => (
              <div key={err.id} className="px-5 py-3.5 transition-colors hover:bg-surface-hover/60">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="mono-text text-xs font-semibold text-danger-text">
                        {err.type}
                      </span>
                      <StatusBadge code={err.statusCode} />
                    </div>
                    <p className="mt-1 truncate text-xs text-text-muted">{err.message}</p>
                    <p className="mono-text mt-1 text-[11px] text-text-subtle">
                      {err.endpoint} · {err.occurrences} occurrences
                    </p>
                  </div>
                  <span className="shrink-0 text-[11px] text-text-subtle">{err.lastSeen}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card-surface overflow-hidden">
          <div className="flex items-center justify-between border-b border-border px-5 py-4">
            <div className="flex items-center gap-2">
              <span className="animate-pulse-dot h-2 w-2 rounded-full bg-success" />
              <h2 className="text-sm font-semibold text-text">Live API Request Stream</h2>
            </div>
            <Link
              to="/dashboard/live-requests"
              className="inline-flex items-center gap-1 text-xs font-medium text-primary-text hover:underline"
            >
              Full stream <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          <div className="divide-y divide-border">
            {demoStream.map((req) => (
              <div
                key={req.id}
                className={`flex items-center justify-between gap-3 px-5 py-2.5 text-xs ${
                  req.isNew ? 'animate-row-flash' : ''
                }`}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="mono-text hidden text-[11px] text-text-subtle sm:inline">
                    {req.timestamp}
                  </span>
                  <MethodBadge method={req.method} />
                  <span className="mono-text truncate text-text">{req.endpoint}</span>
                </div>
                <div className="flex shrink-0 items-center gap-2.5">
                  <span className="mono-text tabular-nums-metric text-text-muted">
                    {req.responseTime}ms
                  </span>
                  <StatusBadge code={req.statusCode} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
