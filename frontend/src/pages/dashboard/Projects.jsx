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
  RefreshCw,
} from 'lucide-react';
import AccessibleModal from '../../components/modals/AccessibleModal';
import ConfirmModal from '../../components/modals/ConfirmModal';
import SemanticBadge from '../../components/common/StatusBadge';
import ErrorState from '../../components/common/ErrorState';
import { KpiGridSkeleton } from '../../components/common/Skeleton';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getApiErrorMessage } from '../../services/api';
import { formatDate } from '../../utils/formatters';

const emptyForm = {
  name: '',
  description: '',
  environment: 'development',
};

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
  const { showToast } = useToast();

  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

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
        showToast({ type: 'success', message: `Project "${trimmedName}" updated.` });
      } else {
        await addProject(payload);
        showToast({ type: 'success', message: `Project "${trimmedName}" created.` });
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
    setDeleteError('');
    try {
      await deleteProject(deleteTarget.id);
      showToast({
        type: 'success',
        message: `Project "${deleteTarget.name}" and its API keys were deleted.`,
      });
      setDeleteTarget(null);
    } catch (err) {
      setDeleteError(getApiErrorMessage(err, 'Failed to delete project.'));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-text sm:text-2xl">Projects</h1>
          <p className="mt-1 text-sm text-text-muted">
            {isDemo
              ? 'Demo workspace projects stored locally in your browser (sample mock data).'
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

      {!isDemo && projectsError && (
        <ErrorState
          message={projectsError}
          onRetry={refreshProjects}
          retrying={projectsLoading}
        />
      )}

      {projects.length > 0 && (
        <div className="card-surface flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-subtle" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, description, or environment..."
              aria-label="Search projects"
              className="input-field pl-9 pr-8"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Clear project search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-text-subtle hover:text-text"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <span className="mono-text tabular-nums-metric text-xs text-text-subtle">
            {filteredProjects.length} of {projects.length} project
            {projects.length === 1 ? '' : 's'}
          </span>
        </div>
      )}

      {!isDemo && projectsLoading && projects.length === 0 ? (
        <KpiGridSkeleton count={3} colsClass="md:grid-cols-2 xl:grid-cols-3" />
      ) : projects.length === 0 ? (
        <div className="card-surface mx-auto max-w-xl p-10 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-border bg-primary/10 text-primary-text">
            <FolderKanban className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-lg font-semibold text-text">No projects yet</h2>
          <p className="mt-2 text-sm text-text-muted">
            Create your first project to generate secure API keys and prepare your Express.js app
            for monitoring.
          </p>
          <button type="button" onClick={openCreate} className="btn-primary mt-6">
            <Plus className="h-4 w-4" />
            Create Your First Project
          </button>
        </div>
      ) : filteredProjects.length === 0 ? (
        <div className="card-surface p-10 text-center text-sm text-text-subtle">
          No projects match &ldquo;{search}&rdquo;.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredProjects.map((proj) => {
            const isActive = proj.id === selectedProjectId;
            return (
              <div
                key={proj.id}
                className={`card-surface flex flex-col justify-between p-5 transition-colors ${
                  isActive ? 'border-primary/60' : 'hover:border-border-strong'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-primary/10 text-primary-text">
                        <FolderKanban className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <h2 className="truncate text-sm font-semibold text-text">{proj.name}</h2>
                        <div className="mt-1">
                          <SemanticBadge status={proj.environment} className="mono-text text-[10px]" />
                        </div>
                      </div>
                    </div>

                    {isActive && (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-success/10 px-2 py-0.5 text-[10px] font-medium text-success-text">
                        <Check className="h-3 w-3" /> Active
                      </span>
                    )}
                  </div>

                  <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-text-muted">
                    {proj.description || 'No description provided.'}
                  </p>

                  {isDemo ? (
                    <div className="mt-4 grid grid-cols-3 gap-2 rounded-lg border border-border bg-surface-inset p-2.5 text-center">
                      <div>
                        <p className="text-[10px] text-text-subtle">Requests</p>
                        <p className="mono-text tabular-nums-metric text-xs font-medium text-text">
                          {(proj.requests24h || 0).toLocaleString()}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-text-subtle">Avg Time</p>
                        <p className="mono-text tabular-nums-metric text-xs font-medium text-secondary-text">
                          {proj.avgLatency || 0}ms
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-text-subtle">Error %</p>
                        <p className="mono-text tabular-nums-metric text-xs font-medium text-text">
                          {proj.errorRate || 0}%
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-4 grid grid-cols-2 gap-2 rounded-lg border border-border bg-surface-inset p-2.5 text-center">
                      <div>
                        <p className="text-[10px] text-text-subtle">Active API Keys</p>
                        <p className="mono-text tabular-nums-metric text-xs font-medium text-secondary-text">
                          {proj.activeKeyCount ?? 0}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-text-subtle">Created</p>
                        <p className="mono-text text-xs font-medium text-text">
                          {formatDate(proj.createdAt)}
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setSelectedProjectId(proj.id)}
                      disabled={isActive}
                      className={
                        isActive
                          ? 'text-xs font-medium text-success-text'
                          : 'text-xs font-medium text-primary-text hover:underline'
                      }
                    >
                      {isActive ? 'Selected' : 'Select'}
                    </button>
                    <Link
                      to="/dashboard/api-keys"
                      onClick={() => setSelectedProjectId(proj.id)}
                      className="inline-flex items-center gap-1 text-xs text-text-muted hover:text-text"
                    >
                      <KeyRound className="h-3 w-3" />
                      Keys
                    </Link>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(proj)}
                      className="rounded-md p-1.5 text-text-muted transition-colors hover:bg-surface-hover hover:text-text"
                      title="Edit project"
                      aria-label={`Edit project ${proj.name}`}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={isDemo && projects.length <= 1}
                      onClick={() => {
                        setDeleteError('');
                        setDeleteTarget(proj);
                      }}
                      className="rounded-md p-1.5 text-text-muted transition-colors hover:bg-danger/10 hover:text-danger-text disabled:opacity-40"
                      title="Delete project"
                      aria-label={`Delete project ${proj.name}`}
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

      <AccessibleModal
        open={modalOpen}
        onClose={saving ? undefined : () => setModalOpen(false)}
        labelledBy="project-modal-title"
        closeOnBackdrop={!saving}
        closeOnEscape={!saving}
      >
        <div className="flex items-center justify-between">
          <h2 id="project-modal-title" className="text-base font-semibold text-text">
            {editingProject ? 'Edit Project' : 'Create Project'}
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
            <p className="mt-1 text-right text-[11px] text-text-subtle">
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
      </AccessibleModal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete project?"
        description={
          deleteTarget ? (
            <>
              Deleting <span className="font-medium text-text">{deleteTarget.name}</span>{' '}
              {isDemo
                ? 'will remove it from your local demo workspace.'
                : 'will permanently remove the project and revoke/delete all of its associated API keys and telemetry.'}
            </>
          ) : null
        }
        confirmLabel="Delete Project"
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
