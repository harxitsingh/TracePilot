import React from 'react';
import { useNavigate } from 'react-router-dom';
import { FolderPlus, Play, Info } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

/**
 * Shown to real registered users inside dashboard monitoring views before
 * Phase 3 (real projects, API keys & live monitoring ingestion) is connected.
 * Keeps mock ShopAPI data strictly isolated to Demo Mode.
 */
export default function EmptyWorkspace({
  title = 'Your workspace is ready',
  description = 'No monitored projects or API telemetry exist yet for this account. Create Your First Project will be connected in Phase 3 along with live SDK ingestion.',
  showCreateAction = true,
}) {
  const { user, loginAsDemo } = useAuth();
  const navigate = useNavigate();

  function handleExploreDemo() {
    loginAsDemo();
    navigate('/dashboard');
  }

  return (
    <div className="card-surface mx-auto max-w-2xl p-8 text-center animate-fade-in">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-[#27272A] bg-[#8B5CF6]/10 text-[#8B5CF6]">
        <FolderPlus className="h-6 w-6" />
      </div>

      <h2 className="mt-5 text-xl font-semibold text-[#FAFAFA]">{title}</h2>
      <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-[#A1A1AA]">
        {description}
      </p>

      {user && (
        <p className="mono-text mt-4 inline-block rounded-lg border border-[#27272A] bg-[#09090B] px-3 py-1.5 text-xs text-[#A1A1AA]">
          Signed in as <span className="text-[#FAFAFA]">{user.email}</span>
        </p>
      )}

      <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
        {showCreateAction && (
          <button
            type="button"
            disabled
            title="Real project creation will be implemented in Phase 3"
            className="btn-primary w-full sm:w-auto"
          >
            <FolderPlus className="h-4 w-4" />
            Create Your First Project (Phase 3)
          </button>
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
          Real accounts never display fake monitoring statistics. You can switch to Demo Mode
          anytime to preview sample telemetry from ShopAPI.
        </span>
      </div>
    </div>
  );
}
