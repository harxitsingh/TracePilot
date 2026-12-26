import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Pencil, Trash2, Bell, X, Loader2, History, RefreshCw } from 'lucide-react';
import AccessibleModal from '../../components/modals/AccessibleModal';
import ConfirmModal from '../../components/modals/ConfirmModal';
import ErrorState from '../../components/common/ErrorState';
import { TableSkeleton } from '../../components/common/Skeleton';
import { initialAlerts } from '../../data/mockData';
import {
  fetchProjectAlerts,
  createAlertApi,
  updateAlertApi,
  toggleAlertApi,
  deleteAlertApi,
  fetchAlertHistory,
  getApiErrorMessage,
} from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

const TYPE_META = {
  error_rate: { label: 'High Server Error Rate', unit: '%' },
  avg_latency: { label: 'High Avg Response Time', unit: 'ms' },
  p95_latency: { label: 'High P95 Latency', unit: 'ms' },
  memory_mb: { label: 'High Process Memory', unit: 'MB' },
  missing_heartbeat: { label: 'Missing Heartbeat', unit: 'min' },
};

const emptyForm = {
  name: '',
  type: 'error_rate',
  threshold: 5,
  windowMinutes: 5,
  minSamples: 5,
  cooldownMinutes: 15,
};

export default function Alerts() {
  const { isDemo, activeProject } = useAuth();
  const { showToast } = useToast();
  const [rules, setRules] = useState(() => (isDemo ? initialAlerts : []));
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const loadData = useCallback(async () => {
    if (isDemo || !activeProject?.id) return;
    setLoading(true);
    setApiError('');
    try {
      const [rulesRes, histRes] = await Promise.all([
        fetchProjectAlerts(activeProject.id),
        fetchAlertHistory(activeProject.id),
      ]);
      setRules(rulesRes.rules || []);
      setHistory(histRes.history || []);
    } catch (err) {
      setApiError(getApiErrorMessage(err, 'Failed to load alerts.'));
    } finally {
      setLoading(false);
    }
  }, [isDemo, activeProject?.id]);

  useEffect(() => {
    if (isDemo) setRules(initialAlerts);
    else {
      setRules([]);
      setHistory([]);
      loadData();
    }
  }, [isDemo, loadData]);

  function openCreate() {
    setEditingId(null);
    setForm(emptyForm);
    setFormError('');
    setModalOpen(true);
  }

  function openEdit(rule) {
    setEditingId(rule.id);
    setForm({
      name: rule.name,
      type: rule.type || 'error_rate',
      threshold: rule.threshold,
      windowMinutes: rule.windowMinutes || 5,
      minSamples: rule.minSamples || 5,
      cooldownMinutes: rule.cooldownMinutes || 15,
    });
    setFormError('');
    setModalOpen(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    if (form.name.trim().length < 2) {
      setFormError('Alert name must be at least 2 characters.');
      return;
    }

    if (isDemo) {
      const unit = TYPE_META[form.type]?.unit || '%';
      const entry = {
        id: editingId || `alt-${Date.now()}`,
        name: form.name.trim(),
        metric: TYPE_META[form.type]?.label || form.type,
        endpoint: activeProject?.name || 'ShopAPI',
        condition: '>',
        threshold: Number(form.threshold),
        unit,
        channel: 'In-app',
        enabled: true,
        lastTriggered: 'Never',
      };
      setRules((prev) =>
        editingId ? prev.map((a) => (a.id === editingId ? entry : a)) : [entry, ...prev]
      );
      showToast({
        type: 'success',
        message: editingId ? `Updated "${entry.name}".` : `Created "${entry.name}".`,
      });
      setModalOpen(false);
      return;
    }

    setSaving(true);
    setFormError('');
    try {
      const payload = {
        name: form.name.trim(),
        type: form.type,
        threshold: Number(form.threshold),
        windowMinutes: Number(form.windowMinutes),
        minSamples: Number(form.minSamples),
        cooldownMinutes: Number(form.cooldownMinutes),
      };
      if (editingId) {
        const res = await updateAlertApi(activeProject.id, editingId, payload);
        setRules((prev) => prev.map((r) => (r.id === editingId ? res.rule : r)));
        showToast({ type: 'success', message: `Alert "${payload.name}" updated.` });
      } else {
        const res = await createAlertApi(activeProject.id, payload);
        setRules((prev) => [res.rule, ...prev]);
        showToast({ type: 'success', message: `Alert "${payload.name}" created.` });
      }
      setModalOpen(false);
    } catch (err) {
      setFormError(getApiErrorMessage(err, 'Could not save alert rule.'));
    } finally {
      setSaving(false);
    }
  }

  async function handleToggle(rule) {
    if (isDemo) {
      setRules((prev) =>
        prev.map((a) => (a.id === rule.id ? { ...a, enabled: !a.enabled } : a))
      );
      showToast({
        type: 'info',
        message: `"${rule.name}" ${rule.enabled ? 'paused' : 'enabled'}.`,
      });
      return;
    }
    try {
      const res = await toggleAlertApi(activeProject.id, rule.id);
      setRules((prev) => prev.map((r) => (r.id === rule.id ? res.rule : r)));
      showToast({
        type: 'info',
        message: `"${rule.name}" ${res.rule.enabled ? 'enabled' : 'disabled'}.`,
      });
    } catch (err) {
      setApiError(getApiErrorMessage(err, 'Failed to toggle alert.'));
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    if (isDemo) {
      setRules((prev) => prev.filter((a) => a.id !== deleteTarget.id));
      showToast({ type: 'success', message: `Deleted "${deleteTarget.name}".` });
      setDeleteTarget(null);
      return;
    }
    setDeleting(true);
    setDeleteError('');
    try {
      await deleteAlertApi(activeProject.id, deleteTarget.id);
      setRules((prev) => prev.filter((r) => r.id !== deleteTarget.id));
      setHistory((prev) => prev.filter((h) => h.ruleId !== deleteTarget.id));
      showToast({ type: 'success', message: `Alert "${deleteTarget.name}" deleted.` });
      setDeleteTarget(null);
    } catch (err) {
      setDeleteError(getApiErrorMessage(err, 'Failed to delete alert.'));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-text sm:text-2xl">Alerts</h1>
          <p className="mt-1 text-sm text-text-muted">
            Scheduled in-app alert rules with evaluation windows, minimum sample counts, and
            cooldowns.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isDemo && (
            <button type="button" onClick={loadData} disabled={loading} className="btn-secondary">
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
            </button>
          )}
          <button type="button" onClick={openCreate} className="btn-primary">
            <Plus className="h-4 w-4" /> Create Alert
          </button>
        </div>
      </div>

      {apiError && <ErrorState message={apiError} onRetry={loadData} retrying={loading} />}

      {!isDemo && loading && rules.length === 0 ? (
        <TableSkeleton rows={4} cols={3} />
      ) : rules.length === 0 ? (
        <div className="card-surface p-10 text-center">
          <Bell className="mx-auto h-8 w-8 text-text-subtle" />
          <h2 className="mt-3 text-sm font-semibold text-text">No alert rules yet</h2>
          <p className="mt-1 text-xs text-text-muted">
            Create a rule to receive in-app notifications when metrics cross your threshold.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {rules.map((rule) => {
            const meta = TYPE_META[rule.type];
            const label = rule.metric || meta?.label || rule.type;
            const unit = rule.unit || meta?.unit || '';
            return (
              <div key={rule.id} className="card-interactive flex flex-col justify-between p-5">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border ${
                          rule.enabled
                            ? 'bg-primary/15 text-primary-text'
                            : 'bg-surface-hover text-text-subtle'
                        }`}
                      >
                        <Bell className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <h2 className="truncate text-sm font-semibold text-text">{rule.name}</h2>
                        <p className="mono-text truncate text-[11px] text-text-subtle">
                          {isDemo
                            ? rule.endpoint
                            : `${rule.windowMinutes}m window · min ${rule.minSamples} samples`}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={rule.enabled}
                      aria-label={`Toggle alert rule ${rule.name}`}
                      onClick={() => handleToggle(rule)}
                      className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${
                        rule.enabled ? 'bg-primary' : 'bg-border-strong'
                      }`}
                    >
                      <span
                        className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-transform ${
                          rule.enabled ? 'left-[18px]' : 'left-0.5'
                        }`}
                      />
                    </button>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface-inset px-3 py-2 text-xs">
                    <span>
                      <span className="text-text-muted">Trigger when </span>
                      <span className="font-medium text-text">{label}</span>
                    </span>
                    <span className="mono-text font-semibold text-secondary-text">
                      &gt; {rule.threshold}
                      {unit}
                    </span>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between gap-2 border-t border-border pt-3 text-xs text-text-subtle">
                  <span className="truncate">
                    {isDemo
                      ? `Last: ${rule.lastTriggered}`
                      : `Cooldown: ${rule.cooldownMinutes}m · Last: ${
                          rule.lastTriggeredAt
                            ? new Date(rule.lastTriggeredAt).toLocaleString()
                            : 'Never'
                        }`}
                  </span>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(rule)}
                      className="rounded-md p-1.5 text-text-muted transition-colors hover:bg-surface-hover hover:text-text"
                      title="Edit"
                      aria-label={`Edit alert ${rule.name}`}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDeleteError('');
                        setDeleteTarget(rule);
                      }}
                      className="rounded-md p-1.5 text-text-muted transition-colors hover:bg-danger/10 hover:text-danger-text"
                      title="Delete"
                      aria-label={`Delete alert ${rule.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Triggered Alert History (Real users) */}
      {!isDemo && (
        <div className="card-surface overflow-hidden">
          <div className="flex items-center gap-2 border-b border-border px-5 py-4">
            <History className="h-4 w-4 text-primary-text" />
            <h2 className="text-sm font-semibold text-text">Triggered Alert History</h2>
          </div>
          {history.length === 0 ? (
            <p className="px-5 py-8 text-center text-xs text-text-subtle">
              No alerts have triggered for this project.
            </p>
          ) : (
            <div className="divide-y divide-border">
              {history.map((h) => (
                <div
                  key={h.id}
                  className="flex flex-col justify-between gap-2 px-5 py-3 text-xs sm:flex-row sm:items-center sm:gap-4"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-text">{h.ruleName}</p>
                    <p className="text-text-muted">{h.message}</p>
                  </div>
                  <span className="mono-text shrink-0 text-[11px] text-text-subtle">
                    {new Date(h.triggeredAt).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <AccessibleModal
        open={modalOpen}
        onClose={saving ? undefined : () => setModalOpen(false)}
        labelledBy="alert-modal-title"
        closeOnBackdrop={!saving}
        closeOnEscape={!saving}
      >
        <div className="flex items-center justify-between">
          <h2 id="alert-modal-title" className="text-base font-semibold text-text">
            {editingId ? 'Edit Alert Rule' : 'Create Alert Rule'}
          </h2>
          <button
            type="button"
            disabled={saving}
            onClick={() => setModalOpen(false)}
            className="rounded p-1 text-text-subtle hover:bg-surface-hover hover:text-text"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <form onSubmit={handleSave} className="mt-5 space-y-4" noValidate>
          {formError && (
            <div
              role="alert"
              className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-danger-text"
            >
              {formError}
            </div>
          )}
          <div>
            <label htmlFor="alert-name" className="label-text">
              Alert Name
            </label>
            <input
              id="alert-name"
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. High Error Rate"
              className="input-field"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="alert-type" className="label-text">
                Alert Type
              </label>
              <select
                id="alert-type"
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
                className="input-field"
              >
                {Object.entries(TYPE_META).map(([k, m]) => (
                  <option key={k} value={k}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="alert-threshold" className="label-text">
                Threshold ({TYPE_META[form.type]?.unit})
              </label>
              <input
                id="alert-threshold"
                type="number"
                step="any"
                min="0"
                value={form.threshold}
                onChange={(e) => setForm({ ...form, threshold: e.target.value })}
                className="input-field"
                required
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label htmlFor="alert-window" className="label-text">
                Window (m)
              </label>
              <input
                id="alert-window"
                type="number"
                min="1"
                max="60"
                value={form.windowMinutes}
                onChange={(e) => setForm({ ...form, windowMinutes: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label htmlFor="alert-samples" className="label-text">
                Min Samples
              </label>
              <input
                id="alert-samples"
                type="number"
                min="1"
                max="1000"
                value={form.minSamples}
                onChange={(e) => setForm({ ...form, minSamples: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label htmlFor="alert-cooldown" className="label-text">
                Cooldown (m)
              </label>
              <input
                id="alert-cooldown"
                type="number"
                min="1"
                max="1440"
                value={form.cooldownMinutes}
                onChange={(e) => setForm({ ...form, cooldownMinutes: e.target.value })}
                className="input-field"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              disabled={saving}
              onClick={() => setModalOpen(false)}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {editingId ? 'Save Changes' : 'Create Alert'}
            </button>
          </div>
        </form>
      </AccessibleModal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete alert rule?"
        description={
          deleteTarget ? (
            <>
              Deleting <span className="font-medium text-text">{deleteTarget.name}</span>{' '}
              {isDemo
                ? 'will remove it from your local demo alerts.'
                : 'will permanently remove the rule and its triggered alert history.'}
            </>
          ) : null
        }
        confirmLabel="Delete Alert"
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
