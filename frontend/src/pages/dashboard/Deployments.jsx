import React, { useState, useEffect, useCallback } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  GitCommit,
  ArrowLeftRight,
  Plus,
  Trash2,
  X,
  Loader2,
  Info,
} from 'lucide-react';
import { DeploymentComparisonChart } from '../../components/charts/Charts';
import DataTable from '../../components/common/DataTable';
import AccessibleModal from '../../components/modals/AccessibleModal';
import ConfirmModal from '../../components/modals/ConfirmModal';
import { deploymentVersions } from '../../data/mockData';
import {
  fetchProjectDeployments,
  createDeploymentApi,
  deleteDeploymentApi,
  compareDeploymentApi,
  getApiErrorMessage,
} from '../../services/api';
import { useAuth } from '../../context/AuthContext';

export default function Deployments() {
  const { isDemo, activeProject } = useAuth();

  // Demo state
  const [baseId, setBaseId] = useState('v1.0');
  const [targetId, setTargetId] = useState('v2.0');

  // Real state
  const [deployments, setDeployments] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [comparison, setComparison] = useState(null);
  const [loading, setLoading] = useState(false);
  const [comparing, setComparing] = useState(false);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ version: '', description: '', commitHash: '', windowMinutes: 60 });
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const loadDeployments = useCallback(async () => {
    if (isDemo || !activeProject?.id) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetchProjectDeployments(activeProject.id);
      const list = res.deployments || [];
      setDeployments(list);
      setSelectedId((prev) => (prev && list.some((d) => d.id === prev) ? prev : list[0]?.id || ''));
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load deployments.'));
    } finally {
      setLoading(false);
    }
  }, [isDemo, activeProject?.id]);

  useEffect(() => {
    setDeployments([]);
    setSelectedId('');
    setComparison(null);
    loadDeployments();
  }, [loadDeployments]);

  useEffect(() => {
    if (isDemo || !activeProject?.id || !selectedId) {
      setComparison(null);
      return;
    }
    let cancelled = false;
    setComparing(true);
    compareDeploymentApi(activeProject.id, selectedId)
      .then((res) => {
        if (!cancelled) setComparison(res);
      })
      .catch((err) => {
        if (!cancelled) setError(getApiErrorMessage(err, 'Failed to compare deployment.'));
      })
      .finally(() => {
        if (!cancelled) setComparing(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isDemo, activeProject?.id, selectedId]);

  async function handleCreate(e) {
    e.preventDefault();
    if (!form.version.trim()) return;
    setSaving(true);
    setError('');
    try {
      const res = await createDeploymentApi(activeProject.id, {
        version: form.version.trim(),
        description: form.description.trim(),
        commitHash: form.commitHash.trim(),
        windowMinutes: Number(form.windowMinutes) || 60,
      });
      setDeployments((prev) => [res.deployment, ...prev]);
      setSelectedId(res.deployment.id);
      setForm({ version: '', description: '', commitHash: '', windowMinutes: 60 });
      setModalOpen(false);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to register deployment.'));
    } finally {
      setSaving(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError('');
    try {
      await deleteDeploymentApi(activeProject.id, deleteTarget.id);
      const next = deployments.filter((d) => d.id !== deleteTarget.id);
      setDeployments(next);
      setSelectedId((prev) => (prev === deleteTarget.id ? next[0]?.id || '' : prev));
      setDeleteTarget(null);
    } catch (err) {
      setDeleteError(getApiErrorMessage(err, 'Failed to delete deployment.'));
    } finally {
      setDeleting(false);
    }
  }

  if (!isDemo) {
    return (
      <div className="space-y-6 animate-fade-in">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-[#FAFAFA] sm:text-2xl">Deployments</h1>
            <p className="mt-1 text-sm text-[#A1A1AA]">Register release markers and compare equal time windows before and after deployment.</p>
          </div>
          <button type="button" onClick={() => setModalOpen(true)} className="btn-primary">
            <Plus className="h-4 w-4" /> Register Deployment
          </button>
        </div>

        {error && <div className="rounded-lg border border-[#EF4444]/30 bg-[#EF4444]/10 px-4 py-3 text-xs text-[#FCA5A5]">{error}</div>}

        {loading ? (
          <div className="card-surface flex items-center justify-center gap-2 py-12 text-sm text-[#A1A1AA]"><Loader2 className="h-4 w-4 animate-spin text-[#8B5CF6]" /> Loading deployments...</div>
        ) : deployments.length === 0 ? (
          <div className="card-surface p-10 text-center">
            <GitCommit className="mx-auto h-8 w-8 text-[#71717A]" />
            <h2 className="mt-3 text-sm font-semibold text-[#FAFAFA]">No deployment markers yet</h2>
            <p className="mt-1 text-xs text-[#A1A1AA]">Record a release version to compare average latency, P95 latency, error rate, and volume before and after deploy.</p>
          </div>
        ) : (
          <div className="grid gap-4 lg:grid-cols-3">
            <div className="card-surface divide-y divide-[#27272A] overflow-hidden">
              {deployments.map((d) => (
                <div key={d.id} className={`flex items-start justify-between gap-2 px-4 py-3.5 ${selectedId === d.id ? 'bg-[#8B5CF6]/10' : 'hover:bg-[#1B1B1F]/60'}`}>
                  <button type="button" onClick={() => setSelectedId(d.id)} className="min-w-0 flex-1 text-left">
                    <p className="mono-text text-sm font-semibold text-[#FAFAFA]">{d.version}</p>
                    <p className="mt-0.5 truncate text-xs text-[#A1A1AA]">{d.description || 'No description'}</p>
                    <p className="mono-text mt-1 text-[11px] text-[#71717A]">
                      {new Date(d.deployedAt).toLocaleString()} {d.commitHash ? `· ${d.commitHash.slice(0, 7)}` : ''}
                    </p>
                  </button>
                  <button type="button" onClick={() => { setDeleteError(''); setDeleteTarget(d); }} className="p-1 text-[#71717A] hover:text-[#EF4444]" title="Delete marker" aria-label={`Delete deployment ${d.version}`}><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
              ))}
            </div>

            <div className="card-surface p-5 lg:col-span-2">
              {comparing ? (
                <div className="flex items-center justify-center gap-2 py-12 text-sm text-[#A1A1AA]"><Loader2 className="h-4 w-4 animate-spin text-[#8B5CF6]" /> Comparing windows...</div>
              ) : comparison ? (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#27272A] pb-3">
                    <h2 className="text-sm font-semibold text-[#FAFAFA]">Before vs After — {comparison.deployment.version}</h2>
                    <span className="mono-text text-xs text-[#71717A]">±{comparison.windowMinutes}m window</span>
                  </div>

                  {comparison.insufficientData && (
                    <div className="flex items-start gap-2 rounded-lg border border-[#F59E0B]/30 bg-[#F59E0B]/10 px-3.5 py-2.5 text-xs text-[#FCD34D]">
                      <Info className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>Insufficient monitoring data in one or both windows. Send requests before and after deployment to compute a reliable comparison.</span>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {[
                      ['Avg Latency', `${comparison.before.avgLatency}ms`, `${comparison.after.avgLatency}ms`, comparison.deltas.avgLatencyMs, 'ms', false],
                      ['P95 Latency', `${comparison.before.p95Latency}ms`, `${comparison.after.p95Latency}ms`, comparison.deltas.p95LatencyMs, 'ms', false],
                      ['Error Rate', `${comparison.before.errorRate}%`, `${comparison.after.errorRate}%`, comparison.deltas.errorRatePct, '%', false],
                      ['Requests', comparison.before.totalRequests, comparison.after.totalRequests, comparison.deltas.requestVolumeDiff, '', true],
                    ].map(([label, bVal, aVal, diff, unit, neutral]) => {
                      const improved = !neutral && diff < 0;
                      const degraded = !neutral && diff > 0;
                      return (
                        <div key={label} className="rounded-lg border border-[#27272A] bg-[#09090B] p-3">
                          <p className="text-[11px] text-[#71717A]">{label}</p>
                          <p className="mono-text mt-1 text-xs text-[#A1A1AA]">{bVal} → <span className="font-semibold text-[#FAFAFA]">{aVal}</span></p>
                          <p className={`mono-text mt-1 text-[11px] ${improved ? 'text-[#22C55E]' : degraded ? 'text-[#EF4444]' : 'text-[#71717A]'}`}>
                            {diff > 0 ? `+${diff}${unit}` : `${diff}${unit}`}
                          </p>
                        </div>
                      );
                    })}
                  </div>

                  <p className="text-[11px] text-[#71717A]">{comparison.note}</p>
                </div>
              ) : null}
            </div>
          </div>
        )}

        <AccessibleModal
          open={modalOpen}
          onClose={saving ? undefined : () => setModalOpen(false)}
          labelledBy="deployment-modal-title"
          closeOnBackdrop={!saving}
          closeOnEscape={!saving}
        >
          <div className="flex items-center justify-between">
            <h2 id="deployment-modal-title" className="text-base font-semibold text-[#FAFAFA]">Register Deployment</h2>
            <button type="button" disabled={saving} onClick={() => setModalOpen(false)} className="text-[#71717A] hover:text-[#FAFAFA]" aria-label="Close modal"><X className="h-4 w-4" /></button>
          </div>
          <form onSubmit={handleCreate} className="mt-4 space-y-4">
            <div><label htmlFor="dep-version" className="label-text">Version</label><input id="dep-version" type="text" value={form.version} onChange={(e) => setForm({ ...form, version: e.target.value })} placeholder="e.g. v2.1.0" className="input-field mono-text" required /></div>
            <div><label htmlFor="dep-commit" className="label-text">Git Commit Hash (optional)</label><input id="dep-commit" type="text" value={form.commitHash} onChange={(e) => setForm({ ...form, commitHash: e.target.value })} placeholder="e.g. a1b2c3d" className="input-field mono-text" /></div>
            <div><label htmlFor="dep-window" className="label-text">Comparison Window (minutes)</label><input id="dep-window" type="number" min="5" max="1440" value={form.windowMinutes} onChange={(e) => setForm({ ...form, windowMinutes: e.target.value })} className="input-field" /></div>
            <div><label htmlFor="dep-desc" className="label-text">Description</label><textarea id="dep-desc" rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="What changed in this release?" className="input-field" /></div>
            <div className="flex justify-end gap-2">
              <button type="button" disabled={saving} onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
              <button type="submit" disabled={saving} className="btn-primary">{saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />} Save Deployment</button>
            </div>
          </form>
        </AccessibleModal>

        <ConfirmModal
          open={Boolean(deleteTarget)}
          title="Delete deployment marker?"
          description={
            deleteTarget ? (
              <>
                Deleting deployment marker{' '}
                <span className="mono-text font-medium text-[#FAFAFA]">{deleteTarget.version}</span>{' '}
                will permanently remove it from this project. Request telemetry itself is not deleted.
              </>
            ) : null
          }
          confirmLabel="Delete Marker"
          loading={deleting}
          error={deleteError}
          onConfirm={handleConfirmDelete}
          onCancel={() => {
            setDeleteError('');
            setDeleteTarget(null);
          }}
        />
      </div>
    );
  }

  // --- DEMO MODE (ShopAPI) ---
  const baseVersion = deploymentVersions.find((v) => v.id === baseId) || deploymentVersions[0];
  const targetVersion = deploymentVersions.find((v) => v.id === targetId) || deploymentVersions[2];
  const comparisonData = Object.keys(baseVersion.metrics).map((endpoint) => {
    const baseMs = baseVersion.metrics[endpoint];
    const targetMs = targetVersion.metrics[endpoint];
    const diffMs = targetMs - baseMs;
    const diffPct = Number((((targetMs - baseMs) / baseMs) * 100).toFixed(1));
    return { id: endpoint, endpoint, shortName: endpoint.replace('/api/', '/'), baseMs, targetMs, diffMs, diffPct, status: diffMs < -3 ? 'improved' : diffMs > 3 ? 'degraded' : 'unchanged' };
  });
  const improvedCount = comparisonData.filter((r) => r.status === 'improved').length;
  const degradedCount = comparisonData.filter((r) => r.status === 'degraded').length;
  const columns = [
    { key: 'endpoint', label: 'Endpoint', render: (row) => <span className="mono-text font-medium text-[#FAFAFA]">{row.endpoint}</span> },
    { key: 'baseMs', label: baseVersion.label, align: 'right', render: (row) => <span className="mono-text text-[#A1A1AA]">{row.baseMs}ms</span> },
    { key: 'targetMs', label: targetVersion.label, align: 'right', render: (row) => <span className="mono-text font-medium text-[#FAFAFA]">{row.targetMs}ms</span> },
    { key: 'diffMs', label: 'Change', align: 'right', render: (row) => row.status === 'improved' ? <span className="mono-text inline-flex items-center gap-1 rounded-md bg-[#22C55E]/10 px-2 py-0.5 text-xs font-medium text-[#22C55E]"><ArrowDownRight className="h-3.5 w-3.5" />{row.diffMs}ms ({row.diffPct}%)</span> : row.status === 'degraded' ? <span className="mono-text inline-flex items-center gap-1 rounded-md bg-[#EF4444]/10 px-2 py-0.5 text-xs font-medium text-[#EF4444]"><ArrowUpRight className="h-3.5 w-3.5" />+{row.diffMs}ms (+{row.diffPct}%)</span> : <span className="mono-text rounded-md bg-[#27272A] px-2 py-0.5 text-xs text-[#A1A1AA]">{row.diffMs}ms</span> },
    { key: 'status', label: 'Verdict', align: 'right', render: (row) => <span className={`text-xs font-medium capitalize ${row.status === 'improved' ? 'text-[#22C55E]' : row.status === 'degraded' ? 'text-[#EF4444]' : 'text-[#71717A]'}`}>{row.status}</span> },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div><h1 className="text-xl font-semibold tracking-tight text-[#FAFAFA] sm:text-2xl">Deployments Comparison</h1><p className="mt-1 text-sm text-[#A1A1AA]">Compare endpoint latency between two demo releases.</p></div>
      <div className="card-surface flex flex-col gap-4 p-5 md:flex-row md:items-end">
        <div className="flex-1"><label className="label-text">Baseline Version</label><select value={baseId} onChange={(e) => setBaseId(e.target.value)} className="input-field">{deploymentVersions.map((v) => <option key={v.id} value={v.id}>{v.label} ({v.deployedAt}) — {v.commit}</option>)}</select></div>
        <button type="button" onClick={() => { setBaseId(targetId); setTargetId(baseId); }} className="btn-secondary shrink-0 py-2"><ArrowLeftRight className="h-4 w-4" /> Swap</button>
        <div className="flex-1"><label className="label-text">Compare Against</label><select value={targetId} onChange={(e) => setTargetId(e.target.value)} className="input-field">{deploymentVersions.map((v) => <option key={v.id} value={v.id}>{v.label} ({v.deployedAt}) — {v.commit}</option>)}</select></div>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card-surface p-5"><p className="text-xs text-[#A1A1AA]">Improved Endpoints</p><p className="mono-text mt-2 text-2xl font-semibold text-[#22C55E]">{improvedCount}</p></div>
        <div className="card-surface p-5"><p className="text-xs text-[#A1A1AA]">Degraded Endpoints</p><p className="mono-text mt-2 text-2xl font-semibold text-[#EF4444]">{degradedCount}</p></div>
        <div className="card-surface p-5"><p className="text-xs text-[#A1A1AA]">Target Release Note</p><p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-[#FAFAFA]"><GitCommit className="h-3.5 w-3.5 text-[#8B5CF6]" /><span className="mono-text">{targetVersion.commit}</span></p><p className="mt-1 text-xs text-[#71717A]">{targetVersion.summary}</p></div>
      </div>
      <div className="card-surface p-5"><div className="mb-4"><h2 className="text-sm font-semibold text-[#FAFAFA]">{baseVersion.label} vs {targetVersion.label} Latency</h2></div><DeploymentComparisonChart data={comparisonData} baseLabel={baseVersion.label} targetLabel={targetVersion.label} height={300} /></div>
      <div className="card-surface overflow-hidden"><DataTable columns={columns} rows={comparisonData} /></div>
    </div>
  );
}
