import React from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';

// Shared axis and grid styling so every chart looks consistent
const axisTick = { fill: '#71717A', fontSize: 11, fontFamily: 'JetBrains Mono, monospace' };
const gridColor = '#27272A';

function ChartTooltip({ active, payload, label, unit = '' }) {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div className="rounded-lg border border-[#27272A] bg-[#141417] px-3 py-2 shadow-xl">
      {label && <p className="mono-text mb-1.5 text-[11px] text-[#A1A1AA]">{label}</p>}
      <div className="space-y-1">
        {payload.map((entry) => (
          <div key={entry.dataKey || entry.name} className="flex items-center gap-2 text-xs">
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: entry.color || entry.payload?.color }}
            />
            <span className="text-[#A1A1AA]">{entry.name}:</span>
            <span className="mono-text font-medium text-[#FAFAFA]">
              {typeof entry.value === 'number' ? entry.value.toLocaleString() : entry.value}
              {entry.unit ?? unit}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function RequestVolumeChart({ data, height = 260 }) {
  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
          <defs>
            <linearGradient id="reqVolumeFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.32} />
              <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
          <XAxis
            dataKey="time"
            tick={axisTick}
            axisLine={false}
            tickLine={false}
            interval="preserveStartEnd"
            minTickGap={28}
            tickMargin={6}
          />
          <YAxis tick={axisTick} axisLine={false} tickLine={false} />
          <Tooltip content={<ChartTooltip />} />
          <Area
            type="monotone"
            dataKey="requests"
            name="Requests"
            stroke="#8B5CF6"
            strokeWidth={2}
            fill="url(#reqVolumeFill)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ResponseTimeChart({ data, height = 260, showP99 = false }) {
  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
          <XAxis
            dataKey="time"
            tick={axisTick}
            axisLine={false}
            tickLine={false}
            interval="preserveStartEnd"
            minTickGap={28}
            tickMargin={6}
          />
          <YAxis tick={axisTick} axisLine={false} tickLine={false} unit="ms" />
          <Tooltip content={<ChartTooltip unit="ms" />} />
          <Legend
            wrapperStyle={{ fontSize: 12, color: '#A1A1AA', paddingTop: 8 }}
            iconType="circle"
            iconSize={8}
          />
          <Line
            type="monotone"
            dataKey="avg"
            name="Average"
            stroke="#22D3EE"
            strokeWidth={2}
            dot={false}
          />
          <Line
            type="monotone"
            dataKey="p95"
            name="P95"
            stroke="#8B5CF6"
            strokeWidth={2}
            dot={false}
          />
          {showP99 && (
            <Line
              type="monotone"
              dataKey="p99"
              name="P99"
              stroke="#EF4444"
              strokeWidth={1.8}
              strokeDasharray="4 4"
              dot={false}
            />
          )}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function StatusPieChart({ data, height = 240 }) {
  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="50%"
            innerRadius={56}
            outerRadius={82}
            paddingAngle={3}
            stroke="none"
          >
            {data.map((entry) => (
              <Cell key={entry.name} fill={entry.color} />
            ))}
          </Pie>
          <Tooltip content={<ChartTooltip unit="%" />} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ErrorRateChart({ data, height = 240 }) {
  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
          <XAxis
            dataKey="time"
            tick={axisTick}
            axisLine={false}
            tickLine={false}
            interval="preserveStartEnd"
            minTickGap={28}
            tickMargin={6}
          />
          <YAxis tick={axisTick} axisLine={false} tickLine={false} unit="%" />
          <Tooltip content={<ChartTooltip unit="%" />} />
          <Bar dataKey="rate" name="Error Rate" fill="#EF4444" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function CollectionBarChart({ data, height = 260 }) {
  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
          <XAxis dataKey="name" tick={axisTick} axisLine={false} tickLine={false} />
          <YAxis tick={axisTick} axisLine={false} tickLine={false} unit="ms" />
          <Tooltip content={<ChartTooltip unit="ms" />} />
          <Bar dataKey="avgMs" name="Avg Query Time" fill="#8B5CF6" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ServerMetricsChart({ data, height = 270, isProcessMetrics = false }) {
  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={data}
          margin={{ top: 8, right: isProcessMetrics ? 8 : 12, left: -12, bottom: 0 }}
        >
          <defs>
            <linearGradient id="cpuGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.28} />
              <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="memGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#22D3EE" stopOpacity={0.22} />
              <stop offset="95%" stopColor="#22D3EE" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
          <XAxis
            dataKey="time"
            tick={axisTick}
            axisLine={false}
            tickLine={false}
            interval="preserveStartEnd"
            minTickGap={28}
            tickMargin={6}
          />
          <YAxis yAxisId="cpu" tick={axisTick} axisLine={false} tickLine={false} unit="%" />
          {isProcessMetrics && (
            <YAxis
              yAxisId="mem"
              orientation="right"
              tick={axisTick}
              axisLine={false}
              tickLine={false}
              unit="MB"
            />
          )}
          <Tooltip content={<ChartTooltip />} />
          <Legend wrapperStyle={{ fontSize: 12, color: '#A1A1AA' }} iconType="circle" iconSize={8} />
          <Area
            yAxisId="cpu"
            type="monotone"
            dataKey="cpu"
            name={isProcessMetrics ? 'Process CPU' : 'CPU Usage'}
            unit="%"
            stroke="#8B5CF6"
            strokeWidth={2}
            fill="url(#cpuGrad)"
          />
          <Area
            yAxisId={isProcessMetrics ? 'mem' : 'cpu'}
            type="monotone"
            dataKey="memory"
            name={isProcessMetrics ? 'RSS Memory' : 'Memory Usage'}
            unit={isProcessMetrics ? ' MB' : '%'}
            stroke="#22D3EE"
            strokeWidth={2}
            fill="url(#memGrad)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function EventLoopChart({ data, height = 220 }) {
  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
          <XAxis
            dataKey="time"
            tick={axisTick}
            axisLine={false}
            tickLine={false}
            interval="preserveStartEnd"
            minTickGap={28}
            tickMargin={6}
          />
          <YAxis tick={axisTick} axisLine={false} tickLine={false} unit="ms" />
          <Tooltip content={<ChartTooltip unit="ms" />} />
          <Line
            type="monotone"
            dataKey="eventLoop"
            name="Event Loop Delay"
            stroke="#F59E0B"
            strokeWidth={2}
            dot={{ r: 3, fill: '#F59E0B' }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function DeploymentComparisonChart({ data, baseLabel, targetLabel, height = 320 }) {
  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 12, left: -8, bottom: 48 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
          <XAxis
            dataKey="shortName"
            tick={{ fill: '#71717A', fontSize: 10, fontFamily: 'JetBrains Mono, monospace' }}
            axisLine={false}
            tickLine={false}
            interval={0}
            angle={-25}
            textAnchor="end"
            height={58}
            tickFormatter={(v) => (String(v).length > 16 ? `${String(v).slice(0, 15)}…` : v)}
          />
          <YAxis tick={axisTick} axisLine={false} tickLine={false} unit="ms" />
          <Tooltip content={<ChartTooltip unit="ms" />} />
          <Legend wrapperStyle={{ fontSize: 12, color: '#A1A1AA', paddingTop: 10 }} />
          <Bar dataKey="baseMs" name={baseLabel} fill="#52525B" radius={[4, 4, 0, 0]} />
          <Bar dataKey="targetMs" name={targetLabel} fill="#8B5CF6" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
