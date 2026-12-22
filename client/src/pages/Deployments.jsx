import React, { useState } from 'react';
import { ArrowDownRight, ArrowUpRight, GitCommit, ArrowLeftRight } from 'lucide-react';
import { DeploymentComparisonChart } from '../components/Charts';
import DataTable from '../components/DataTable';
import { deploymentVersions } from '../data/mockData';

export default function Deployments() {
  const [baseId, setBaseId] = useState('v1.0');
  const [targetId, setTargetId] = useState('v2.0');

  const baseVersion = deploymentVersions.find((v) => v.id === baseId) || deploymentVersions[0];
  const targetVersion =
    deploymentVersions.find((v) => v.id === targetId) || deploymentVersions[2];

  const endpointKeys = Object.keys(baseVersion.metrics);

  const comparisonData = endpointKeys.map((endpoint) => {
    const baseMs = baseVersion.metrics[endpoint];
    const targetMs = targetVersion.metrics[endpoint];
    const diffMs = targetMs - baseMs;
    const diffPct = Number((((targetMs - baseMs) / baseMs) * 100).toFixed(1));
    const status =
      diffMs < -3 ? 'improved' : diffMs > 3 ? 'degraded' : 'unchanged';

    return {
      id: endpoint,
      endpoint,
      shortName: endpoint.replace('/api/', '/'),
      baseMs,
      targetMs,
      diffMs,
      diffPct,
      status,
    };
  });

  const improvedCount = comparisonData.filter((r) => r.status === 'improved').length;
  const degradedCount = comparisonData.filter((r) => r.status === 'degraded').length;

  function swapVersions() {
    setBaseId(targetId);
    setTargetId(baseId);
  }

  const columns = [
    {
      key: 'endpoint',
      label: 'Endpoint',
      render: (row) => <span className="mono-text font-medium text-[#FAFAFA]">{row.endpoint}</span>,
    },
    {
      key: 'baseMs',
      label: baseVersion.label,
      align: 'right',
      render: (row) => <span className="mono-text text-[#A1A1AA]">{row.baseMs}ms</span>,
    },
    {
      key: 'targetMs',
      label: targetVersion.label,
      align: 'right',
      render: (row) => <span className="mono-text font-medium text-[#FAFAFA]">{row.targetMs}ms</span>,
    },
    {
      key: 'diffMs',
      label: 'Change',
      align: 'right',
      render: (row) => {
        if (row.status === 'improved') {
          return (
            <span className="mono-text inline-flex items-center gap-1 rounded-md bg-[#22C55E]/10 px-2 py-0.5 text-xs font-medium text-[#22C55E]">
              <ArrowDownRight className="h-3.5 w-3.5" />
              {row.diffMs}ms ({row.diffPct}%)
            </span>
          );
        }
        if (row.status === 'degraded') {
          return (
            <span className="mono-text inline-flex items-center gap-1 rounded-md bg-[#EF4444]/10 px-2 py-0.5 text-xs font-medium text-[#EF4444]">
              <ArrowUpRight className="h-3.5 w-3.5" />
              +{row.diffMs}ms (+{row.diffPct}%)
            </span>
          );
        }
        return (
          <span className="mono-text rounded-md bg-[#27272A] px-2 py-0.5 text-xs text-[#A1A1AA]">
            {row.diffMs}ms
          </span>
        );
      },
    },
    {
      key: 'status',
      label: 'Verdict',
      align: 'right',
      render: (row) => (
        <span
          className={`text-xs font-medium capitalize ${
            row.status === 'improved'
              ? 'text-[#22C55E]'
              : row.status === 'degraded'
              ? 'text-[#EF4444]'
              : 'text-[#71717A]'
          }`}
        >
          {row.status}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-[#FAFAFA] sm:text-2xl">
          Deployments Comparison
        </h1>
        <p className="mt-1 text-sm text-[#A1A1AA]">
          Compare endpoint latency between two releases. Improvements show in green, regressions in red.
        </p>
      </div>

      {/* Version Picker */}
      <div className="card-surface flex flex-col gap-4 p-5 md:flex-row md:items-end">
        <div className="flex-1">
          <label className="label-text" htmlFor="base-ver">
            Baseline Version
          </label>
          <select
            id="base-ver"
            value={baseId}
            onChange={(e) => setBaseId(e.target.value)}
            className="input-field"
          >
            {deploymentVersions.map((v) => (
              <option key={v.id} value={v.id}>
                {v.label} ({v.deployedAt}) — {v.commit}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={swapVersions}
          className="btn-secondary shrink-0 py-2"
          title="Swap versions"
        >
          <ArrowLeftRight className="h-4 w-4" />
          Swap
        </button>

        <div className="flex-1">
          <label className="label-text" htmlFor="target-ver">
            Compare Against
          </label>
          <select
            id="target-ver"
            value={targetId}
            onChange={(e) => setTargetId(e.target.value)}
            className="input-field"
          >
            {deploymentVersions.map((v) => (
              <option key={v.id} value={v.id}>
                {v.label} ({v.deployedAt}) — {v.commit}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Quick Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card-surface p-5">
          <p className="text-xs text-[#A1A1AA]">Improved Endpoints</p>
          <p className="mono-text mt-2 text-2xl font-semibold text-[#22C55E]">{improvedCount}</p>
          <p className="mt-1 text-xs text-[#71717A]">Faster in {targetVersion.label}</p>
        </div>
        <div className="card-surface p-5">
          <p className="text-xs text-[#A1A1AA]">Degraded Endpoints</p>
          <p className="mono-text mt-2 text-2xl font-semibold text-[#EF4444]">{degradedCount}</p>
          <p className="mt-1 text-xs text-[#71717A]">Slower in {targetVersion.label}</p>
        </div>
        <div className="card-surface p-5">
          <p className="text-xs text-[#A1A1AA]">Target Release Note</p>
          <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-[#FAFAFA]">
            <GitCommit className="h-3.5 w-3.5 text-[#8B5CF6]" />
            <span className="mono-text">{targetVersion.commit}</span>
          </p>
          <p className="mt-1 text-xs text-[#71717A]">{targetVersion.summary}</p>
        </div>
      </div>

      {/* Grouped Bar Chart */}
      <div className="card-surface p-5">
        <div className="mb-4">
          <h2 className="text-sm font-semibold text-[#FAFAFA]">
            {baseVersion.label} vs {targetVersion.label} Latency
          </h2>
          <p className="text-xs text-[#71717A]">Average response time per API endpoint (ms)</p>
        </div>
        <DeploymentComparisonChart
          data={comparisonData}
          baseLabel={baseVersion.label}
          targetLabel={targetVersion.label}
          height={300}
        />
      </div>

      {/* Detailed Endpoint Diff Table */}
      <div className="card-surface overflow-hidden">
        <div className="border-b border-[#27272A] px-5 py-4">
          <h2 className="text-sm font-semibold text-[#FAFAFA]">Endpoint-by-Endpoint Diff</h2>
        </div>
        <DataTable columns={columns} rows={comparisonData} />
      </div>
    </div>
  );
}
