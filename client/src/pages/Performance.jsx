import React from 'react';
import { Gauge, Clock, Zap, TrendingUp } from 'lucide-react';
import MetricCard from '../components/MetricCard';
import { ResponseTimeChart, RequestVolumeChart } from '../components/Charts';
import DataTable, { MethodBadge } from '../components/DataTable';
import { getMetricsByRange, initialEndpoints } from '../data/mockData';
import { useAuth } from '../context/AuthContext';

export default function Performance() {
  const { activeProject, timeRange } = useAuth();
  const metrics = getMetricsByRange(timeRange, activeProject?.id);

  const slowApis = [...initialEndpoints].sort((a, b) => b.p95Latency - a.p95Latency);

  const avgP99 = Math.round(
    metrics.responseTime.reduce((sum, item) => sum + item.p99, 0) /
      metrics.responseTime.length
  );

  const columns = [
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
      key: 'avgLatency',
      label: 'Avg',
      align: 'right',
      render: (row) => <span className="mono-text text-[#22D3EE]">{row.avgLatency}ms</span>,
    },
    {
      key: 'p95Latency',
      label: 'P95',
      align: 'right',
      render: (row) => <span className="mono-text text-[#A78BFA]">{row.p95Latency}ms</span>,
    },
    {
      key: 'p99Latency',
      label: 'P99',
      align: 'right',
      render: (row) => (
        <span
          className={`mono-text font-medium ${
            row.p99Latency > 700 ? 'text-[#EF4444]' : 'text-[#FAFAFA]'
          }`}
        >
          {row.p99Latency}ms
        </span>
      ),
    },
    {
      key: 'throughput',
      label: 'Throughput',
      align: 'right',
      render: (row) => <span className="mono-text text-[#A1A1AA]">{row.throughput} rpm</span>,
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-[#FAFAFA] sm:text-2xl">
          Performance
        </h1>
        <p className="mt-1 text-sm text-[#A1A1AA]">
          Track tail latency (P95 &amp; P99) and identify the slowest API routes.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          title="Avg Response Time"
          value={`${metrics.kpis.avgLatency}ms`}
          delta={metrics.kpis.avgLatencyDelta}
          trendGood={false}
          icon={Clock}
          accent="cyan"
        />
        <MetricCard
          title="P95 Latency"
          value={`${metrics.kpis.p95Latency}ms`}
          delta={metrics.kpis.p95LatencyDelta}
          trendGood={false}
          icon={Gauge}
          accent="violet"
        />
        <MetricCard
          title="P99 Latency"
          value={`${avgP99}ms`}
          subtitle="worst 1% of requests"
          icon={TrendingUp}
          accent="red"
        />
        <MetricCard
          title="Peak Throughput"
          value="1,279 rpm"
          subtitle="requests per minute"
          icon={Zap}
          accent="green"
        />
      </div>

      <div className="card-surface p-5">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-[#FAFAFA]">
              Average, P95 &amp; P99 Latency Trends
            </h2>
            <p className="text-xs text-[#71717A]">
              Comparing typical latency with tail-end slow requests ({timeRange})
            </p>
          </div>
        </div>
        <ResponseTimeChart data={metrics.responseTime} height={290} showP99={true} />
      </div>

      <div className="card-surface p-5">
        <div className="mb-4">
          <h2 className="text-sm font-semibold text-[#FAFAFA]">Traffic Load Profile</h2>
          <p className="text-xs text-[#71717A]">Correlate spikes in traffic with latency increases</p>
        </div>
        <RequestVolumeChart data={metrics.requestVolume} height={230} />
      </div>

      <div className="card-surface overflow-hidden">
        <div className="border-b border-[#27272A] px-5 py-4">
          <h2 className="text-sm font-semibold text-[#FAFAFA]">Slow APIs Ranked by P95</h2>
          <p className="text-xs text-[#71717A]">Endpoints exceeding 500ms P95 should be indexed or cached</p>
        </div>
        <DataTable columns={columns} rows={slowApis} />
      </div>
    </div>
  );
}
