import React, { useState, useEffect, useCallback } from 'react';
import { Cpu, HardDrive, Activity, Clock, RefreshCw } from 'lucide-react';
import MetricCard from '../../components/dashboard/MetricCard';
import EmptyWorkspace from '../../components/common/EmptyWorkspace';
import RetentionBanner from '../../components/common/RetentionBanner';
import ErrorState from '../../components/common/ErrorState';
import { DashboardSkeleton } from '../../components/common/Skeleton';
import { ServerMetricsChart, EventLoopChart } from '../../components/charts/Charts';
import { serverHealthData } from '../../data/mockData';
import { fetchProjectHealth, getApiErrorMessage } from '../../services/api';
import { getSocket } from '../../services/socket';
import { useAuth } from '../../context/AuthContext';
import { formatShortTime, formatUptime } from '../../utils/formatters';

export default function ServerHealth() {
  const { isDemo, activeProject, timeRange } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const loadHealth = useCallback(async () => {
    if (isDemo || !activeProject?.id) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetchProjectHealth(activeProject.id, timeRange);
      setData(res);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load server health.'));
    } finally {
      setLoading(false);
    }
  }, [isDemo, activeProject?.id, timeRange]);

  useEffect(() => {
    loadHealth();
  }, [loadHealth]);

  useEffect(() => {
    if (isDemo || !activeProject?.id) return undefined;
    const socket = getSocket();
    const join = () => socket.emit('project:join', activeProject.id);
    if (socket.connected) join();
    socket.on('connect', join);
    const onHealth = (sample) => {
      setData((prev) => {
        const point = {
          time: formatShortTime(sample.timestamp).slice(0, 5),
          cpu: sample.cpuPercent,
          memoryRssMb: sample.memoryRssMb,
          heapUsedMb: sample.heapUsedMb,
          eventLoop: sample.eventLoopDelayMs ?? 0,
        };
        return {
          ...(prev || {}),
          hasData: true,
          status: 'online',
          latest: { ...sample, lastHeartbeat: sample.timestamp },
          timeline: [...(prev?.timeline || []).slice(-59), point],
        };
      });
    };
    socket.on('health:update', onHealth);
    return () => {
      socket.off('connect', join);
      socket.off('health:update', onHealth);
    };
  }, [isDemo, activeProject?.id]);

  if (!isDemo) {
    if (loading && !data) return <DashboardSkeleton />;
    if (error) return <ErrorState message={error} onRetry={loadHealth} retrying={loading} />;
    if (!data?.hasData) {
      return (
        <div className="py-6">
          <EmptyWorkspace
            hasProjects={true}
            projectName={activeProject?.name || ''}
            title="No process health heartbeats yet"
            description="Attach @tracepilot/express to start sending Node.js process CPU, RSS memory, heap, uptime, and event loop delay metrics."
          />
        </div>
      );
    }

    const latest = data.latest;
    const isOnline = data.status === 'online';
    const heapTotal = Math.max(1, latest.heapTotalMb || 1);
    const heapPct = Math.min(100, Math.round(((latest.heapUsedMb || 0) / heapTotal) * 100));
    const chartData = (data.timeline || []).map((t) => ({
      time: t.time,
      cpu: t.cpu,
      memory: t.memoryRssMb,
      eventLoop: t.eventLoop,
    }));

    return (
      <div className="space-y-6 animate-fade-in">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-text sm:text-2xl">
              Server Health
            </h1>
            <p className="mt-1 text-sm text-text-muted">
              Node.js <strong className="text-text">process-level</strong> metrics (not
              whole-machine OS stats).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`mono-text inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium ${
                isOnline
                  ? 'border-success/30 bg-success/10 text-success-text'
                  : 'border-danger/30 bg-danger/10 text-danger-text'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  isOnline ? 'animate-pulse-dot bg-success' : 'bg-danger'
                }`}
              />
              {isOnline ? 'Online' : 'Offline'} · Last heartbeat{' '}
              {formatShortTime(latest.lastHeartbeat)}
            </span>
            <button type="button" onClick={loadHealth} disabled={loading} className="btn-secondary">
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
            title="Process CPU Usage"
            value={`${latest.cpuPercent}%`}
            subtitle="Node.js process only"
            icon={Cpu}
            accent="violet"
          />
          <MetricCard
            title="Process Memory (RSS)"
            value={`${latest.memoryRssMb} MB`}
            subtitle={`Heap: ${latest.heapUsedMb} / ${latest.heapTotalMb} MB`}
            icon={HardDrive}
            accent="cyan"
          />
          <MetricCard
            title="Event Loop Delay"
            value={latest.eventLoopDelayMs !== null ? `${latest.eventLoopDelayMs}ms` : 'N/A'}
            subtitle="mean histogram lag"
            icon={Activity}
            accent="amber"
          />
          <MetricCard
            title="Process Uptime"
            value={formatUptime(latest.uptimeSec)}
            subtitle="since process start"
            icon={Clock}
            accent="green"
          />
        </div>

        {/* Heap Utilization Strip */}
        <div className="card-surface p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-text">V8 Heap Utilization</span>
            <span className="mono-text tabular-nums-metric text-text-muted">
              {latest.heapUsedMb} MB used of {latest.heapTotalMb} MB allocated ({heapPct}%)
            </span>
          </div>
          <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-surface-inset">
            <div
              className={`h-full rounded-full transition-all ${
                heapPct > 85 ? 'bg-danger' : heapPct > 70 ? 'bg-warning' : 'bg-secondary'
              }`}
              style={{ width: `${heapPct}%` }}
            />
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <div className="card-surface p-5">
            <div className="mb-4">
              <h2 className="text-sm font-semibold text-text">Process CPU (%) &amp; RSS Memory (MB)</h2>
            </div>
            <ServerMetricsChart data={chartData} height={270} isProcessMetrics={true} />
          </div>
          <div className="card-surface p-5">
            <div className="mb-4">
              <h2 className="text-sm font-semibold text-text">Event Loop Delay (ms)</h2>
            </div>
            <EventLoopChart data={chartData} height={270} />
          </div>
        </div>
      </div>
    );
  }

  // --- DEMO MODE (ShopAPI) ---
  const memPct = Math.round(
    (serverHealthData.memoryUsedGb / serverHealthData.memoryTotalGb) * 100
  );
  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-text sm:text-2xl">
            Server Health
          </h1>
          <p className="mt-1 text-sm text-text-muted">
            Node.js process-level vitals (simulated demo data).
          </p>
        </div>
        <span className="mono-text inline-flex items-center gap-2 rounded-lg border border-success/30 bg-success/10 px-3 py-1.5 text-xs font-medium text-success-text">
          <span className="animate-pulse-dot h-2 w-2 rounded-full bg-success" />
          Node {serverHealthData.nodeVersion} · Online
        </span>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          title="CPU Usage"
          value={`${serverHealthData.cpuCurrent}%`}
          subtitle="2 vCPU container"
          icon={Cpu}
          accent="violet"
        />
        <MetricCard
          title="Memory Usage"
          value={`${serverHealthData.memoryUsedGb} / ${serverHealthData.memoryTotalGb} GB`}
          subtitle={`${memPct}% allocated`}
          icon={HardDrive}
          accent="cyan"
        />
        <MetricCard
          title="Event Loop Delay"
          value={`${serverHealthData.eventLoopDelayMs}ms`}
          subtitle="healthy < 20ms"
          icon={Activity}
          accent="amber"
        />
        <MetricCard
          title="Server Uptime"
          value={serverHealthData.uptime}
          subtitle="since last restart"
          icon={Clock}
          accent="green"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card-surface p-5">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-text">CPU &amp; Memory Utilization</h2>
          </div>
          <ServerMetricsChart data={serverHealthData.timeline} height={270} />
        </div>
        <div className="card-surface p-5">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-text">Event Loop Delay</h2>
          </div>
          <EventLoopChart data={serverHealthData.timeline} height={270} />
        </div>
      </div>
    </div>
  );
}
