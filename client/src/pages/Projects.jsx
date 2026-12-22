import React, { useState } from 'react';
import { Plus, Pencil, Trash2, Check, X, FolderKanban } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const emptyForm = {
  name: '',
  environment: 'Production',
  runtime: 'Node.js 20.11 · Express 4.19',
  region: 'ap-south-1',
  baseUrl: 'https://api.example.dev',
  description: '',
};

export default function Projects() {
  const {
    projects,
    selectedProjectId,
    setSelectedProjectId,
    addProject,
    updateProject,
    deleteProject,
  } = useAuth();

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

  function openEdit(proj) {
    setEditingId(proj.id);
    setForm({
      name: proj.name,
      environment: proj.environment,
      runtime: proj.runtime,
      region: proj.region,
      baseUrl: proj.baseUrl,
      description: proj.description,
    });
    setError('');
    setModalOpen(true);
  }

  function handleSave(e) {
    e.preventDefault();
    if (!form.name.trim()) {
      setError('Project name is required.');
      return;
    }

    if (editingId) {
      updateProject(editingId, form);
    } else {
      const created = addProject(form);
      setSelectedProjectId(created.id);
    }
    setModalOpen(false);
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#FAFAFA] sm:text-2xl">
            Projects
          </h1>
          <p className="mt-1 text-sm text-[#A1A1AA]">
            Create, edit, delete, and switch between monitored Node.js services (stored locally).
          </p>
        </div>
        <button type="button" onClick={openCreate} className="btn-primary">
          <Plus className="h-4 w-4" />
          New Project
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {projects.map((proj) => {
          const isActive = proj.id === selectedProjectId;
          return (
            <div
              key={proj.id}
              className={`card-surface flex flex-col justify-between p-5 transition-colors ${
                isActive ? 'border-[#8B5CF6]/60' : 'hover:border-[#3F3F46]'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#27272A] bg-[#8B5CF6]/10 text-[#8B5CF6]">
                      <FolderKanban className="h-4 w-4" />
                    </div>
                    <div>
                      <h2 className="text-sm font-semibold text-[#FAFAFA]">{proj.name}</h2>
                      <span className="mono-text text-[11px] text-[#71717A]">
                        {proj.environment} · {proj.region}
                      </span>
                    </div>
                  </div>
                  {isActive && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#22C55E]/10 px-2 py-0.5 text-[10px] font-medium text-[#22C55E]">
                      <Check className="h-3 w-3" /> Active
                    </span>
                  )}
                </div>

                <p className="mt-3 text-xs leading-relaxed text-[#A1A1AA]">
                  {proj.description || 'No description provided.'}
                </p>

                <div className="mt-4 grid grid-cols-3 gap-2 rounded-lg border border-[#27272A] bg-[#09090B] p-2.5 text-center">
                  <div>
                    <p className="text-[10px] text-[#71717A]">Requests</p>
                    <p className="mono-text text-xs font-medium text-[#FAFAFA]">
                      {proj.requests24h.toLocaleString()}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] text-[#71717A]">Avg Time</p>
                    <p className="mono-text text-xs font-medium text-[#22D3EE]">
                      {proj.avgLatency}ms
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] text-[#71717A]">Error %</p>
                    <p className="mono-text text-xs font-medium text-[#FAFAFA]">
                      {proj.errorRate}%
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-[#27272A] pt-3">
                <button
                  type="button"
                  onClick={() => setSelectedProjectId(proj.id)}
                  disabled={isActive}
                  className={isActive ? 'text-xs text-[#22C55E]' : 'text-xs font-medium text-[#8B5CF6] hover:text-[#A78BFA]'}
                >
                  {isActive ? 'Currently selected' : 'Switch to project'}
                </button>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openEdit(proj)}
                    className="rounded-md p-1.5 text-[#A1A1AA] hover:bg-[#1B1B1F] hover:text-[#FAFAFA]"
                    title="Edit project"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={projects.length <= 1}
                    onClick={() => deleteProject(proj.id)}
                    className="rounded-md p-1.5 text-[#A1A1AA] hover:bg-[#EF4444]/10 hover:text-[#EF4444] disabled:opacity-40"
                    title="Delete project"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/70" onClick={() => setModalOpen(false)} />
          <div className="animate-fade-in relative z-10 w-full max-w-md rounded-xl border border-[#27272A] bg-[#141417] p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#FAFAFA]">
                {editingId ? 'Edit Project' : 'Create Project'}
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
                <label className="label-text">Project Name</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. BookingHub API"
                  className="input-field"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label-text">Environment</label>
                  <select
                    value={form.environment}
                    onChange={(e) => setForm({ ...form, environment: e.target.value })}
                    className="input-field"
                  >
                    <option>Production</option>
                    <option>Staging</option>
                    <option>Development</option>
                  </select>
                </div>
                <div>
                  <label className="label-text">Region</label>
                  <input
                    type="text"
                    value={form.region}
                    onChange={(e) => setForm({ ...form, region: e.target.value })}
                    className="input-field mono-text"
                  />
                </div>
              </div>

              <div>
                <label className="label-text">Base URL</label>
                <input
                  type="text"
                  value={form.baseUrl}
                  onChange={(e) => setForm({ ...form, baseUrl: e.target.value })}
                  className="input-field mono-text"
                />
              </div>

              <div>
                <label className="label-text">Description</label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="What does this backend service handle?"
                  className="input-field"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  {editingId ? 'Save Changes' : 'Create Project'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
