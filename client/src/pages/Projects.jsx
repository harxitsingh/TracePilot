import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  Pencil,
  Trash2,
  Check,
  X,
  FolderKanban,
  Search,
  KeyRound,
  Loader2,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getApiErrorMessage } from '../services/api';

const emptyForm = {
  name: '',
  description: '',
  environment: 'development',
};

function formatDate(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function getEnvBadgeClass(env) {
  const normalized = String(env || '').toLowerCase();
  if (normalized === 'production') {
    return 'border-[#22C55E]/25 bg-[#22C55E]/10 text-[#22C55E]';
  }
  if (normalized === 'staging') {
    return 'border-[#F59E0B]/25 bg-[#F59E0B]/10 text-[#F59E0B]';
  }
  return 'border-[#22D3EE]/25 bg-[#22D3EE]/10 text-[#22D3EE]';
}

export default function Projects() {
  const {
    isDemo,
    projects,
    projectsLoading,
    projectsError,
    refreshProjects,
    selectedProjectId,
    setSelectedProjectId,
    addProject,
    updateProject,
    deleteProject,
  } = useAuth();

  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [banner, setBanner] = useState({ type: '', message: '' });

  function showBanner(type, message) {
    setBanner({ type, message });
    setTimeout(() => {
      setBanner((prev) => (prev.message === message ? { type: '', message: '' } : prev));
    }, 3500);
  }

  const filteredProjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.description || '').toLowerCase().includes(q) ||
        String(p.environment || '').toLowerCase().includes(q)
    );
  }, [projects, search]);

  function openCreate() {
    setEditingProject(null);
    setForm(emptyForm);
    setFormError('');
    setModalOpen(true);
  }

  function openEdit(proj) {
    setEditingProject(proj);
    setForm({
      name: proj.name || '',
      description: proj.description || '',
      environment: String(proj.environment || 'development').toLowerCase(),
    });
    setFormError('');
    setModalOpen(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    const trimmedName = form.name.trim();
    if (trimmedName.length < 2) {
      setFormError('Project name must be at least 2 characters.');
      return;
    }
    if (form.description.trim().length > 300) {
      setFormError('Description cannot exceed 300 characters.');
      return;
    }

    setFormError('');
    setSaving(true);
    try {
      const payload = {
        name: trimmedName,
        description: form.description.trim(),
        environment: form.environment,
      };

      if (editingProject) {
        await updateProject(editingProject.id, payload);
        showBanner('success', `Project "${trimmedName}" updated.`);
      } else {
        await addProject(payload);
        showBanner('success', `Project "${trimmedName}" created.`);
      }
      setModalOpen(false);
    } catch (err) {
      setFormError(getApiErrorMessage(err, 'Could not save project. Please try again.'));
    } finally {
      setSaving(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteProject(deleteTarget.id);
      showBanner('success', `Project "${deleteTarget.name}" and its API keys were deleted.`);
      setDeleteTarget(null);
    } catch (err) {
      showBanner('error', getApiErrorMessage(err, 'Failed to delete project.'));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#FAFAFA] sm:text-2xl">
            Projects
          </h1>
          <p className="mt-1 text-sm text-[#A1A1AA]">
            {isDemo
              ? 'Demo workspace projects stored locally in your browser (ShopAPI).'
              : 'Create, organize, and manage your monitored Node.js projects in MongoDB Atlas.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {!isDemo && (
            <button
              type="button"
              onClick={refreshProjects}
              disabled={projectsLoading}
              className="btn-secondary"
              title="Refresh projects"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${projectsLoading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          )}
          <button type="button" onClick={openCreate} className="btn-primary">
            <Plus className="h-4 w-4" />
            New Project
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
      {banner.message && (
        <div
          className={`flex items-center justify-between gap-3 rounded-lg border px-4 py-2.5 text-xs ${
            banner.type === 'error'
              ? 'border-[#EF4444]/30 bg-[#EF4444]/10 text-[#FCA5A5]'
              : 'border-[#22C55E]/30 bg-[#22C55E]/10 text-[#86EFAC]'
          }`}
        >
          <span>{banner.message}</span>
          <button
            type="button"
            onClick={() => setBanner({ type: '', message: '' })}
            className="opacity-70 hover:opacity-100"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Backend Load Error */}
      {!isDemo && projectsError && (
        <div className="rounded-lg border border-[#EF4444]/30 bg-[#EF4444]/10 px-4 py-3 text-xs text-[#FCA5A5]">
          {projectsError}
        </div>
      )}

      {/* Search Bar */}
      {projects.length > 0 && (
        <div className="card-surface flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#71717A]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, description, or environment..."
              className="input-field pl-9"
            />
          </div>
          <span className="mono-text text-xs text-[#71717A]">
            {filteredProjects.length} of {projects.length} project
            {projects.length === 1 ? '' : 's'}
          </span>
        </div>
      )}

      {/* Loading State */}
      {!isDemo && projectsLoading && projects.length === 0 ? (
        <div className="card-surface flex flex-col items-center justify-center gap-3 py-16 text-[#A1A1AA]">
          <Loader2 className="h-6 w-6 animate-spin text-[#8B5CF6]" />
          <p className="text-sm">Loading your projects...</p>
        </div>
      ) : projects.length === 0 ? (
        /* Empty State */
        <div className="card-surface mx-auto max-w-xl p-10 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-[#27272A] bg-[#8B5CF6]/10 text-[#8B5CF6]">
            <FolderKanban className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-lg font-semibold text-[#FAFAFA]">No projects yet</h2>
          <p className="mt-2 text-sm text-[#A1A1AA]">
            Create your first project to generate secure API keys and prepare your Express.js app
            for monitoring.
          </p>
          <button type="button" onClick={openCreate} className="btn-primary mt-6">
            <Plus className="h-4 w-4" />
            Create Your First Project
          </button>
        </div>
      ) : filteredProjects.length === 0 ? (
        <div className="card-surface p-10 text-center text-sm text-[#71717A]">
          No projects match &ldquo;{search}&rdquo;.
        </div>
      ) : (
        /* Project Cards Grid */
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredProjects.map((proj) => {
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
                    <div className="flex min-w-0 items-center gap-2.5">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#27272A] bg-[#8B5CF6]/10 text-[#8B5CF6]">
                        <FolderKanban className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <h2 className="truncate text-sm font-semibold text-[#FAFAFA]">
                          {proj.name}
                        </h2>
                        <span
                          className={`mono-text mt-1 inline-flex rounded border px-1.5 py-0.5 text-[10px] font-medium capitalize ${getEnvBadgeClass(
                            proj.environment
                          )}`}
                        >
                          {proj.environment}
                        </span>
                      </div>
                    </div>

                    {isActive && (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#22C55E]/10 px-2 py-0.5 text-[10px] font-medium text-[#22C55E]">
                        <Check className="h-3 w-3" /> Active
                      </span>
                    )}
                  </div>

                  <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-[#A1A1AA]">
                    {proj.description || 'No description provided.'}
                  </p>

                  {isDemo ? (
                    <div className="mt-4 grid grid-cols-3 gap-2 rounded-lg border border-[#27272A] bg-[#09090B] p-2.5 text-center">
                      <div>
                        <p className="text-[10px] text-[#71717A]">Requests</p>
                        <p className="mono-text text-xs font-medium text-[#FAFAFA]">
                          {(proj.requests24h || 0).toLocaleString()}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-[#71717A]">Avg Time</p>
                        <p className="mono-text text-xs font-medium text-[#22D3EE]">
                          {proj.avgLatency || 0}ms
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-[#71717A]">Error %</p>
                        <p className="mono-text text-xs font-medium text-[#FAFAFA]">
                          {proj.errorRate || 0}%
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-4 grid grid-cols-2 gap-2 rounded-lg border border-[#27272A] bg-[#09090B] p-2.5 text-center">
                      <div>
                        <p className="text-[10px] text-[#71717A]">Active API Keys</p>
                        <p className="mono-text text-xs font-medium text-[#22D3EE]">
                          {proj.activeKeyCount ?? 0}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-[#71717A]">Created</p>
                        <p className="mono-text text-xs font-medium text-[#FAFAFA]">
                          {formatDate(proj.createdAt)}
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[#27272A] pt-3">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setSelectedProjectId(proj.id)}
                      disabled={isActive}
                      className={
                        isActive
                          ? 'text-xs text-[#22C55E]'
                          : 'text-xs font-medium text-[#8B5CF6] hover:text-[#A78BFA]'
                      }
                    >
                      {isActive ? 'Selected' : 'Select'}
                    </button>
                    <Link
                      to="/dashboard/api-keys"
                      onClick={() => setSelectedProjectId(proj.id)}
                      className="inline-flex items-center gap-1 text-xs text-[#A1A1AA] hover:text-[#FAFAFA]"
                    >
                      <KeyRound className="h-3 w-3" />
                      Keys
                    </Link>
                  </div>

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
                      disabled={isDemo && projects.length <= 1}
                      onClick={() => setDeleteTarget(proj)}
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
      )}

      {/* Create / Edit Project Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={() => !saving && setModalOpen(false)}
          />
          <div className="animate-fade-in relative z-10 w-full max-w-md rounded-xl border border-[#27272A] bg-[#141417] p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#FAFAFA]">
                {editingProject ? 'Edit Project' : 'Create Project'}
              </h2>
              <button
                type="button"
                disabled={saving}
                onClick={() => setModalOpen(false)}
                className="text-[#71717A] hover:text-[#FAFAFA]"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-5 space-y-4">
              {formError && (
                <div className="rounded-lg border border-[#EF4444]/30 bg-[#EF4444]/10 px-3 py-2 text-xs text-[#FCA5A5]">
                  {formError}
                </div>
              )}

              <div>
                <label className="label-text" htmlFor="project-name">
                  Project Name
                </label>
                <input
                  id="project-name"
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. BookingHub API"
                  className="input-field"
                  maxLength={80}
                  required
                />
              </div>

              <div>
                <label className="label-text" htmlFor="project-env">
                  Environment
                </label>
                <select
                  id="project-env"
                  value={form.environment}
                  onChange={(e) => setForm({ ...form, environment: e.target.value })}
                  className="input-field"
                >
                  <option value="development">Development</option>
                  <option value="staging">Staging</option>
                  <option value="production">Production</option>
                </select>
              </div>

              <div>
                <label className="label-text" htmlFor="project-desc">
                  Description (optional)
                </label>
                <textarea
                  id="project-desc"
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="What does this Node.js / Express service handle?"
                  className="input-field"
                  maxLength={300}
                />
                <p className="mt-1 text-right text-[11px] text-[#71717A]">
                  {form.description.length}/300
                </p>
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
                  {editingProject ? 'Save Changes' : 'Create Project'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={() => !deleting && setDeleteTarget(null)}
          />
          <div className="animate-fade-in relative z-10 w-full max-w-md rounded-xl border border-[#27272A] bg-[#141417] p-6 shadow-2xl">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#EF4444]/30 bg-[#EF4444]/10 text-[#EF4444]">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-[#FAFAFA]">Delete project?</h2>
                <p className="mt-1.5 text-sm leading-relaxed text-[#A1A1AA]">
                  Deleting <span className="font-medium text-[#FAFAFA]">{deleteTarget.name}</span>{' '}
                  {isDemo
                    ? 'will remove it from your local demo workspace.'
                    : 'will permanently remove the project and revoke/delete all of its associated API keys.'}
                </p>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="btn-secondary"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#EF4444] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#DC2626] disabled:opacity-50"
              >
                {deleting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Delete Project
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
