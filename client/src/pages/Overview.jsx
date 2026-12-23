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
  Loader2,
  Info,
} from 'lucide-react';
import MetricCard from '../components/MetricCard';
import EmptyWorkspace from '../components/EmptyWorkspace';
import DataTable, { MethodBadge, StatusBadge } from '../components/DataTable';
import {
  RequestVolumeChart,
  ResponseTimeChart,
  StatusPieChart,
  ErrorRateChart,
} from '../components/Charts';
import {
  getMetricsByRange,
  initialEndpoints,
  initialErrors,
  createSimulatedRequest,
  generateInitialLiveRequests,
} from '../data/mockData';
import { fetchOverview, getApiErrorMessage } from '../services/api';
import { getSocket } from '../services/socket';
import { useAuth } from '../context/AuthContext';

function formatShortTime(ts) {
  if (!ts) return '';
  const d = new Date(ts);
  return Number.isNaN(d.getTime()) ? String(ts) : d.toTimeString().slice(0, 8);
}

export default function Overview() {
  const { isDemo, activeProject, timeRange } = useAuth();

  // Demo state (ShopAPI)
  const demoMetrics = getMetricsByRange(timeRange, activeProject?.id);
  const [demoStream, setDemoStream] = useState(() => generateInitialLiveRequests(6));

  useEffect(() => {
    if (!isDemo) return;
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
    if (isDemo || !activeProject?.id) return;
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
    { key: 'path', label: 'Endpoint', render: (row) => <span className="mono-text text-[#FAFAFA]">{row.path}</span> },
    { key: 'requests', label: 'Requests', align: 'right', render: (row) => <span className="mono-text text-[#A1A1AA]">{row.requests.toLocaleString()}</span> },
    {
      key: 'avgLatency',
      label: 'Avg Time',
      align: 'right',
      render: (row) => (
        <span className={`mono-text font-medium ${row.avgLatency > 300 ? 'text-[#EF4444]' : row.avgLatency > 200 ? 'text-[#F59E0B]' : 'text-[#22C55E]'}`}>
          {row.avgLatency}ms
        </span>
      ),
    },
    {
      key: 'errorRate',
      label: 'Error %',
      align: 'right',
      render: (row) => <span className={`mono-text ${row.errorRate >= 3 ? 'text-[#EF4444]' : 'text-[#A1A1AA]'}`}>{row.errorRate}%</span>,
    },
  ];

  // --- REAL USER VIEW ---
  if (!isDemo) {
    if (loading && !data) {
      return (
        <div className="card-surface flex flex-col items-center justify-center gap-3 py-16 text-[#A1A1AA]">
          <Loader2 className="h-6 w-6 animate-spin text-[#8B5CF6]" />
          <p className="text-sm">Loading project analytics...</p>
        </div>
      );
    }

    if (error) {
      return (
        <div className="rounded-lg border border-[#EF4444]/30 bg-[#EF4444]/10 p-4 text-sm text-[#FCA5A5]">
          {error}
        </div>
      );
    }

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
            <h1 className="text-xl font-semibold tracking-tight text-[#FAFAFA] sm:text-2xl">Overview</h1>
            <p className="mt-1 text-sm text-[#A1A1AA]">
              Live telemetry for <span className="font-medium text-[#FAFAFA]">{activeProject?.name}</span> ({timeRange} window).
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link to="/dashboard/live-requests" className="btn-secondary">
              <Radio className="h-3.5 w-3.5 text-[#22C55E]" />
              Open Live Stream
            </Link>
            <Link to="/dashboard/deployments" className="btn-primary">
              Deployments
            </Link>
          </div>
        </div>

        {data.exceedsRetention && timeRange === '30d' && (
          <div className="flex items-center gap-2 rounded-lg border border-[#F59E0B]/30 bg-[#F59E0B]/10 px-4 py-2.5 text-xs text-[#FCD34D]">
            <Info className="h-4 w-4 shrink-0" />
            <span>
              Selected range ({data.range}) exceeds the default {data.retentionDays}-day data retention window. Showing all available records.
            </span>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <MetricCard title="Total Requests" value={data.kpis.totalRequests.toLocaleString()} subtitle={`last ${timeRange}`} icon={Activity} accent="violet" />
          <MetricCard title="Average Response Time" value={`${data.kpis.avgLatency}ms`} subtitle="monotonic hrtime" icon={Clock} accent="cyan" />
          <MetricCard title="P95 Latency" value={`${data.kpis.p95Latency}ms`} subtitle="95th percentile" icon={Gauge} accent="amber" />
          <MetricCard title="Error Rate" value={`${data.kpis.errorRate}%`} subtitle="4xx & 5xx responses" icon={AlertTriangle} accent="red" />
          <MetricCard title="Success Rate" value={`${data.kpis.successRate}%`} subtitle="2xx & 3xx responses" icon={CheckCircle2} accent="green" />
          <MetricCard title="Requests / Min" value={data.kpis.rpm} subtitle="average throughput" icon={Zap} accent="violet" />
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <div className="card-surface p-5">
            <div className="mb-4"><h2 className="text-sm font-semibold text-[#FAFAFA]">Request Volume</h2><p className="text-xs text-[#71717A]">Actual ingested requests</p></div>
            <RequestVolumeChart data={data.requestVolume} height={250} />
          </div>
          <div className="card-surface p-5">
            <div className="mb-4"><h2 className="text-sm font-semibold text-[#FAFAFA]">Response Time</h2><p className="text-xs text-[#71717A]">Average vs P95 latency (ms)</p></div>
            <ResponseTimeChart data={data.responseTime} height={250} />
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          <div className="card-surface p-5">
            <div className="mb-3"><h2 className="text-sm font-semibold text-[#FAFAFA]">HTTP Status Distribution</h2></div>
            <StatusPieChart data={data.statusDistribution} height={210} />
            <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
              {data.statusDistribution.map((entry) => (
                <div key={entry.name} className="flex items-center justify-between rounded-md bg-[#09090B] px-2.5 py-1.5">
                  <span className="flex items-center gap-1.5 text-[#A1A1AA]">
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: entry.color }} />
                    {entry.name}
                  </span>
                  <span className="mono-text font-medium text-[#FAFAFA]">{entry.value}%</span>
                </div>
              ))}
            </div>
          </div>
          <div className="card-surface p-5 lg:col-span-2">
            <div className="mb-4 flex items-center justify-between">
              <div><h2 className="text-sm font-semibold text-[#FAFAFA]">Error Rate Trend</h2><p className="text-xs text-[#71717A]">Failed HTTP requests (%)</p></div>
              <Link to="/dashboard/errors" className="inline-flex items-center gap-1 text-xs text-[#8B5CF6] hover:text-[#A78BFA]">Inspect errors <ArrowRight className="h-3 w-3" /></Link>
            </div>
            <ErrorRateChart data={data.errorRateSeries} height={250} />
          </div>
        </div>

        <div className="card-surface overflow-hidden">
          <div className="flex items-center justify-between border-b border-[#27272A] px-5 py-4">
            <h2 className="text-sm font-semibold text-[#FAFAFA]">Slowest Endpoints</h2>
            <Link to="/dashboard/endpoints" className="inline-flex items-center gap-1 text-xs text-[#8B5CF6] hover:text-[#A78BFA]">View all <ArrowRight className="h-3 w-3" /></Link>
          </div>
          <DataTable columns={endpointColumns} rows={data.slowestEndpoints} />
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <div className="card-surface overflow-hidden">
            <div className="flex items-center justify-between border-b border-[#27272A] px-5 py-4">
              <h2 className="text-sm font-semibold text-[#FAFAFA]">Recent Errors</h2>
              <Link to="/dashboard/errors" className="inline-flex items-center gap-1 text-xs text-[#8B5CF6] hover:text-[#A78BFA]">All errors <ArrowRight className="h-3 w-3" /></Link>
            </div>
            {data.recentErrors.length === 0 ? (
              <p className="px-5 py-8 text-center text-xs text-[#71717A]">No errors recorded for this project.</p>
            ) : (
              <div className="divide-y divide-[#27272A]">
                {data.recentErrors.map((err) => (
                  <div key={err.id} className="px-5 py-3.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="mono-text text-xs font-semibold text-[#EF4444]">{err.errorType}</span>
                          <StatusBadge code={err.statusCode} />
                        </div>
                        <p className="mt-1 truncate text-xs text-[#A1A1AA]">{err.message}</p>
                        <p className="mono-text mt-1 text-[11px] text-[#71717A]">{err.method} {err.endpoint} · {err.occurrences}x</p>
                      </div>
                      <span className="mono-text shrink-0 text-[11px] text-[#71717A]">{formatShortTime(err.lastSeen)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="card-surface overflow-hidden">
            <div className="flex items-center justify-between border-b border-[#27272A] px-5 py-4">
              <div className="flex items-center gap-2">
                <span className="animate-pulse-dot h-2 w-2 rounded-full bg-[#22C55E]" />
                <h2 className="text-sm font-semibold text-[#FAFAFA]">Live API Request Stream</h2>
              </div>
              <Link to="/dashboard/live-requests" className="inline-flex items-center gap-1 text-xs text-[#8B5CF6] hover:text-[#A78BFA]">Full stream <ArrowRight className="h-3 w-3" /></Link>
            </div>
            <div className="divide-y divide-[#27272A]">
              {liveRequests.map((req) => (
                <div key={req.id} className={`flex items-center justify-between gap-3 px-5 py-2.5 text-xs ${req.isNew ? 'animate-row-flash' : ''}`}>
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="mono-text hidden text-[11px] text-[#71717A] sm:inline">{formatShortTime(req.timestamp)}</span>
                    <MethodBadge method={req.method} />
                    <span className="mono-text truncate text-[#FAFAFA]">{req.endpoint}</span>
                  </div>
                  <div className="flex shrink-0 items-center gap-2.5">
                    <span className="mono-text text-[#A1A1AA]">{req.durationMs}ms</span>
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

  // --- DEMO MODE VIEW (ShopAPI) ---
  const slowestEndpoints = [...initialEndpoints].sort((a, b) => b.avgLatency - a.avgLatency).slice(0, 5);
  const recentErrors = initialErrors.slice(0, 4);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#FAFAFA] sm:text-2xl">Overview</h1>
          <p className="mt-1 text-sm text-[#A1A1AA]">
            Simulated demo telemetry for <span className="font-medium text-[#FAFAFA]">{activeProject?.name}</span> ({timeRange} window).
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/dashboard/live-requests" className="btn-secondary">
            <Radio className="h-3.5 w-3.5 text-[#22C55E]" />
            Open Live Stream
          </Link>
          <Link to="/dashboard/deployments" className="btn-primary">Compare Releases</Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard title="Total Requests" value={demoMetrics.kpis.totalRequests.toLocaleString()} delta={demoMetrics.kpis.totalRequestsDelta} trendGood={true} subtitle={`vs previous ${timeRange}`} icon={Activity} accent="violet" />
        <MetricCard title="Average Response Time" value={`${demoMetrics.kpis.avgLatency}ms`} delta={demoMetrics.kpis.avgLatencyDelta} trendGood={false} subtitle="lower is better" icon={Clock} accent="cyan" />
        <MetricCard title="Error Rate" value={`${demoMetrics.kpis.errorRate}%`} delta={demoMetrics.kpis.errorRateDelta} trendGood={false} subtitle="4xx & 5xx responses" icon={AlertTriangle} accent="red" />
        <MetricCard title="P95 Latency" value={`${demoMetrics.kpis.p95Latency}ms`} delta={demoMetrics.kpis.p95LatencyDelta} trendGood={false} subtitle="95th percentile" icon={Gauge} accent="amber" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card-surface p-5"><div className="mb-4 flex items-center justify-between"><div><h2 className="text-sm font-semibold text-[#FAFAFA]">Request Volume</h2><p className="text-xs text-[#71717A]">Incoming HTTP traffic over time</p></div><span className="mono-text rounded border border-[#27272A] bg-[#09090B] px-2 py-0.5 text-[11px] text-[#A1A1AA]">{timeRange}</span></div><RequestVolumeChart data={demoMetrics.requestVolume} height={250} /></div>
        <div className="card-surface p-5"><div className="mb-4 flex items-center justify-between"><div><h2 className="text-sm font-semibold text-[#FAFAFA]">Response Time</h2><p className="text-xs text-[#71717A]">Average vs P95 endpoint latency</p></div><span className="mono-text rounded border border-[#27272A] bg-[#09090B] px-2 py-0.5 text-[11px] text-[#A1A1AA]">ms</span></div><ResponseTimeChart data={demoMetrics.responseTime} height={250} /></div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="card-surface p-5">
          <div className="mb-3"><h2 className="text-sm font-semibold text-[#FAFAFA]">HTTP Status Distribution</h2><p className="text-xs text-[#71717A]">Response class breakdown</p></div>
          <StatusPieChart data={demoMetrics.statusDistribution} height={210} />
          <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
            {demoMetrics.statusDistribution.map((entry) => (
              <div key={entry.name} className="flex items-center justify-between rounded-md bg-[#09090B] px-2.5 py-1.5">
                <span className="flex items-center gap-1.5 text-[#A1A1AA]"><span className="h-2 w-2 rounded-full" style={{ backgroundColor: entry.color }} />{entry.name}</span>
                <span className="mono-text font-medium text-[#FAFAFA]">{entry.value}%</span>
              </div>
            ))}
          </div>
        </div>
        <div className="card-surface p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div><h2 className="text-sm font-semibold text-[#FAFAFA]">Error Rate Trend</h2><p className="text-xs text-[#71717A]">Percentage of failed API requests</p></div>
            <Link to="/dashboard/errors" className="inline-flex items-center gap-1 text-xs text-[#8B5CF6] hover:text-[#A78BFA]">Inspect errors <ArrowRight className="h-3 w-3" /></Link>
          </div>
          <ErrorRateChart data={demoMetrics.errorRateSeries} height={250} />
        </div>
      </div>

      <div className="card-surface overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#27272A] px-5 py-4">
          <div><h2 className="text-sm font-semibold text-[#FAFAFA]">Slowest Endpoints</h2><p className="text-xs text-[#71717A]">Sorted by highest average latency</p></div>
          <Link to="/dashboard/endpoints" className="inline-flex items-center gap-1 text-xs text-[#8B5CF6] hover:text-[#A78BFA]">View all <ArrowRight className="h-3 w-3" /></Link>
        </div>
        <DataTable columns={endpointColumns} rows={slowestEndpoints} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card-surface overflow-hidden">
          <div className="flex items-center justify-between border-b border-[#27272A] px-5 py-4">
            <h2 className="text-sm font-semibold text-[#FAFAFA]">Recent Errors</h2>
            <Link to="/dashboard/errors" className="inline-flex items-center gap-1 text-xs text-[#8B5CF6] hover:text-[#A78BFA]">All errors <ArrowRight className="h-3 w-3" /></Link>
          </div>
          <div className="divide-y divide-[#27272A]">
            {recentErrors.map((err) => (
              <div key={err.id} className="px-5 py-3.5 hover:bg-[#1B1B1F]/60">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2"><span className="mono-text text-xs font-semibold text-[#EF4444]">{err.type}</span><StatusBadge code={err.statusCode} /></div>
                    <p className="mt-1 truncate text-xs text-[#A1A1AA]">{err.message}</p>
                    <p className="mono-text mt-1 text-[11px] text-[#71717A]">{err.endpoint} · {err.occurrences} occurrences</p>
                  </div>
                  <span className="shrink-0 text-[11px] text-[#71717A]">{err.lastSeen}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card-surface overflow-hidden">
          <div className="flex items-center justify-between border-b border-[#27272A] px-5 py-4">
            <div className="flex items-center gap-2"><span className="animate-pulse-dot h-2 w-2 rounded-full bg-[#22C55E]" /><h2 className="text-sm font-semibold text-[#FAFAFA]">Live API Request Stream</h2></div>
            <Link to="/dashboard/live-requests" className="inline-flex items-center gap-1 text-xs text-[#8B5CF6] hover:text-[#A78BFA]">Full stream <ArrowRight className="h-3 w-3" /></Link>
          </div>
          <div className="divide-y divide-[#27272A]">
            {demoStream.map((req) => (
              <div key={req.id} className={`flex items-center justify-between gap-3 px-5 py-2.5 text-xs ${req.isNew ? 'animate-row-flash' : ''}`}>
                <div className="flex min-w-0 items-center gap-2.5"><span className="mono-text hidden text-[11px] text-[#71717A] sm:inline">{req.timestamp}</span><MethodBadge method={req.method} /><span className="mono-text truncate text-[#FAFAFA]">{req.endpoint}</span></div>
                <div className="flex shrink-0 items-center gap-2.5"><span className="mono-text text-[#A1A1AA]">{req.responseTime}ms</span><StatusBadge code={req.statusCode} /></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
