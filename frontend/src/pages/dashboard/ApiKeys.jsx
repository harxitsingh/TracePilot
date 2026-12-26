import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import AccessibleModal from '../../components/modals/AccessibleModal';
import ConfirmModal from '../../components/modals/ConfirmModal';
import ErrorState from '../../components/common/ErrorState';
import { TableSkeleton } from '../../components/common/Skeleton';
import {
  Plus,
  Copy,
  Check,
  Ban,
  KeyRound,
  X,
  RefreshCw,
  Loader2,
  ShieldAlert,
  FolderPlus,
  Terminal,
  Info,
} from 'lucide-react';
import { initialApiKeys } from '../../data/mockData';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  fetchProjectApiKeys,
  createApiKeyApi,
  revokeApiKeyApi,
  regenerateApiKeyApi,
  getApiErrorMessage,
} from '../../services/api';
import { formatDate } from '../../utils/formatters';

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
  const { showToast } = useToast();

  const [demoKeys, setDemoKeys] = useState(initialApiKeys);
  const [realKeys, setRealKeys] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');

  const [createOpen, setCreateOpen] = useState(false);
  const [newKeyName, setNewKeyName] = useState('');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');

  const [secretModal, setSecretModal] = useState(null);
  const [secretCopied, setSecretCopied] = useState(false);

  const [revokeTarget, setRevokeTarget] = useState(null);
  const [regenTarget, setRegenTarget] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState('');

  const [snippetCopied, setSnippetCopied] = useState('');
  const copyTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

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

  // Clear one-time secret when switching projects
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
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setter(false), 1800);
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
      showToast({ type: 'success', message: `Demo key "${revokeTarget.name}" revoked.` });
      setRevokeTarget(null);
      return;
    }

    setActionLoading(true);
    setActionError('');
    try {
      const data = await revokeApiKeyApi(activeProject.id, revokeTarget.id);
      setRealKeys((prev) => prev.map((k) => (k.id === revokeTarget.id ? data.apiKey : k)));
      adjustProjectKeyCount(activeProject.id, -1);
      showToast({ type: 'success', message: `API key "${revokeTarget.name}" has been revoked.` });
      setRevokeTarget(null);
    } catch (err) {
      setActionError(getApiErrorMessage(err, 'Failed to revoke API key.'));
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
    setActionError('');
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
      showToast({
        type: 'success',
        message: 'API key regenerated. Previous key is now revoked.',
      });
    } catch (err) {
      setActionError(getApiErrorMessage(err, 'Failed to regenerate API key.'));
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

  if (!isDemo && projects.length === 0) {
    return (
      <div className="space-y-6 animate-fade-in">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-text sm:text-2xl">API Keys</h1>
          <p className="mt-1 text-sm text-text-muted">
            Generate cryptographically secure keys tied to your TracePilot projects.
          </p>
        </div>

        <div className="card-surface mx-auto max-w-xl p-10 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-border bg-primary/10 text-primary-text">
            <FolderPlus className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-lg font-semibold text-text">Create a project first</h2>
          <p className="mt-2 text-sm text-text-muted">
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
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-text sm:text-2xl">API Keys</h1>
          <p className="mt-1 text-sm text-text-muted">
            {isDemo ? (
              'Isolated Demo Mode keys — cannot access real backend APIs.'
            ) : (
              <>
                Manage SHA-256 hashed keys for{' '}
                <span className="font-medium text-text">{activeProject?.name}</span> (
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

      {isDemo ? (
        <div className="flex items-start gap-2.5 rounded-lg border border-secondary/30 bg-secondary/10 px-4 py-3 text-xs text-text-muted">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-secondary-text" />
          <span>
            <strong className="text-secondary-text">Demo Mode:</strong> Keys generated here stay only
            in local preview state and are never saved to MongoDB.
          </span>
        </div>
      ) : (
        <div className="flex items-start gap-2.5 rounded-lg border border-primary/30 bg-primary/10 px-4 py-3 text-xs text-text-muted">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary-text" />
          <span>
            Only a <strong className="text-text">SHA-256 hash</strong> of each key is stored in
            MongoDB. Complete keys are shown <strong className="text-text">once</strong> upon
            creation and cannot be retrieved afterward.
          </span>
        </div>
      )}

      {loadError && <ErrorState message={loadError} onRetry={loadKeys} retrying={loading} />}

      {!isDemo && loading ? (
        <TableSkeleton rows={3} cols={3} />
      ) : displayedKeys.length === 0 ? (
        <div className="card-surface p-10 text-center">
          <KeyRound className="mx-auto h-8 w-8 text-text-subtle" />
          <h2 className="mt-3 text-sm font-semibold text-text">
            No API keys for {activeProject?.name}
          </h2>
          <p className="mt-1 text-xs text-text-muted">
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
                      <KeyRound className="h-4 w-4 text-primary-text" />
                      <h2 className="text-sm font-semibold text-text">{item.name}</h2>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                          isRevoked
                            ? 'bg-danger/15 text-danger-text'
                            : 'bg-success/15 text-success-text'
                        }`}
                      >
                        {item.status}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-text-subtle">
                      Created {formatDate(item.createdAt)}
                      {isRevoked && item.revokedAt ? ` · Revoked ${formatDate(item.revokedAt)}` : ''}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <code className="mono-text rounded-lg border border-border bg-surface-inset px-3 py-2 text-xs text-code">
                      {item.maskedKey}
                    </code>

                    {!isRevoked && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setActionError('');
                            setRegenTarget(item);
                          }}
                          className="btn-secondary px-3 py-2 text-xs"
                          title="Regenerate key (revokes current key)"
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                          Regenerate
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setActionError('');
                            setRevokeTarget(item);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-xs font-medium text-danger-text transition-colors hover:bg-danger/20"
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

      {/* Integration Guide */}
      <section className="card-surface space-y-5 p-6">
        <div className="flex flex-col justify-between gap-2 border-b border-border pb-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-base font-semibold text-text">
              Integration Guide — {activeProject?.name || 'Your Project'}
            </h2>
            <p className="text-xs text-text-muted">
              Connect your Express.js application using the local @tracepilot/express SDK.
            </p>
          </div>
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-secondary/30 bg-secondary/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-secondary-text">
            Local SDK · Not on npm
          </span>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-lg border border-border bg-surface-inset p-4">
            <h3 className="text-sm font-semibold text-text">What is an API key?</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-text-muted">
              An API key authenticates your backend server (not a browser user) to a single
              TracePilot project. Every key starts with{' '}
              <code className="mono-text text-secondary-text">tp_live_</code> and is stored
              exclusively as a SHA-256 hash.
            </p>
          </div>
          <div className="rounded-lg border border-border bg-surface-inset p-4">
            <h3 className="text-sm font-semibold text-text">How to revoke a compromised key</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-text-muted">
              If a key leaks into Git or logs, click <strong className="text-text">Regenerate</strong>{' '}
              to issue a replacement and invalidate the old key safely—or click{' '}
              <strong className="text-text">Revoke</strong> to disable it permanently.
            </p>
          </div>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-medium text-text">
              <Terminal className="h-3.5 w-3.5 text-primary-text" />
              1. Store your key in an environment variable
            </span>
            <button
              type="button"
              onClick={() => copyText(envSnippet, (v) => setSnippetCopied(v ? 'env' : ''))}
              className="btn-ghost px-2 py-1 text-xs"
            >
              {snippetCopied === 'env' ? (
                <>
                  <Check className="h-3 w-3 text-success-text" /> Copied
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" /> Copy
                </>
              )}
            </button>
          </div>
          <pre className="mono-text overflow-x-auto rounded-lg border border-border bg-surface-inset p-3.5 text-xs leading-6 text-code">
            <code>{envSnippet}</code>
          </pre>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-medium text-text">
              2. Express.js middleware setup (install locally: npm install ../TracePilot/sdk)
            </span>
            <button
              type="button"
              onClick={() => copyText(sdkSnippet, (v) => setSnippetCopied(v ? 'sdk' : ''))}
              className="btn-ghost px-2 py-1 text-xs"
            >
              {snippetCopied === 'sdk' ? (
                <>
                  <Check className="h-3 w-3 text-success-text" /> Copied
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" /> Copy
                </>
              )}
            </button>
          </div>
          <pre className="mono-text overflow-x-auto rounded-lg border border-border bg-surface-inset p-3.5 text-xs leading-6 text-code">
            <code>{sdkSnippet}</code>
          </pre>
        </div>
      </section>

      <AccessibleModal
        open={createOpen}
        onClose={creating ? undefined : () => setCreateOpen(false)}
        labelledBy="apikey-create-title"
        maxWidth="max-w-sm"
        closeOnBackdrop={!creating}
        closeOnEscape={!creating}
      >
        <div className="flex items-center justify-between">
          <h2 id="apikey-create-title" className="text-base font-semibold text-text">
            {isDemo ? 'Generate Demo API Key' : 'Generate API Key'}
          </h2>
          <button
            type="button"
            disabled={creating}
            onClick={() => setCreateOpen(false)}
            className="rounded p-1 text-text-subtle hover:bg-surface-hover hover:text-text"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <form onSubmit={handleGenerate} className="mt-4 space-y-4" noValidate>
          {createError && (
            <div
              role="alert"
              className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-danger-text"
            >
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
      </AccessibleModal>

      <AccessibleModal
        open={Boolean(secretModal)}
        onClose={() => {
          setSecretModal(null);
          setSecretCopied(false);
        }}
        labelledBy="apikey-secret-title"
        maxWidth="max-w-lg"
        backdropClass="bg-black/75 backdrop-blur-[2px]"
        closeOnBackdrop={false}
        closeOnEscape={false}
      >
        {secretModal && (
          <>
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-warning/30 bg-warning/10 text-warning-text">
                <ShieldAlert className="h-5 w-5" />
              </div>
              <div>
                <h2 id="apikey-secret-title" className="text-base font-semibold text-text">
                  {secretModal.isRegenerated ? 'New API key generated' : 'Save your new API key'}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-text-muted">
                  Copy the secret key for{' '}
                  <span className="font-medium text-text">{secretModal.name}</span> now.{' '}
                  <strong className="text-warning-text">
                    For your security, the complete key will never be shown again after you close
                    this dialog.
                  </strong>
                </p>
              </div>
            </div>

            <div className="mt-5 flex items-center gap-2 rounded-lg border border-border bg-surface-inset p-3">
              <code className="mono-text min-w-0 flex-1 break-all text-xs text-secondary-text">
                {secretModal.secretKey}
              </code>
              <button
                type="button"
                onClick={() => copyText(secretModal.secretKey, setSecretCopied)}
                className="btn-secondary shrink-0 px-3 py-1.5 text-xs"
              >
                {secretCopied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-success-text" /> Copied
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
          </>
        )}
      </AccessibleModal>

      <ConfirmModal
        open={Boolean(revokeTarget)}
        title="Revoke API key?"
        description={
          revokeTarget ? (
            <>
              Are you sure you want to permanently revoke{' '}
              <span className="font-medium text-text">{revokeTarget.name}</span>? Revoked keys
              cannot be re-enabled.
            </>
          ) : null
        }
        confirmLabel="Revoke Key"
        loading={actionLoading}
        error={actionError}
        onConfirm={handleConfirmRevoke}
        onCancel={() => {
          setActionError('');
          setRevokeTarget(null);
        }}
      />

      <ConfirmModal
        open={Boolean(regenTarget)}
        title="Regenerate API key?"
        variant="warning"
        description={
          regenTarget ? (
            <>
              This will generate a new secret for{' '}
              <span className="font-medium text-text">{regenTarget.name}</span> and immediately
              invalidate the existing key.
            </>
          ) : null
        }
        confirmLabel="Regenerate Key"
        loading={actionLoading}
        error={actionError}
        onConfirm={handleConfirmRegenerate}
        onCancel={() => {
          setActionError('');
          setRegenTarget(null);
        }}
      />
    </div>
  );
}
