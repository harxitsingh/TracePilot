import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  Copy,
  Check,
  Ban,
  KeyRound,
  X,
  RefreshCw,
  Loader2,
  AlertTriangle,
  ShieldAlert,
  FolderPlus,
  Terminal,
  Info,
} from 'lucide-react';
import { initialApiKeys } from '../data/mockData';
import { useAuth } from '../context/AuthContext';
import {
  fetchProjectApiKeys,
  createApiKeyApi,
  revokeApiKeyApi,
  regenerateApiKeyApi,
  getApiErrorMessage,
} from '../services/api';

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

function maskDemoKey(key) {
  return `${key.slice(0, 12)}••••••••••••${key.slice(-4)}`;
}

function generateDemoKey() {
  const chars = 'abcdef0123456789';
  let suffix = '';
  for (let i = 0; i < 24; i += 1) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `tp_live_demo_${suffix}`;
}

export default function ApiKeys() {
  const { isDemo, activeProject, projects, adjustProjectKeyCount } = useAuth();

  // Demo mode stays strictly local
  const [demoKeys, setDemoKeys] = useState(initialApiKeys);

  // Real API keys loaded from MongoDB for the currently selected project
  const [realKeys, setRealKeys] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');

  // Generate modal state
  const [createOpen, setCreateOpen] = useState(false);
  const [newKeyName, setNewKeyName] = useState('');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');

  // One-time secret reveal modal (never persisted to localStorage or logged)
  const [secretModal, setSecretModal] = useState(null); // { name, secretKey, isRegenerated }
  const [secretCopied, setSecretCopied] = useState(false);

  // Revoke / Regenerate confirmation modals
  const [revokeTarget, setRevokeTarget] = useState(null);
  const [regenTarget, setRegenTarget] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  const [banner, setBanner] = useState({ type: '', message: '' });
  const [snippetCopied, setSnippetCopied] = useState('');

  function showBanner(type, message) {
    setBanner({ type, message });
    setTimeout(() => {
      setBanner((prev) => (prev.message === message ? { type: '', message: '' } : prev));
    }, 3500);
  }

  const loadKeys = useCallback(async () => {
    if (isDemo || !activeProject?.id) {
      setRealKeys([]);
      return;
    }

    setLoading(true);
    setLoadError('');
    try {
      const data = await fetchProjectApiKeys(activeProject.id);
      setRealKeys(data?.apiKeys || []);
    } catch (err) {
      setLoadError(getApiErrorMessage(err, 'Failed to load API keys.'));
      setRealKeys([]);
    } finally {
      setLoading(false);
    }
  }, [isDemo, activeProject?.id]);

  useEffect(() => {
    loadKeys();
  }, [loadKeys]);

  // Clear one-time secret when switching projects or unmounting
  useEffect(() => {
    setSecretModal(null);
    setSecretCopied(false);
  }, [activeProject?.id]);

  async function copyText(text, setter) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Ignore clipboard failures in restricted contexts
    }
    setter(true);
    setTimeout(() => setter(false), 1800);
  }

  async function handleGenerate(e) {
    e.preventDefault();
    const trimmed = newKeyName.trim();
    if (trimmed.length < 2) {
      setCreateError('API key name must be at least 2 characters.');
      return;
    }

    if (isDemo) {
      const demoSecret = generateDemoKey();
      const newItem = {
        id: `key-${Date.now()}`,
        name: trimmed,
        project: activeProject?.name || 'ShopAPI',
        maskedKey: maskDemoKey(demoSecret),
        createdAt: new Date().toISOString().slice(0, 10),
        status: 'active',
        revokedAt: null,
      };
      setDemoKeys((prev) => [newItem, ...prev]);
      setCreateOpen(false);
      setNewKeyName('');
      setSecretModal({ name: trimmed, secretKey: demoSecret, isRegenerated: false });
      return;
    }

    if (!activeProject?.id) return;
    setCreateError('');
    setCreating(true);
    try {
      const data = await createApiKeyApi(activeProject.id, { name: trimmed });
      setRealKeys((prev) => [data.apiKey, ...prev]);
      adjustProjectKeyCount(activeProject.id, 1);
      setCreateOpen(false);
      setNewKeyName('');
      setSecretCopied(false);
      setSecretModal({
        name: data.apiKey.name,
        secretKey: data.secretKey,
        isRegenerated: false,
      });
    } catch (err) {
      setCreateError(getApiErrorMessage(err, 'Failed to generate API key.'));
    } finally {
      setCreating(false);
    }
  }

  async function handleConfirmRevoke() {
    if (!revokeTarget) return;
    if (isDemo) {
      setDemoKeys((prev) =>
        prev.map((k) =>
          k.id === revokeTarget.id
            ? { ...k, status: 'revoked', revokedAt: new Date().toISOString() }
            : k
        )
      );
      setRevokeTarget(null);
      showBanner('success', `Demo key "${revokeTarget.name}" revoked.`);
      return;
    }

    setActionLoading(true);
    try {
      const data = await revokeApiKeyApi(activeProject.id, revokeTarget.id);
      setRealKeys((prev) => prev.map((k) => (k.id === revokeTarget.id ? data.apiKey : k)));
      adjustProjectKeyCount(activeProject.id, -1);
      showBanner('success', `API key "${revokeTarget.name}" has been revoked.`);
      setRevokeTarget(null);
    } catch (err) {
      showBanner('error', getApiErrorMessage(err, 'Failed to revoke API key.'));
    } finally {
      setActionLoading(false);
    }
  }

  async function handleConfirmRegenerate() {
    if (!regenTarget) return;
    if (isDemo) {
      const newDemoSecret = generateDemoKey();
      const newItem = {
        id: `key-${Date.now()}`,
        name: regenTarget.name,
        project: activeProject?.name || 'ShopAPI',
        maskedKey: maskDemoKey(newDemoSecret),
        createdAt: new Date().toISOString().slice(0, 10),
        status: 'active',
        revokedAt: null,
      };
      setDemoKeys((prev) => [
        newItem,
        ...prev.map((k) =>
          k.id === regenTarget.id
            ? { ...k, status: 'revoked', revokedAt: new Date().toISOString() }
            : k
        ),
      ]);
      setRegenTarget(null);
      setSecretModal({ name: regenTarget.name, secretKey: newDemoSecret, isRegenerated: true });
      return;
    }

    setActionLoading(true);
    try {
      const data = await regenerateApiKeyApi(activeProject.id, regenTarget.id);
      setRealKeys((prev) => [
        data.apiKey,
        ...prev.map((k) => (k.id === regenTarget.id ? data.revokedKey : k)),
      ]);
      setRegenTarget(null);
      setSecretCopied(false);
      setSecretModal({
        name: data.apiKey.name,
        secretKey: data.secretKey,
        isRegenerated: true,
      });
      showBanner('success', 'API key regenerated. Previous key is now revoked.');
    } catch (err) {
      showBanner('error', getApiErrorMessage(err, 'Failed to regenerate API key.'));
    } finally {
      setActionLoading(false);
    }
  }

  const displayedKeys = isDemo
    ? demoKeys.map((k) => ({
        ...k,
        maskedKey: k.maskedKey || (k.key ? maskDemoKey(k.key) : 'tp_live_demo_••••••••••••'),
      }))
    : realKeys;

  const envSnippet = `# Store in your Express app's .env file (never commit to Git)
TRACEPILOT_API_KEY=tp_live_your_generated_secret_key
TRACEPILOT_PROJECT=${activeProject?.name || 'MyExpressAPI'}`;

  const sdkSnippet = `const express = require('express');
// Local package (install via: npm install ../TracePilot/sdk — not published to npm)
const tracepilot = require('@tracepilot/express');

const app = express();

const monitor = tracepilot({
  apiKey: process.env.TRACEPILOT_API_KEY,
  endpoint: process.env.TRACEPILOT_ENDPOINT || 'http://localhost:5000/api/ingest/events',
  environment: '${activeProject?.environment || 'production'}',
});

app.use(monitor);`;

  // Real user has zero projects yet
  if (!isDemo && projects.length === 0) {
    return (
      <div className="space-y-6 animate-fade-in">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#FAFAFA] sm:text-2xl">
            API Keys
          </h1>
          <p className="mt-1 text-sm text-[#A1A1AA]">
            Generate cryptographically secure keys tied to your TracePilot projects.
          </p>
        </div>

        <div className="card-surface mx-auto max-w-xl p-10 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-[#27272A] bg-[#8B5CF6]/10 text-[#8B5CF6]">
            <FolderPlus className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-lg font-semibold text-[#FAFAFA]">Create a project first</h2>
          <p className="mt-2 text-sm text-[#A1A1AA]">
            API keys belong to a specific project. Create your first project to start generating
            hashed keys.
          </p>
          <Link to="/dashboard/projects" className="btn-primary mt-6">
            <Plus className="h-4 w-4" />
            Go to Projects
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#FAFAFA] sm:text-2xl">
            API Keys
          </h1>
          <p className="mt-1 text-sm text-[#A1A1AA]">
            {isDemo ? (
              'Isolated Demo Mode keys — cannot access real backend APIs.'
            ) : (
              <>
                Manage SHA-256 hashed keys for{' '}
                <span className="font-medium text-[#FAFAFA]">{activeProject?.name}</span> (
                <span className="capitalize">{activeProject?.environment}</span>).
              </>
            )}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {!isDemo && (
            <button
              type="button"
              onClick={loadKeys}
              disabled={loading}
              className="btn-secondary"
              title="Refresh keys"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setCreateError('');
              setNewKeyName('');
              setCreateOpen(true);
            }}
            className="btn-primary"
          >
            <Plus className="h-4 w-4" />
            {isDemo ? 'Generate Demo Key' : 'Generate API Key'}
          </button>
        </div>
      </div>

      {/* Security / Demo Notice */}
      {isDemo ? (
        <div className="flex items-start gap-2.5 rounded-lg border border-[#22D3EE]/25 bg-[#22D3EE]/5 px-4 py-3 text-xs text-[#A1A1AA]">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#22D3EE]" />
          <span>
            <strong className="text-[#22D3EE]">Demo Mode:</strong> Keys generated here stay only in
            local preview state and are never saved to MongoDB.
          </span>
        </div>
      ) : (
        <div className="flex items-start gap-2.5 rounded-lg border border-[#8B5CF6]/25 bg-[#8B5CF6]/5 px-4 py-3 text-xs text-[#A1A1AA]">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#A78BFA]" />
          <span>
            Only a <strong className="text-[#FAFAFA]">SHA-256 hash</strong> of each key is stored in
            MongoDB. Complete keys are shown <strong className="text-[#FAFAFA]">once</strong> upon
            creation and cannot be retrieved afterward.
          </span>
        </div>
      )}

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

      {loadError && (
        <div className="rounded-lg border border-[#EF4444]/30 bg-[#EF4444]/10 px-4 py-3 text-xs text-[#FCA5A5]">
          {loadError}
        </div>
      )}

      {/* Keys List */}
      {!isDemo && loading ? (
        <div className="card-surface flex flex-col items-center justify-center gap-3 py-14 text-[#A1A1AA]">
          <Loader2 className="h-6 w-6 animate-spin text-[#8B5CF6]" />
          <p className="text-sm">Loading API keys...</p>
        </div>
      ) : displayedKeys.length === 0 ? (
        <div className="card-surface p-10 text-center">
          <KeyRound className="mx-auto h-8 w-8 text-[#71717A]" />
          <h2 className="mt-3 text-sm font-semibold text-[#FAFAFA]">
            No API keys for {activeProject?.name}
          </h2>
          <p className="mt-1 text-xs text-[#A1A1AA]">
            Generate your first API key to prepare your Node.js app for TracePilot integration.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {displayedKeys.map((item) => {
            const isRevoked = item.status === 'revoked';
            return (
              <div key={item.id} className="card-surface p-5">
                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <KeyRound className="h-4 w-4 text-[#8B5CF6]" />
                      <h2 className="text-sm font-semibold text-[#FAFAFA]">{item.name}</h2>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-medium uppercase ${
                          isRevoked
                            ? 'bg-[#EF4444]/15 text-[#EF4444]'
                            : 'bg-[#22C55E]/15 text-[#22C55E]'
                        }`}
                      >
                        {item.status}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#71717A]">
                      Created {formatDate(item.createdAt)}
                      {isRevoked && item.revokedAt ? ` · Revoked ${formatDate(item.revokedAt)}` : ''}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <code className="mono-text rounded-lg border border-[#27272A] bg-[#09090B] px-3 py-2 text-xs text-[#D4D4D8]">
                      {item.maskedKey}
                    </code>

                    {!isRevoked && (
                      <>
                        <button
                          type="button"
                          onClick={() => setRegenTarget(item)}
                          className="btn-secondary px-3 py-2 text-xs"
                          title="Regenerate key (revokes current key)"
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                          Regenerate
                        </button>
                        <button
                          type="button"
                          onClick={() => setRevokeTarget(item)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#EF4444]/30 bg-[#EF4444]/10 px-3 py-2 text-xs font-medium text-[#FCA5A5] hover:bg-[#EF4444]/20"
                        >
                          <Ban className="h-3.5 w-3.5" />
                          Revoke
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Project-Specific Integration Guide */}
      <section className="card-surface space-y-5 p-6">
        <div className="flex flex-col justify-between gap-2 border-b border-[#27272A] pb-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-base font-semibold text-[#FAFAFA]">
              Integration Guide — {activeProject?.name || 'Your Project'}
            </h2>
            <p className="text-xs text-[#A1A1AA]">
              How your application will connect once the TracePilot SDK launches.
            </p>
          </div>
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-[#22D3EE]/30 bg-[#22D3EE]/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-[#22D3EE]">
            Local SDK · Not on npm
          </span>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-lg border border-[#27272A] bg-[#09090B] p-4">
            <h3 className="text-sm font-semibold text-[#FAFAFA]">What is an API key?</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#A1A1AA]">
              An API key authenticates your backend server (not a browser user) to a single
              TracePilot project. Every key starts with <code className="mono-text text-[#22D3EE]">tp_live_</code>{' '}
              and is stored exclusively as a SHA-256 hash.
            </p>
          </div>
          <div className="rounded-lg border border-[#27272A] bg-[#09090B] p-4">
            <h3 className="text-sm font-semibold text-[#FAFAFA]">How to revoke a compromised key</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#A1A1AA]">
              If a key leaks into Git or logs, click <strong className="text-[#FAFAFA]">Regenerate</strong>{' '}
              to issue a replacement and invalidate the old key safely—or click{' '}
              <strong className="text-[#FAFAFA]">Revoke</strong> to disable it permanently.
            </p>
          </div>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-medium text-[#FAFAFA]">
              <Terminal className="h-3.5 w-3.5 text-[#8B5CF6]" />
              1. Store your key in an environment variable
            </span>
            <button
              type="button"
              onClick={() => copyText(envSnippet, (v) => setSnippetCopied(v ? 'env' : ''))}
              className="btn-ghost px-2 py-1 text-xs"
            >
              {snippetCopied === 'env' ? (
                <>
                  <Check className="h-3 w-3 text-[#22C55E]" /> Copied
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" /> Copy
                </>
              )}
            </button>
          </div>
          <pre className="mono-text overflow-x-auto rounded-lg border border-[#27272A] bg-[#09090B] p-3.5 text-xs leading-6 text-[#D4D4D8]">
            <code>{envSnippet}</code>
          </pre>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-medium text-[#FAFAFA]">
              2. Express.js middleware setup (install locally: npm install ../TracePilot/sdk)
            </span>
            <button
              type="button"
              onClick={() => copyText(sdkSnippet, (v) => setSnippetCopied(v ? 'sdk' : ''))}
              className="btn-ghost px-2 py-1 text-xs"
            >
              {snippetCopied === 'sdk' ? (
                <>
                  <Check className="h-3 w-3 text-[#22C55E]" /> Copied
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" /> Copy
                </>
              )}
            </button>
          </div>
          <pre className="mono-text overflow-x-auto rounded-lg border border-[#27272A] bg-[#09090B] p-3.5 text-xs leading-6 text-[#D4D4D8]">
            <code>{sdkSnippet}</code>
          </pre>
        </div>
      </section>

      {/* Generate Key Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={() => !creating && setCreateOpen(false)}
          />
          <div className="animate-fade-in relative z-10 w-full max-w-sm rounded-xl border border-[#27272A] bg-[#141417] p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#FAFAFA]">
                {isDemo ? 'Generate Demo API Key' : 'Generate API Key'}
              </h2>
              <button
                type="button"
                disabled={creating}
                onClick={() => setCreateOpen(false)}
                className="text-[#71717A] hover:text-[#FAFAFA]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleGenerate} className="mt-4 space-y-4">
              {createError && (
                <div className="rounded-lg border border-[#EF4444]/30 bg-[#EF4444]/10 px-3 py-2 text-xs text-[#FCA5A5]">
                  {createError}
                </div>
              )}
              <div>
                <label className="label-text" htmlFor="api-key-name">
                  Key Name
                </label>
                <input
                  id="api-key-name"
                  type="text"
                  value={newKeyName}
                  onChange={(e) => setNewKeyName(e.target.value)}
                  placeholder="e.g. Render Production Server"
                  className="input-field"
                  maxLength={60}
                  required
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  disabled={creating}
                  onClick={() => setCreateOpen(false)}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" disabled={creating} className="btn-primary">
                  {creating && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Generate Key
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* One-Time Secret Display Modal */}
      {secretModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/80" />
          <div className="animate-fade-in relative z-10 w-full max-w-lg rounded-xl border border-[#27272A] bg-[#141417] p-6 shadow-2xl">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#F59E0B]/30 bg-[#F59E0B]/10 text-[#F59E0B]">
                <ShieldAlert className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-[#FAFAFA]">
                  {secretModal.isRegenerated ? 'New API key generated' : 'Save your new API key'}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[#A1A1AA]">
                  Copy the secret key for{' '}
                  <span className="font-medium text-[#FAFAFA]">{secretModal.name}</span> now.{' '}
                  <strong className="text-[#FBBF24]">
                    For your security, the complete key will never be shown again after you close
                    this dialog.
                  </strong>
                </p>
              </div>
            </div>

            <div className="mt-5 flex items-center gap-2 rounded-lg border border-[#27272A] bg-[#09090B] p-3">
              <code className="mono-text min-w-0 flex-1 break-all text-xs text-[#22D3EE]">
                {secretModal.secretKey}
              </code>
              <button
                type="button"
                onClick={() => copyText(secretModal.secretKey, setSecretCopied)}
                className="btn-secondary shrink-0 px-3 py-1.5 text-xs"
              >
                {secretCopied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#22C55E]" /> Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" /> Copy
                  </>
                )}
              </button>
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setSecretModal(null);
                  setSecretCopied(false);
                }}
                className="btn-primary"
              >
                I have saved this key
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Revoke Confirmation Modal */}
      {revokeTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={() => !actionLoading && setRevokeTarget(null)}
          />
          <div className="animate-fade-in relative z-10 w-full max-w-md rounded-xl border border-[#27272A] bg-[#141417] p-6 shadow-2xl">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#EF4444]/30 bg-[#EF4444]/10 text-[#EF4444]">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-[#FAFAFA]">Revoke API key?</h2>
                <p className="mt-1.5 text-sm text-[#A1A1AA]">
                  Are you sure you want to permanently revoke{' '}
                  <span className="font-medium text-[#FAFAFA]">{revokeTarget.name}</span>? Revoked
                  keys cannot be re-enabled.
                </p>
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                disabled={actionLoading}
                onClick={() => setRevokeTarget(null)}
                className="btn-secondary"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={actionLoading}
                onClick={handleConfirmRevoke}
                className="inline-flex items-center gap-2 rounded-lg bg-[#EF4444] px-4 py-2 text-sm font-medium text-white hover:bg-[#DC2626] disabled:opacity-50"
              >
                {actionLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Revoke Key
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Regenerate Confirmation Modal */}
      {regenTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={() => !actionLoading && setRegenTarget(null)}
          />
          <div className="animate-fade-in relative z-10 w-full max-w-md rounded-xl border border-[#27272A] bg-[#141417] p-6 shadow-2xl">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#F59E0B]/30 bg-[#F59E0B]/10 text-[#F59E0B]">
                <RefreshCw className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-[#FAFAFA]">Regenerate API key?</h2>
                <p className="mt-1.5 text-sm text-[#A1A1AA]">
                  This will generate a new secret for{' '}
                  <span className="font-medium text-[#FAFAFA]">{regenTarget.name}</span> and
                  immediately invalidate the existing key.
                </p>
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                disabled={actionLoading}
                onClick={() => setRegenTarget(null)}
                className="btn-secondary"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={actionLoading}
                onClick={handleConfirmRegenerate}
                className="btn-primary"
              >
                {actionLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Regenerate Key
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
