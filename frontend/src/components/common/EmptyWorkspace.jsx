import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FolderPlus, KeyRound, Play, Info } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

/**
 * Shown to real registered users inside monitoring views when no projects
 * or ingested telemetry exist yet. Keeps mock ShopAPI data isolated to Demo Mode.
 */
export default function EmptyWorkspace({
  title,
  description,
  hasProjects = false,
  projectName = '',
}) {
  const { user, loginAsDemo } = useAuth();
  const navigate = useNavigate();

  function handleExploreDemo() {
    loginAsDemo();
    navigate('/dashboard');
  }

  const resolvedTitle =
    title ||
    (hasProjects ? 'No monitoring data yet' : `Welcome, ${user?.name || 'Developer'}`);

  const resolvedDescription =
    description ||
    (hasProjects
      ? 'No monitoring data yet. Connect your application to get started.'
      : 'Create your first project to organize environments and generate secure API keys for your Node.js applications.');

  return (
    <div className="card-surface mx-auto max-w-2xl p-8 text-center animate-fade-in">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-border bg-primary/10 text-primary-text">
        {hasProjects ? <KeyRound className="h-6 w-6" /> : <FolderPlus className="h-6 w-6" />}
      </div>

      <h2 className="mt-5 text-xl font-semibold text-text">{resolvedTitle}</h2>
      <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-text-muted">
        {resolvedDescription}
      </p>

      {hasProjects && projectName && (
        <p className="mono-text mt-4 inline-block rounded-lg border border-border bg-surface-inset px-3 py-1.5 text-xs text-text-muted">
          Active project: <span className="font-medium text-text">{projectName}</span>
        </p>
      )}

      {!hasProjects && user && (
        <p className="mono-text mt-4 inline-block rounded-lg border border-border bg-surface-inset px-3 py-1.5 text-xs text-text-muted">
          Signed in as <span className="font-medium text-text">{user.email}</span>
        </p>
      )}

      <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
        {hasProjects ? (
          <Link to="/dashboard/api-keys" className="btn-primary w-full sm:w-auto">
            <KeyRound className="h-4 w-4" />
            Manage API Keys &amp; Setup Guide
          </Link>
        ) : (
          <Link to="/dashboard/projects" className="btn-primary w-full sm:w-auto">
            <FolderPlus className="h-4 w-4" />
            Create Your First Project
          </Link>
        )}
        <button
          type="button"
          onClick={handleExploreDemo}
          className="btn-secondary w-full sm:w-auto"
        >
          <Play className="h-3.5 w-3.5 text-secondary-text" />
          Explore Demo Workspace
        </button>
      </div>

      <div className="mx-auto mt-6 flex max-w-md items-start gap-2 rounded-lg border border-border bg-surface-inset px-3.5 py-2.5 text-left text-xs text-text-subtle">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-secondary-text" />
        <span>
          Real projects never display fabricated monitoring statistics. Connect your Express app
          using the local <code className="mono-text text-text">@tracepilot/express</code> SDK to stream live telemetry.
        </span>
      </div>
    </div>
  );
}
