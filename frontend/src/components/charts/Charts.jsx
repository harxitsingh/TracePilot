import React, { useId } from 'react';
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
import { useTheme } from '../../context/ThemeContext';

function ChartTooltip({ active, payload, label, unit = '' }) {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div className="rounded-lg border border-border bg-surface px-3 py-2 shadow-popover">
      {label && <p className="mono-text mb-1.5 text-[11px] text-text-muted">{label}</p>}
      <div className="space-y-1">
        {payload.map((entry) => (
          <div key={entry.dataKey || entry.name} className="flex items-center gap-2 text-xs">
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: entry.color || entry.payload?.color }}
            />
            <span className="text-text-muted">{entry.name}:</span>
            <span className="mono-text tabular-nums-metric font-medium text-text">
              {typeof entry.value === 'number' ? entry.value.toLocaleString() : entry.value}
              {entry.unit ?? unit}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function useChartStyle() {
  const { chartColors } = useTheme();

  return {
    chartColors,
    axisTick: {
      fill: chartColors.tick,
      fontSize: 11,
      fontFamily: 'JetBrains Mono, monospace',
    },
    legendStyle: {
      fontSize: 12,
      color: chartColors.legend,
      paddingTop: 8,
    },
  };
}

export function RequestVolumeChart({ data, height = 260 }) {
  const gradId = useId().replace(/:/g, '');
  const { chartColors, axisTick } = useChartStyle();

  return (
    <div
      style={{ width: '100%', height }}
      role="img"
      aria-label="Request volume area chart over selected time range"
    >
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 20, left: -12, bottom: 0 }}>
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={chartColors.primary} stopOpacity={0.3} />
              <stop offset="95%" stopColor={chartColors.primary} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke={chartColors.grid} vertical={false} />
          <XAxis
            dataKey="time"
            tick={axisTick}
            axisLine={false}
            tickLine={false}
            interval="preserveStartEnd"
            minTickGap={28}
            tickMargin={6}
            padding={{ left: 6, right: 12 }}
          />
          <YAxis tick={axisTick} axisLine={false} tickLine={false} />
          <Tooltip content={<ChartTooltip />} />
          <Area
            type="monotone"
            dataKey="requests"
            name="Requests"
            stroke={chartColors.primary}
            strokeWidth={2}
            fill={`url(#${gradId})`}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ResponseTimeChart({ data, height = 260, showP99 = false }) {
  const { chartColors, axisTick, legendStyle } = useChartStyle();

  return (
    <div
      style={{ width: '100%', height }}
      role="img"
      aria-label="Response latency line chart showing average, P95, and P99 latency"
    >
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 20, left: -12, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={chartColors.grid} vertical={false} />
          <XAxis
            dataKey="time"
            tick={axisTick}
            axisLine={false}
            tickLine={false}
            interval="preserveStartEnd"
            minTickGap={28}
            tickMargin={6}
            padding={{ left: 6, right: 12 }}
          />
          <YAxis tick={axisTick} axisLine={false} tickLine={false} unit="ms" />
          <Tooltip content={<ChartTooltip unit="ms" />} />
          <Legend wrapperStyle={legendStyle} iconType="circle" iconSize={8} />
          <Line
            type="monotone"
            dataKey="avg"
            name="Average"
            stroke={chartColors.secondary}
            strokeWidth={2}
            dot={false}
            isAnimationActive={false}
          />
          <Line
            type="monotone"
            dataKey="p95"
            name="P95"
            stroke={chartColors.primary}
            strokeWidth={2}
            dot={false}
            isAnimationActive={false}
          />
          {showP99 && (
            <Line
              type="monotone"
              dataKey="p99"
              name="P99"
              stroke={chartColors.danger}
              strokeWidth={1.8}
              strokeDasharray="4 4"
              dot={false}
              isAnimationActive={false}
            />
          )}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function StatusPieChart({ data, height = 240 }) {
  return (
    <div
      style={{ width: '100%', height }}
      role="img"
      aria-label="HTTP status code distribution donut chart"
    >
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
            isAnimationActive={false}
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
  const { chartColors, axisTick } = useChartStyle();

  return (
    <div
      style={{ width: '100%', height }}
      role="img"
      aria-label="Error rate bar chart percentage over time"
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 20, left: -16, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={chartColors.grid} vertical={false} />
          <XAxis
            dataKey="time"
            tick={axisTick}
            axisLine={false}
            tickLine={false}
            interval="preserveStartEnd"
            minTickGap={28}
            tickMargin={6}
            padding={{ left: 6, right: 12 }}
          />
          <YAxis tick={axisTick} axisLine={false} tickLine={false} unit="%" />
          <Tooltip content={<ChartTooltip unit="%" />} />
          <Bar
            dataKey="rate"
            name="Error Rate"
            fill={chartColors.danger}
            radius={[4, 4, 0, 0]}
            isAnimationActive={false}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function CollectionBarChart({ data, height = 260 }) {
  const { chartColors, axisTick } = useChartStyle();

  return (
    <div
      style={{ width: '100%', height }}
      role="img"
      aria-label="MongoDB collection average query duration bar chart"
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 20, left: -12, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={chartColors.grid} vertical={false} />
          <XAxis dataKey="name" tick={axisTick} axisLine={false} tickLine={false} />
          <YAxis tick={axisTick} axisLine={false} tickLine={false} unit="ms" />
          <Tooltip content={<ChartTooltip unit="ms" />} />
          <Bar
            dataKey="avgMs"
            name="Avg Query Time"
            fill={chartColors.primary}
            radius={[4, 4, 0, 0]}
            isAnimationActive={false}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ServerMetricsChart({ data, height = 270, isProcessMetrics = false }) {
  const uid = useId().replace(/:/g, '');
  const cpuGradId = `cpu-${uid}`;
  const memGradId = `mem-${uid}`;
  const { chartColors, axisTick, legendStyle } = useChartStyle();

  return (
    <div
      style={{ width: '100%', height }}
      role="img"
      aria-label="Server CPU and memory utilization chart"
    >
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={data}
          margin={{ top: 8, right: isProcessMetrics ? 12 : 20, left: -12, bottom: 0 }}
        >
          <defs>
            <linearGradient id={cpuGradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={chartColors.primary} stopOpacity={0.28} />
              <stop offset="95%" stopColor={chartColors.primary} stopOpacity={0} />
            </linearGradient>
            <linearGradient id={memGradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={chartColors.secondary} stopOpacity={0.22} />
              <stop offset="95%" stopColor={chartColors.secondary} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke={chartColors.grid} vertical={false} />
          <XAxis
            dataKey="time"
            tick={axisTick}
            axisLine={false}
            tickLine={false}
            interval="preserveStartEnd"
            minTickGap={28}
            tickMargin={6}
            padding={{ left: 6, right: 12 }}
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
          <Legend wrapperStyle={legendStyle} iconType="circle" iconSize={8} />
          <Area
            yAxisId="cpu"
            type="monotone"
            dataKey="cpu"
            name={isProcessMetrics ? 'Process CPU' : 'CPU Usage'}
            unit="%"
            stroke={chartColors.primary}
            strokeWidth={2}
            fill={`url(#${cpuGradId})`}
            isAnimationActive={false}
          />
          <Area
            yAxisId={isProcessMetrics ? 'mem' : 'cpu'}
            type="monotone"
            dataKey="memory"
            name={isProcessMetrics ? 'RSS Memory' : 'Memory Usage'}
            unit={isProcessMetrics ? ' MB' : '%'}
            stroke={chartColors.secondary}
            strokeWidth={2}
            fill={`url(#${memGradId})`}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function EventLoopChart({ data, height = 220 }) {
  const { chartColors, axisTick } = useChartStyle();

  return (
    <div
      style={{ width: '100%', height }}
      role="img"
      aria-label="Node.js event loop delay chart"
    >
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 20, left: -12, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={chartColors.grid} vertical={false} />
          <XAxis
            dataKey="time"
            tick={axisTick}
            axisLine={false}
            tickLine={false}
            interval="preserveStartEnd"
            minTickGap={28}
            tickMargin={6}
            padding={{ left: 6, right: 12 }}
          />
          <YAxis tick={axisTick} axisLine={false} tickLine={false} unit="ms" />
          <Tooltip content={<ChartTooltip unit="ms" />} />
          <Line
            type="monotone"
            dataKey="eventLoop"
            name="Event Loop Delay"
            stroke={chartColors.warning}
            strokeWidth={2}
            dot={{ r: 3, fill: chartColors.warning }}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function DeploymentComparisonChart({ data, baseLabel, targetLabel, height = 320 }) {
  const { chartColors, axisTick, legendStyle } = useChartStyle();

  return (
    <div
      style={{ width: '100%', height }}
      role="img"
      aria-label={`Endpoint latency comparison between ${baseLabel} and ${targetLabel}`}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 20, left: -8, bottom: 52 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={chartColors.grid} vertical={false} />
          <XAxis
            dataKey="shortName"
            tick={{ ...axisTick, fontSize: 10 }}
            axisLine={false}
            tickLine={false}
            interval={0}
            angle={-25}
            textAnchor="end"
            height={62}
            tickFormatter={(v) => (String(v).length > 18 ? `${String(v).slice(0, 17)}…` : v)}
          />
          <YAxis tick={axisTick} axisLine={false} tickLine={false} unit="ms" />
          <Tooltip content={<ChartTooltip unit="ms" />} />
          <Legend wrapperStyle={legendStyle} />
          <Bar
            dataKey="baseMs"
            name={baseLabel}
            fill={chartColors.baselineBar}
            radius={[4, 4, 0, 0]}
            isAnimationActive={false}
          />
          <Bar
            dataKey="targetMs"
            name={targetLabel}
            fill={chartColors.primary}
            radius={[4, 4, 0, 0]}
            isAnimationActive={false}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function DeploymentWindowChart({ before, after, versionLabel, height = 240 }) {
  const { chartColors, axisTick, legendStyle } = useChartStyle();
  const data = [
    { metric: 'Avg Latency (ms)', before: before?.avgLatency || 0, after: after?.avgLatency || 0 },
    { metric: 'P95 Latency (ms)', before: before?.p95Latency || 0, after: after?.p95Latency || 0 },
  ];

  return (
    <div
      style={{ width: '100%', height }}
      role="img"
      aria-label={`Before and after latency bar comparison for ${versionLabel}`}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 20, left: -8, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={chartColors.grid} vertical={false} />
          <XAxis dataKey="metric" tick={axisTick} axisLine={false} tickLine={false} />
          <YAxis tick={axisTick} axisLine={false} tickLine={false} unit="ms" />
          <Tooltip content={<ChartTooltip unit="ms" />} />
          <Legend wrapperStyle={legendStyle} />
          <Bar
            dataKey="before"
            name="Before Deploy"
            fill={chartColors.baselineBar}
            radius={[4, 4, 0, 0]}
            isAnimationActive={false}
          />
          <Bar
            dataKey="after"
            name={`After ${versionLabel}`}
            fill={chartColors.primary}
            radius={[4, 4, 0, 0]}
            isAnimationActive={false}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
