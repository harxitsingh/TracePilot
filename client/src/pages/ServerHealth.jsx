import React from 'react';
import { Cpu, HardDrive, Activity, Clock } from 'lucide-react';
import MetricCard from '../components/MetricCard';
import { ServerMetricsChart, EventLoopChart } from '../components/Charts';
import { serverHealthData } from '../data/mockData';

export default function ServerHealth() {
  const memPct = Math.round(
    (serverHealthData.memoryUsedGb / serverHealthData.memoryTotalGb) * 100
  );

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#FAFAFA] sm:text-2xl">
            Server Health
          </h1>
          <p className="mt-1 text-sm text-[#A1A1AA]">
            Node.js runtime vitals including CPU, heap memory, event loop lag, and uptime.
          </p>
        </div>
        <span className="mono-text inline-flex items-center gap-2 rounded-lg border border-[#22C55E]/25 bg-[#22C55E]/10 px-3 py-1.5 text-xs text-[#22C55E]">
          <span className="animate-pulse-dot h-2 w-2 rounded-full bg-[#22C55E]" />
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
            <h2 className="text-sm font-semibold text-[#FAFAFA]">CPU &amp; Memory Utilization</h2>
            <p className="text-xs text-[#71717A]">Percentage over the last hour</p>
          </div>
          <ServerMetricsChart data={serverHealthData.timeline} height={270} />
        </div>

        <div className="card-surface p-5">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-[#FAFAFA]">Event Loop Delay</h2>
            <p className="text-xs text-[#71717A]">
              Measures main-thread blocking inside the Node.js event loop
            </p>
          </div>
          <EventLoopChart data={serverHealthData.timeline} height={270} />
        </div>
      </div>

      {/* Resource Breakdown */}
      <div className="card-surface grid gap-6 p-5 sm:grid-cols-3">
        <div>
          <div className="flex justify-between text-xs">
            <span className="text-[#A1A1AA]">CPU Load</span>
            <span className="mono-text text-[#FAFAFA]">{serverHealthData.cpuCurrent}%</span>
          </div>
          <div className="mt-2 h-2 w-full rounded-full bg-[#27272A]">
            <div
              className="h-2 rounded-full bg-[#8B5CF6]"
              style={{ width: `${serverHealthData.cpuCurrent}%` }}
            />
          </div>
          <p className="mt-2 text-[11px] text-[#71717A]">Steady headroom for traffic spikes.</p>
        </div>

        <div>
          <div className="flex justify-between text-xs">
            <span className="text-[#A1A1AA]">Heap Memory</span>
            <span className="mono-text text-[#FAFAFA]">{memPct}%</span>
          </div>
          <div className="mt-2 h-2 w-full rounded-full bg-[#27272A]">
            <div className="h-2 rounded-full bg-[#22D3EE]" style={{ width: `${memPct}%` }} />
          </div>
          <p className="mt-2 text-[11px] text-[#71717A]">No memory leak pattern observed.</p>
        </div>

        <div>
          <div className="flex justify-between text-xs">
            <span className="text-[#A1A1AA]">Active Sockets</span>
            <span className="mono-text text-[#FAFAFA]">{serverHealthData.activeConnections}</span>
          </div>
          <div className="mt-2 h-2 w-full rounded-full bg-[#27272A]">
            <div className="h-2 rounded-full bg-[#22C55E]" style={{ width: '36%' }} />
          </div>
          <p className="mt-2 text-[11px] text-[#71717A]">
            Handling ~{serverHealthData.requestsPerSec} req/sec smoothly.
          </p>
        </div>
      </div>
    </div>
  );
}
