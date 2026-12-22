import React, { useState } from 'react';
import { Plus, Pencil, Trash2, Bell, X } from 'lucide-react';
import { initialAlerts } from '../data/mockData';

const emptyForm = {
  name: '',
  metric: 'Avg Response Time',
  endpoint: 'POST /api/payments',
  condition: '>',
  threshold: 300,
  unit: 'ms',
  channel: 'Email & Slack',
};

export default function Alerts() {
  const [alerts, setAlerts] = useState(initialAlerts);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState('');

  function openCreate() {
    setEditingId(null);
    setForm(emptyForm);
    setError('');
    setModalOpen(true);
  }

  function openEdit(alert) {
    setEditingId(alert.id);
    setForm({
      name: alert.name,
      metric: alert.metric,
      endpoint: alert.endpoint,
      condition: alert.condition,
      threshold: alert.threshold,
      unit: alert.unit,
      channel: alert.channel,
    });
    setError('');
    setModalOpen(true);
  }

  function handleSave(e) {
    e.preventDefault();
    if (!form.name.trim()) {
      setError('Alert name is required.');
      return;
    }
    if (Number(form.threshold) <= 0) {
      setError('Threshold must be a positive number.');
      return;
    }

    if (editingId) {
      setAlerts((prev) =>
        prev.map((a) =>
          a.id === editingId ? { ...a, ...form, threshold: Number(form.threshold) } : a
        )
      );
    } else {
      setAlerts((prev) => [
        {
          id: `alt-${Date.now()}`,
          ...form,
          threshold: Number(form.threshold),
          enabled: true,
          lastTriggered: 'Never',
        },
        ...prev,
      ]);
    }
    setModalOpen(false);
  }

  function toggleAlert(id) {
    setAlerts((prev) =>
      prev.map((a) => (a.id === id ? { ...a, enabled: !a.enabled } : a))
    );
  }

  function deleteAlert(id) {
    setAlerts((prev) => prev.filter((a) => a.id !== id));
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#FAFAFA] sm:text-2xl">
            Alerts
          </h1>
          <p className="mt-1 text-sm text-[#A1A1AA]">
            Create threshold rules for latency, errors, and event loop lag.
          </p>
        </div>
        <button type="button" onClick={openCreate} className="btn-primary">
          <Plus className="h-4 w-4" />
          Create Alert
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {alerts.map((alert) => (
          <div key={alert.id} className="card-interactive flex flex-col justify-between p-5">
            <div>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div
                    className={`flex h-9 w-9 items-center justify-center rounded-lg border border-[#27272A] ${
                      alert.enabled
                        ? 'bg-[#8B5CF6]/15 text-[#8B5CF6]'
                        : 'bg-[#1B1B1F] text-[#71717A]'
                    }`}
                  >
                    <Bell className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="text-sm font-semibold text-[#FAFAFA]">{alert.name}</h2>
                    <p className="mono-text text-[11px] text-[#71717A]">{alert.endpoint}</p>
                  </div>
                </div>

                {/* Accessible Toggle Switch */}
                <button
                  type="button"
                  role="switch"
                  aria-checked={alert.enabled}
                  onClick={() => toggleAlert(alert.id)}
                  className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${
                    alert.enabled ? 'bg-[#8B5CF6]' : 'bg-[#27272A]'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-transform ${
                      alert.enabled ? 'left-[18px]' : 'left-0.5'
                    }`}
                  />
                </button>
              </div>

              <div className="mt-4 rounded-lg border border-[#27272A] bg-[#09090B] px-3 py-2 text-xs">
                <span className="text-[#A1A1AA]">Trigger when </span>
                <span className="font-medium text-[#FAFAFA]">{alert.metric}</span>
                <span className="mono-text ml-1 font-semibold text-[#22D3EE]">
                  {alert.condition} {alert.threshold}
                  {alert.unit}
                </span>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-[#27272A] pt-3 text-xs text-[#71717A]">
              <span>
                {alert.channel} · Last: {alert.lastTriggered}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => openEdit(alert)}
                  className="rounded-md p-1.5 text-[#A1A1AA] hover:bg-[#1B1B1F] hover:text-[#FAFAFA]"
                  title="Edit alert"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => deleteAlert(alert.id)}
                  className="rounded-md p-1.5 text-[#A1A1AA] hover:bg-[#EF4444]/10 hover:text-[#EF4444]"
                  title="Delete alert"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/70" onClick={() => setModalOpen(false)} />
          <div className="animate-fade-in relative z-10 w-full max-w-md rounded-xl border border-[#27272A] bg-[#141417] p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#FAFAFA]">
                {editingId ? 'Edit Alert Rule' : 'Create Alert Rule'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-[#71717A] hover:text-[#FAFAFA]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-5 space-y-4">
              {error && (
                <div className="rounded-lg border border-[#EF4444]/30 bg-[#EF4444]/10 px-3 py-2 text-xs text-[#FCA5A5]">
                  {error}
                </div>
              )}

              <div>
                <label className="label-text">Alert Name</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Slow Checkout API"
                  className="input-field"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label-text">Metric</label>
                  <select
                    value={form.metric}
                    onChange={(e) => {
                      const metric = e.target.value;
                      const unit =
                        metric === 'Error Rate'
                          ? '%'
                          : metric === 'Error Count'
                          ? 'err/hr'
                          : 'ms';
                      setForm({ ...form, metric, unit });
                    }}
                    className="input-field"
                  >
                    <option>Avg Response Time</option>
                    <option>P95 Latency</option>
                    <option>Error Rate</option>
                    <option>Error Count</option>
                    <option>Event Loop Delay</option>
                  </select>
                </div>
                <div>
                  <label className="label-text">Threshold ({form.unit})</label>
                  <input
                    type="number"
                    value={form.threshold}
                    onChange={(e) => setForm({ ...form, threshold: e.target.value })}
                    className="input-field"
                  />
                </div>
              </div>

              <div>
                <label className="label-text">Endpoint / Scope</label>
                <input
                  type="text"
                  value={form.endpoint}
                  onChange={(e) => setForm({ ...form, endpoint: e.target.value })}
                  className="input-field mono-text"
                />
              </div>

              <div>
                <label className="label-text">Notification Channel</label>
                <select
                  value={form.channel}
                  onChange={(e) => setForm({ ...form, channel: e.target.value })}
                  className="input-field"
                >
                  <option>Email & Slack</option>
                  <option>Email</option>
                  <option>Slack</option>
                  <option>Webhook</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  {editingId ? 'Save Changes' : 'Create Alert'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
