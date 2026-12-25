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
    (hasProjects
      ? 'No monitoring data yet'
      : `Welcome, ${user?.name || 'Developer'}`);

  const resolvedDescription =
    description ||
    (hasProjects
      ? 'No monitoring data yet. Connect your application to get started.'
      : 'Create your first project to organize environments and generate secure API keys for your Node.js applications.');

  return (
    <div className="card-surface mx-auto max-w-2xl p-8 text-center animate-fade-in">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-[#27272A] bg-[#8B5CF6]/10 text-[#8B5CF6]">
        {hasProjects ? <KeyRound className="h-6 w-6" /> : <FolderPlus className="h-6 w-6" />}
      </div>

      <h2 className="mt-5 text-xl font-semibold text-[#FAFAFA]">{resolvedTitle}</h2>
      <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-[#A1A1AA]">
        {resolvedDescription}
      </p>

      {hasProjects && projectName && (
        <p className="mono-text mt-4 inline-block rounded-lg border border-[#27272A] bg-[#09090B] px-3 py-1.5 text-xs text-[#A1A1AA]">
          Active project: <span className="text-[#FAFAFA]">{projectName}</span>
        </p>
      )}

      {!hasProjects && user && (
        <p className="mono-text mt-4 inline-block rounded-lg border border-[#27272A] bg-[#09090B] px-3 py-1.5 text-xs text-[#A1A1AA]">
          Signed in as <span className="text-[#FAFAFA]">{user.email}</span>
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
          <Play className="h-3.5 w-3.5 text-[#22D3EE]" />
          Explore Demo Workspace
        </button>
      </div>

      <div className="mx-auto mt-6 flex max-w-md items-start gap-2 rounded-lg border border-[#27272A] bg-[#09090B] px-3.5 py-2.5 text-left text-xs text-[#71717A]">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#22D3EE]" />
        <span>
          Real projects never display fabricated monitoring statistics. Connect your Express app
          using the local <code className="mono-text text-[#FAFAFA]">@tracepilot/express</code> SDK to stream live telemetry.
        </span>
      </div>
    </div>
  );
}
