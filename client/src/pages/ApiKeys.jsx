import React, { useState } from 'react';
import { Plus, Eye, EyeOff, Copy, Check, Ban, KeyRound, X } from 'lucide-react';
import { initialApiKeys } from '../data/mockData';
import { useAuth } from '../context/AuthContext';

function maskKey(key) {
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
  const { activeProject } = useAuth();
  const [keys, setKeys] = useState(initialApiKeys);
  const [revealedIds, setRevealedIds] = useState({});
  const [copiedId, setCopiedId] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [newKeyName, setNewKeyName] = useState('');

  function toggleReveal(id) {
    setRevealedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  async function copyKey(item) {
    try {
      await navigator.clipboard.writeText(item.key);
    } catch {
      // Ignore clipboard failures
    }
    setCopiedId(item.id);
    setTimeout(() => setCopiedId(null), 1600);
  }

  function revokeKey(id) {
    setKeys((prev) =>
      prev.map((k) => (k.id === id ? { ...k, status: 'revoked' } : k))
    );
  }

  function handleCreate(e) {
    e.preventDefault();
    if (!newKeyName.trim()) return;
    const newItem = {
      id: `key-${Date.now()}`,
      name: newKeyName.trim(),
      project: activeProject?.name || 'ShopAPI',
      key: generateDemoKey(),
      createdAt: new Date().toISOString().slice(0, 10),
      lastUsed: 'Never',
      status: 'active',
    };
    setKeys((prev) => [newItem, ...prev]);
    setRevealedIds((prev) => ({ ...prev, [newItem.id]: true }));
    setNewKeyName('');
    setModalOpen(false);
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#FAFAFA] sm:text-2xl">
            API Keys
          </h1>
          <p className="mt-1 text-sm text-[#A1A1AA]">
            Generate, reveal, copy, and revoke demo ingestion keys (Demo Mode only — real API keys arrive in Phase 3).
          </p>
        </div>
        <button type="button" onClick={() => setModalOpen(true)} className="btn-primary">
          <Plus className="h-4 w-4" />
          Generate Demo Key
        </button>
      </div>

      <div className="rounded-lg border border-[#22D3EE]/25 bg-[#22D3EE]/5 px-4 py-3 text-xs text-[#A1A1AA]">
        <strong className="text-[#22D3EE]">Demo Notice:</strong> These keys are mock placeholders
        for frontend demonstration. Real hashed API key verification will be implemented on the
        Express backend in Phase 2.
      </div>

      <div className="space-y-3">
        {keys.map((item) => {
          const isRevealed = Boolean(revealedIds[item.id]);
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
                    Project: {item.project} · Created {item.createdAt} · Last used: {item.lastUsed}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <code className="mono-text rounded-lg border border-[#27272A] bg-[#09090B] px-3 py-2 text-xs text-[#D4D4D8]">
                    {isRevealed ? item.key : maskKey(item.key)}
                  </code>
                  <button
                    type="button"
                    onClick={() => toggleReveal(item.id)}
                    className="btn-secondary px-2.5 py-2"
                    title={isRevealed ? 'Mask key' : 'Reveal key'}
                  >
                    {isRevealed ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  </button>
                  <button
                    type="button"
                    disabled={isRevoked}
                    onClick={() => copyKey(item)}
                    className="btn-secondary px-2.5 py-2"
                    title="Copy key"
                  >
                    {copiedId === item.id ? (
                      <Check className="h-3.5 w-3.5 text-[#22C55E]" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                  {!isRevoked && (
                    <button
                      type="button"
                      onClick={() => revokeKey(item.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#EF4444]/30 bg-[#EF4444]/10 px-3 py-2 text-xs font-medium text-[#FCA5A5] hover:bg-[#EF4444]/20"
                    >
                      <Ban className="h-3.5 w-3.5" />
                      Revoke
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/70" onClick={() => setModalOpen(false)} />
          <div className="animate-fade-in relative z-10 w-full max-w-sm rounded-xl border border-[#27272A] bg-[#141417] p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#FAFAFA]">Generate Demo API Key</h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-[#71717A] hover:text-[#FAFAFA]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="mt-4 space-y-4">
              <div>
                <label className="label-text">Key Label</label>
                <input
                  type="text"
                  value={newKeyName}
                  onChange={(e) => setNewKeyName(e.target.value)}
                  placeholder="e.g. Render Production Server"
                  className="input-field"
                  required
                />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  Generate Key
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
