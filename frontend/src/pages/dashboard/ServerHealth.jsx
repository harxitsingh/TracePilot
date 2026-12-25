import React, { useState, useEffect, useCallback } from 'react';
import { Cpu, HardDrive, Activity, Clock, Loader2 } from 'lucide-react';
import MetricCard from '../../components/dashboard/MetricCard';
import EmptyWorkspace from '../../components/common/EmptyWorkspace';
import RetentionBanner from '../../components/common/RetentionBanner';
import { ServerMetricsChart, EventLoopChart } from '../../components/charts/Charts';
import { serverHealthData } from '../../data/mockData';
import { fetchProjectHealth, getApiErrorMessage } from '../../services/api';
import { getSocket } from '../../services/socket';
import { useAuth } from '../../context/AuthContext';
import { formatUptime } from '../../utils/formatters';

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
    if (isDemo || !activeProject?.id) return;
    const socket = getSocket();
    const join = () => socket.emit('project:join', activeProject.id);
    if (socket.connected) join();
    socket.on('connect', join);
    const onHealth = (sample) => {
      setData((prev) => {
        const point = {
          time: new Date(sample.timestamp).toTimeString().slice(0, 5),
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
    if (loading && !data) {
      return <div className="card-surface flex items-center justify-center gap-2 py-14 text-sm text-[#A1A1AA]"><Loader2 className="h-5 w-5 animate-spin text-[#8B5CF6]" /> Loading process health...</div>;
    }
    if (error) return <div className="rounded-lg border border-[#EF4444]/30 bg-[#EF4444]/10 p-4 text-xs text-[#FCA5A5]">{error}</div>;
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
            <h1 className="text-xl font-semibold tracking-tight text-[#FAFAFA] sm:text-2xl">Server Health</h1>
            <p className="mt-1 text-sm text-[#A1A1AA]">
              Node.js <strong className="text-[#FAFAFA]">process-level</strong> metrics (not whole-machine OS stats).
            </p>
          </div>
          <span className={`mono-text inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs ${isOnline ? 'border-[#22C55E]/25 bg-[#22C55E]/10 text-[#22C55E]' : 'border-[#EF4444]/25 bg-[#EF4444]/10 text-[#FCA5A5]'}`}>
            <span className={`h-2 w-2 rounded-full ${isOnline ? 'animate-pulse-dot bg-[#22C55E]' : 'bg-[#EF4444]'}`} />
            {isOnline ? 'Online' : 'Offline'} · Last heartbeat {new Date(latest.lastHeartbeat).toLocaleTimeString()}
          </span>
        </div>

        <RetentionBanner
          exceedsRetention={Boolean(data.exceedsRetention && timeRange === '30d')}
          range={timeRange}
          retentionDays={data.retentionDays || 7}
        />

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard title="Process CPU Usage" value={`${latest.cpuPercent}%`} subtitle="Node.js process only" icon={Cpu} accent="violet" />
          <MetricCard title="Process Memory (RSS)" value={`${latest.memoryRssMb} MB`} subtitle={`Heap: ${latest.heapUsedMb} / ${latest.heapTotalMb} MB`} icon={HardDrive} accent="cyan" />
          <MetricCard title="Event Loop Delay" value={latest.eventLoopDelayMs !== null ? `${latest.eventLoopDelayMs}ms` : 'N/A'} subtitle="mean histogram lag" icon={Activity} accent="amber" />
          <MetricCard title="Process Uptime" value={formatUptime(latest.uptimeSec)} subtitle="since process start" icon={Clock} accent="green" />
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <div className="card-surface p-5"><div className="mb-4"><h2 className="text-sm font-semibold text-[#FAFAFA]">Process CPU (%) &amp; RSS Memory (MB)</h2></div><ServerMetricsChart data={chartData} height={270} isProcessMetrics={true} /></div>
          <div className="card-surface p-5"><div className="mb-4"><h2 className="text-sm font-semibold text-[#FAFAFA]">Event Loop Delay (ms)</h2></div><EventLoopChart data={chartData} height={270} /></div>
        </div>
      </div>
    );
  }

  // --- DEMO MODE (ShopAPI) ---
  const memPct = Math.round((serverHealthData.memoryUsedGb / serverHealthData.memoryTotalGb) * 100);
  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div><h1 className="text-xl font-semibold tracking-tight text-[#FAFAFA] sm:text-2xl">Server Health</h1><p className="mt-1 text-sm text-[#A1A1AA]">Node.js process-level vitals (simulated demo data).</p></div>
        <span className="mono-text inline-flex items-center gap-2 rounded-lg border border-[#22C55E]/25 bg-[#22C55E]/10 px-3 py-1.5 text-xs text-[#22C55E]"><span className="animate-pulse-dot h-2 w-2 rounded-full bg-[#22C55E]" />Node {serverHealthData.nodeVersion} · Online</span>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard title="CPU Usage" value={`${serverHealthData.cpuCurrent}%`} subtitle="2 vCPU container" icon={Cpu} accent="violet" />
        <MetricCard title="Memory Usage" value={`${serverHealthData.memoryUsedGb} / ${serverHealthData.memoryTotalGb} GB`} subtitle={`${memPct}% allocated`} icon={HardDrive} accent="cyan" />
        <MetricCard title="Event Loop Delay" value={`${serverHealthData.eventLoopDelayMs}ms`} subtitle="healthy < 20ms" icon={Activity} accent="amber" />
        <MetricCard title="Server Uptime" value={serverHealthData.uptime} subtitle="since last restart" icon={Clock} accent="green" />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card-surface p-5"><div className="mb-4"><h2 className="text-sm font-semibold text-[#FAFAFA]">CPU &amp; Memory Utilization</h2></div><ServerMetricsChart data={serverHealthData.timeline} height={270} /></div>
        <div className="card-surface p-5"><div className="mb-4"><h2 className="text-sm font-semibold text-[#FAFAFA]">Event Loop Delay</h2></div><EventLoopChart data={serverHealthData.timeline} height={270} /></div>
      </div>
    </div>
  );
}
