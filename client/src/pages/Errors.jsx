import React, { useState, useMemo } from 'react';
import { CheckCircle2, RotateCcw, Search, AlertTriangle } from 'lucide-react';
import { StatusBadge } from '../components/DataTable';
import { initialErrors } from '../data/mockData';

export default function Errors() {
  const [errors, setErrors] = useState(initialErrors);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState(initialErrors[0].id);

  function toggleResolve(id) {
    setErrors((prev) =>
      prev.map((err) =>
        err.id === id
          ? { ...err, status: err.status === 'resolved' ? 'unresolved' : 'resolved' }
          : err
      )
    );
  }

  const filteredErrors = useMemo(() => {
    return errors.filter((err) => {
      const matchTab = filter === 'all' || err.status === filter;
      const matchSearch =
        !search.trim() ||
        err.type.toLowerCase().includes(search.toLowerCase()) ||
        err.message.toLowerCase().includes(search.toLowerCase()) ||
        err.endpoint.toLowerCase().includes(search.toLowerCase());
      return matchTab && matchSearch;
    });
  }, [errors, filter, search]);

  const activeError =
    errors.find((e) => e.id === selectedId) || filteredErrors[0] || null;

  const unresolvedCount = errors.filter((e) => e.status === 'unresolved').length;

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#FAFAFA] sm:text-2xl">
            Errors
          </h1>
          <p className="mt-1 text-sm text-[#A1A1AA]">
            Investigate recurring exceptions, inspect stack traces, and mark issues resolved.
          </p>
        </div>
        <span className="inline-flex items-center gap-2 rounded-lg border border-[#EF4444]/25 bg-[#EF4444]/10 px-3 py-1.5 text-xs font-medium text-[#FCA5A5]">
          <AlertTriangle className="h-3.5 w-3.5" />
          {unresolvedCount} unresolved issue{unresolvedCount === 1 ? '' : 's'}
        </span>
      </div>

      {/* Filters */}
      <div className="card-surface flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#71717A]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search error type or endpoint..."
            className="input-field pl-9"
          />
        </div>
        <div className="flex items-center gap-1 rounded-lg border border-[#27272A] bg-[#09090B] p-1">
          {['all', 'unresolved', 'resolved'].map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`rounded-md px-3 py-1 text-xs font-medium capitalize transition-colors ${
                filter === tab
                  ? 'bg-[#8B5CF6] text-white'
                  : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Split List + Detail */}
      <div className="grid gap-4 lg:grid-cols-5">
        <div className="card-surface overflow-hidden lg:col-span-2">
          <div className="divide-y divide-[#27272A]">
            {filteredErrors.length === 0 ? (
              <p className="px-4 py-10 text-center text-sm text-[#71717A]">
                No errors match your filter.
              </p>
            ) : (
              filteredErrors.map((err) => (
                <button
                  key={err.id}
                  type="button"
                  onClick={() => setSelectedId(err.id)}
                  className={`block w-full px-4 py-3.5 text-left transition-colors ${
                    activeError?.id === err.id
                      ? 'bg-[#8B5CF6]/10'
                      : 'hover:bg-[#1B1B1F]/70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="mono-text truncate text-xs font-semibold text-[#FAFAFA]">
                      {err.type}
                    </span>
                    <StatusBadge code={err.statusCode} />
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs text-[#A1A1AA]">{err.message}</p>
                  <div className="mt-2 flex items-center justify-between text-[11px] text-[#71717A]">
                    <span className="mono-text">{err.occurrences} events</span>
                    <span
                      className={
                        err.status === 'resolved' ? 'text-[#22C55E]' : 'text-[#EF4444]'
                      }
                    >
                      {err.status}
                    </span>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Details Panel */}
        <div className="card-surface p-5 lg:col-span-3">
          {activeError ? (
            <div className="space-y-5">
              <div className="flex flex-col justify-between gap-3 border-b border-[#27272A] pb-4 sm:flex-row sm:items-start">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="mono-text text-lg font-semibold text-[#FAFAFA]">
                      {activeError.type}
                    </h2>
                    <StatusBadge code={activeError.statusCode} />
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                        activeError.status === 'resolved'
                          ? 'bg-[#22C55E]/15 text-[#22C55E]'
                          : 'bg-[#EF4444]/15 text-[#EF4444]'
                      }`}
                    >
                      {activeError.status}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm text-[#A1A1AA]">{activeError.message}</p>
                </div>

                <button
                  type="button"
                  onClick={() => toggleResolve(activeError.id)}
                  className={
                    activeError.status === 'resolved' ? 'btn-secondary' : 'btn-primary'
                  }
                >
                  {activeError.status === 'resolved' ? (
                    <>
                      <RotateCcw className="h-3.5 w-3.5" /> Reopen
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5" /> Mark Resolved
                    </>
                  )}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  ['Endpoint', activeError.endpoint],
                  ['Occurrences', activeError.occurrences],
                  ['Affected Users', activeError.affectedUsers],
                  ['Last Seen', activeError.lastSeen],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-lg border border-[#27272A] bg-[#09090B] p-3">
                    <p className="text-[11px] text-[#71717A]">{label}</p>
                    <p className="mono-text mt-1 truncate text-xs font-medium text-[#FAFAFA]">
                      {value}
                    </p>
                  </div>
                ))}
              </div>

              <div>
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#71717A]">
                  Sample Stack Trace
                </h3>
                <pre className="mono-text overflow-x-auto rounded-xl border border-[#27272A] bg-[#09090B] p-4 text-xs leading-6 text-[#FCA5A5]">
                  {activeError.stackTrace}
                </pre>
              </div>
            </div>
          ) : (
            <p className="py-12 text-center text-sm text-[#71717A]">
              Select an error from the list to inspect details.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
