import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  Clock,
  AlertTriangle,
  Gauge,
  ArrowRight,
  Radio,
} from 'lucide-react';
import MetricCard from '../components/MetricCard';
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
import { useAuth } from '../context/AuthContext';

export default function Overview() {
  const { activeProject, timeRange } = useAuth();
  const metrics = getMetricsByRange(timeRange, activeProject?.id);

  // Small live request stream snippet inside the Overview page
  const [recentStream, setRecentStream] = useState(() => generateInitialLiveRequests(6));

  useEffect(() => {
    const timer = setInterval(() => {
      setRecentStream((prev) => [createSimulatedRequest(), ...prev.slice(0, 5)]);
    }, 2800);

    // Clean up interval when user leaves Overview
    return () => clearInterval(timer);
  }, []);

  const slowestEndpoints = [...initialEndpoints]
    .sort((a, b) => b.avgLatency - a.avgLatency)
    .slice(0, 5);

  const recentErrors = initialErrors.slice(0, 4);

  const endpointColumns = [
    {
      key: 'method',
      label: 'Method',
      render: (row) => <MethodBadge method={row.method} />,
    },
    {
      key: 'path',
      label: 'Endpoint',
      render: (row) => <span className="mono-text text-[#FAFAFA]">{row.path}</span>,
    },
    {
      key: 'requests',
      label: 'Requests',
      align: 'right',
      render: (row) => (
        <span className="mono-text text-[#A1A1AA]">{row.requests.toLocaleString()}</span>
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
              ? 'text-[#EF4444]'
              : row.avgLatency > 200
              ? 'text-[#F59E0B]'
              : 'text-[#22C55E]'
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
        <span
          className={`mono-text ${
            row.errorRate >= 3 ? 'text-[#EF4444]' : 'text-[#A1A1AA]'
          }`}
        >
          {row.errorRate}%
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#FAFAFA] sm:text-2xl">
            Overview
          </h1>
          <p className="mt-1 text-sm text-[#A1A1AA]">
            Real-time mock telemetry for{' '}
            <span className="font-medium text-[#FAFAFA]">{activeProject?.name}</span> ({timeRange} window).
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/dashboard/live-requests" className="btn-secondary">
            <Radio className="h-3.5 w-3.5 text-[#22C55E]" />
            Open Live Stream
          </Link>
          <Link to="/dashboard/deployments" className="btn-primary">
            Compare Releases
          </Link>
        </div>
      </div>

      {/* 4 Main KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          title="Total Requests"
          value={metrics.kpis.totalRequests.toLocaleString()}
          delta={metrics.kpis.totalRequestsDelta}
          trendGood={true}
          subtitle={`vs previous ${timeRange}`}
          icon={Activity}
          accent="violet"
        />
        <MetricCard
          title="Average Response Time"
          value={`${metrics.kpis.avgLatency}ms`}
          delta={metrics.kpis.avgLatencyDelta}
          trendGood={false}
          subtitle="lower is better"
          icon={Clock}
          accent="cyan"
        />
        <MetricCard
          title="Error Rate"
          value={`${metrics.kpis.errorRate}%`}
          delta={metrics.kpis.errorRateDelta}
          trendGood={false}
          subtitle="4xx & 5xx responses"
          icon={AlertTriangle}
          accent="red"
        />
        <MetricCard
          title="P95 Latency"
          value={`${metrics.kpis.p95Latency}ms`}
          delta={metrics.kpis.p95LatencyDelta}
          trendGood={false}
          subtitle="95th percentile"
          icon={Gauge}
          accent="amber"
        />
      </div>

      {/* Primary Charts Row */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card-surface p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-[#FAFAFA]">Request Volume</h2>
              <p className="text-xs text-[#71717A]">Incoming HTTP traffic over time</p>
            </div>
            <span className="mono-text rounded border border-[#27272A] bg-[#09090B] px-2 py-0.5 text-[11px] text-[#A1A1AA]">
              {timeRange}
            </span>
          </div>
          <RequestVolumeChart data={metrics.requestVolume} height={250} />
        </div>

        <div className="card-surface p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-[#FAFAFA]">Response Time</h2>
              <p className="text-xs text-[#71717A]">Average vs P95 endpoint latency</p>
            </div>
            <span className="mono-text rounded border border-[#27272A] bg-[#09090B] px-2 py-0.5 text-[11px] text-[#A1A1AA]">
              ms
            </span>
          </div>
          <ResponseTimeChart data={metrics.responseTime} height={250} />
        </div>
      </div>

      {/* Secondary Charts Row */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="card-surface p-5">
          <div className="mb-3">
            <h2 className="text-sm font-semibold text-[#FAFAFA]">HTTP Status Distribution</h2>
            <p className="text-xs text-[#71717A]">Response class breakdown</p>
          </div>
          <StatusPieChart data={metrics.statusDistribution} height={210} />
          <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
            {metrics.statusDistribution.map((entry) => (
              <div key={entry.name} className="flex items-center justify-between rounded-md bg-[#09090B] px-2.5 py-1.5">
                <span className="flex items-center gap-1.5 text-[#A1A1AA]">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: entry.color }}
                  />
                  {entry.name}
                </span>
                <span className="mono-text font-medium text-[#FAFAFA]">{entry.value}%</span>
              </div>
            ))}
          </div>
        </div>

        <div className="card-surface p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-[#FAFAFA]">Error Rate Trend</h2>
              <p className="text-xs text-[#71717A]">Percentage of failed API requests</p>
            </div>
            <Link
              to="/dashboard/errors"
              className="inline-flex items-center gap-1 text-xs text-[#8B5CF6] hover:text-[#A78BFA]"
            >
              Inspect errors <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          <ErrorRateChart data={metrics.errorRateSeries} height={250} />
        </div>
      </div>

      {/* Slowest Endpoints Table */}
      <div className="card-surface overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#27272A] px-5 py-4">
          <div>
            <h2 className="text-sm font-semibold text-[#FAFAFA]">Slowest Endpoints</h2>
            <p className="text-xs text-[#71717A]">Sorted by highest average latency</p>
          </div>
          <Link
            to="/dashboard/endpoints"
            className="inline-flex items-center gap-1 text-xs text-[#8B5CF6] hover:text-[#A78BFA]"
          >
            View all <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
        <DataTable columns={endpointColumns} rows={slowestEndpoints} />
      </div>

      {/* Recent Errors + Live Stream Snippet */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Recent Errors */}
        <div className="card-surface overflow-hidden">
          <div className="flex items-center justify-between border-b border-[#27272A] px-5 py-4">
            <h2 className="text-sm font-semibold text-[#FAFAFA]">Recent Errors</h2>
            <Link
              to="/dashboard/errors"
              className="inline-flex items-center gap-1 text-xs text-[#8B5CF6] hover:text-[#A78BFA]"
            >
              All errors <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          <div className="divide-y divide-[#27272A]">
            {recentErrors.map((err) => (
              <div key={err.id} className="px-5 py-3.5 transition-colors hover:bg-[#1B1B1F]/60">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="mono-text text-xs font-semibold text-[#EF4444]">
                        {err.type}
                      </span>
                      <StatusBadge code={err.statusCode} />
                    </div>
                    <p className="mt-1 truncate text-xs text-[#A1A1AA]">{err.message}</p>
                    <p className="mono-text mt-1 text-[11px] text-[#71717A]">
                      {err.endpoint} · {err.occurrences} occurrences
                    </p>
                  </div>
                  <span className="shrink-0 text-[11px] text-[#71717A]">{err.lastSeen}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Live Stream Preview */}
        <div className="card-surface overflow-hidden">
          <div className="flex items-center justify-between border-b border-[#27272A] px-5 py-4">
            <div className="flex items-center gap-2">
              <span className="animate-pulse-dot h-2 w-2 rounded-full bg-[#22C55E]" />
              <h2 className="text-sm font-semibold text-[#FAFAFA]">Live API Request Stream</h2>
            </div>
            <Link
              to="/dashboard/live-requests"
              className="inline-flex items-center gap-1 text-xs text-[#8B5CF6] hover:text-[#A78BFA]"
            >
              Full stream <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          <div className="divide-y divide-[#27272A]">
            {recentStream.map((req) => (
              <div
                key={req.id}
                className={`flex items-center justify-between gap-3 px-5 py-2.5 text-xs ${
                  req.isNew ? 'animate-row-flash' : ''
                }`}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="mono-text hidden text-[11px] text-[#71717A] sm:inline">
                    {req.timestamp}
                  </span>
                  <MethodBadge method={req.method} />
                  <span className="mono-text truncate text-[#FAFAFA]">{req.endpoint}</span>
                </div>
                <div className="flex shrink-0 items-center gap-2.5">
                  <span className="mono-text text-[#A1A1AA]">{req.responseTime}ms</span>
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
