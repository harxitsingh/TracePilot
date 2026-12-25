import React, { useState, useEffect, useCallback } from 'react';
import { Gauge, Clock, Zap, TrendingUp, Loader2 } from 'lucide-react';
import MetricCard from '../../components/dashboard/MetricCard';
import EmptyWorkspace from '../../components/common/EmptyWorkspace';
import RetentionBanner from '../../components/common/RetentionBanner';
import { ResponseTimeChart, RequestVolumeChart } from '../../components/charts/Charts';
import DataTable, { MethodBadge, StatusBadge } from '../../components/common/DataTable';
import { getMetricsByRange, initialEndpoints } from '../../data/mockData';
import { fetchProjectPerformance, getApiErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

export default function Performance() {
  const { isDemo, activeProject, timeRange } = useAuth();
  const demoMetrics = getMetricsByRange(timeRange, activeProject?.id);

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (isDemo || !activeProject?.id) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetchProjectPerformance(activeProject.id, timeRange);
      setData(res);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load performance metrics.'));
    } finally {
      setLoading(false);
    }
  }, [isDemo, activeProject?.id, timeRange]);

  useEffect(() => {
    load();
  }, [load]);

  if (!isDemo) {
    if (loading && !data) {
      return <div className="card-surface flex items-center justify-center gap-2 py-14 text-sm text-[#A1A1AA]"><Loader2 className="h-5 w-5 animate-spin text-[#8B5CF6]" /> Loading performance data...</div>;
    }
    if (error) {
      return <div className="rounded-lg border border-[#EF4444]/30 bg-[#EF4444]/10 p-4 text-xs text-[#FCA5A5]">{error}</div>;
    }
    if (!data?.hasData) {
      return <div className="py-6"><EmptyWorkspace hasProjects={true} projectName={activeProject?.name || ''} /></div>;
    }

    const slowCols = [
      { key: 'method', label: 'Method', render: (r) => <MethodBadge method={r.method} /> },
      { key: 'endpoint', label: 'Endpoint', render: (r) => <span className="mono-text text-[#FAFAFA]">{r.endpoint}</span> },
      { key: 'statusCode', label: 'Status', render: (r) => <StatusBadge code={r.statusCode} /> },
      { key: 'durationMs', label: 'Duration', align: 'right', render: (r) => <span className="mono-text font-medium text-[#EF4444]">{r.durationMs}ms</span> },
      { key: 'timestamp', label: 'Time', align: 'right', render: (r) => <span className="mono-text text-xs text-[#71717A]">{new Date(r.timestamp).toLocaleTimeString()}</span> },
    ];

    return (
      <div className="space-y-6 animate-fade-in">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#FAFAFA] sm:text-2xl">Performance</h1>
          <p className="mt-1 text-sm text-[#A1A1AA]">Nearest-rank P95 &amp; P99 latency percentiles from stored requests ({timeRange}).</p>
        </div>

        <RetentionBanner
          exceedsRetention={Boolean(data.exceedsRetention && timeRange === '30d')}
          range={timeRange}
          retentionDays={data.retentionDays || 7}
        />

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard title="Avg Response Time" value={`${data.summary.avgLatency}ms`} icon={Clock} accent="cyan" />
          <MetricCard title="P95 Latency" value={`${data.summary.p95Latency}ms`} subtitle="95th percentile" icon={Gauge} accent="violet" />
          <MetricCard title="P99 Latency" value={`${data.summary.p99Latency}ms`} subtitle="worst 1% of requests" icon={TrendingUp} accent="red" />
          <MetricCard title="Peak Bucket Throughput" value={`${data.summary.peakThroughput} req`} subtitle={`${data.summary.avgRpm} avg rpm`} icon={Zap} accent="green" />
        </div>

        <div className="card-surface p-5">
          <div className="mb-4"><h2 className="text-sm font-semibold text-[#FAFAFA]">Average, P95 &amp; P99 Latency Trends</h2></div>
          <ResponseTimeChart data={data.trends} height={290} showP99={true} />
        </div>

        <div className="card-surface p-5">
          <div className="mb-4"><h2 className="text-sm font-semibold text-[#FAFAFA]">Traffic Load Profile</h2></div>
          <RequestVolumeChart data={data.trends} height={230} />
        </div>

        <div className="card-surface overflow-hidden">
          <div className="border-b border-[#27272A] px-5 py-4"><h2 className="text-sm font-semibold text-[#FAFAFA]">Slow Requests (≥ 300ms)</h2></div>
          <DataTable columns={slowCols} rows={data.slowRequests} emptyMessage="No requests exceeded 300ms in this time range." />
        </div>
      </div>
    );
  }

  // --- DEMO MODE (ShopAPI) ---
  const slowApis = [...initialEndpoints].sort((a, b) => b.p95Latency - a.p95Latency);
  const avgP99 = Math.round(demoMetrics.responseTime.reduce((sum, item) => sum + item.p99, 0) / demoMetrics.responseTime.length);
  const columns = [
    { key: 'method', label: 'Method', render: (row) => <MethodBadge method={row.method} /> },
    { key: 'path', label: 'Endpoint', render: (row) => <span className="mono-text text-[#FAFAFA]">{row.path}</span> },
    { key: 'avgLatency', label: 'Avg', align: 'right', render: (row) => <span className="mono-text text-[#22D3EE]">{row.avgLatency}ms</span> },
    { key: 'p95Latency', label: 'P95', align: 'right', render: (row) => <span className="mono-text text-[#A78BFA]">{row.p95Latency}ms</span> },
    { key: 'p99Latency', label: 'P99', align: 'right', render: (row) => <span className={`mono-text font-medium ${row.p99Latency > 700 ? 'text-[#EF4444]' : 'text-[#FAFAFA]'}`}>{row.p99Latency}ms</span> },
    { key: 'throughput', label: 'Throughput', align: 'right', render: (row) => <span className="mono-text text-[#A1A1AA]">{row.throughput} rpm</span> },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div><h1 className="text-xl font-semibold tracking-tight text-[#FAFAFA] sm:text-2xl">Performance</h1><p className="mt-1 text-sm text-[#A1A1AA]">Track tail latency (P95 &amp; P99) and identify the slowest API routes.</p></div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard title="Avg Response Time" value={`${demoMetrics.kpis.avgLatency}ms`} delta={demoMetrics.kpis.avgLatencyDelta} trendGood={false} icon={Clock} accent="cyan" />
        <MetricCard title="P95 Latency" value={`${demoMetrics.kpis.p95Latency}ms`} delta={demoMetrics.kpis.p95LatencyDelta} trendGood={false} icon={Gauge} accent="violet" />
        <MetricCard title="P99 Latency" value={`${avgP99}ms`} subtitle="worst 1% of requests" icon={TrendingUp} accent="red" />
        <MetricCard title="Peak Throughput" value="1,279 rpm" subtitle="requests per minute" icon={Zap} accent="green" />
      </div>
      <div className="card-surface p-5"><div className="mb-4"><h2 className="text-sm font-semibold text-[#FAFAFA]">Average, P95 &amp; P99 Latency Trends</h2></div><ResponseTimeChart data={demoMetrics.responseTime} height={290} showP99={true} /></div>
      <div className="card-surface p-5"><div className="mb-4"><h2 className="text-sm font-semibold text-[#FAFAFA]">Traffic Load Profile</h2></div><RequestVolumeChart data={demoMetrics.requestVolume} height={230} /></div>
      <div className="card-surface overflow-hidden"><div className="border-b border-[#27272A] px-5 py-4"><h2 className="text-sm font-semibold text-[#FAFAFA]">Slow APIs Ranked by P95</h2></div><DataTable columns={columns} rows={slowApis} /></div>
    </div>
  );
}
