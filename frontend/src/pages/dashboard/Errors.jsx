import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import {
  CheckCircle2,
  RotateCcw,
  Search,
  AlertTriangle,
  Loader2,
  X,
  Download,
  RefreshCw,
} from 'lucide-react';
import { StatusBadge } from '../../components/common/StatusBadge';
import EmptyWorkspace from '../../components/common/EmptyWorkspace';
import ErrorState from '../../components/common/ErrorState';
import Tooltip from '../../components/common/Tooltip';
import { TableSkeleton } from '../../components/common/Skeleton';
import useDebounce from '../../hooks/useDebounce';
import { initialErrors } from '../../data/mockData';
import {
  fetchProjectErrors,
  updateErrorStatusApi,
  getApiErrorMessage,
} from '../../services/api';
import { getSocket } from '../../services/socket';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatDateTime as formatDate } from '../../utils/formatters';
import { downloadCsv } from '../../utils/exportCsv';

export default function Errors() {
  const { isDemo, activeProject } = useAuth();
  const { showToast } = useToast();
  const [errors, setErrors] = useState(() => (isDemo ? initialErrors : []));
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 280);
  const [selectedId, setSelectedId] = useState(isDemo ? initialErrors[0].id : null);
  const [loading, setLoading] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);
  const [apiError, setApiError] = useState('');
  const [totalUnresolved, setTotalUnresolved] = useState(null);
  const requestSeqRef = useRef(0);

  const loadErrors = useCallback(async () => {
    if (isDemo || !activeProject?.id) return;
    const seq = ++requestSeqRef.current;
    setLoading(true);
    setApiError('');
    try {
      const [res, unresolvedRes] = await Promise.all([
        fetchProjectErrors(activeProject.id, { status: filter, search: debouncedSearch }),
        filter === 'all' && !debouncedSearch.trim()
          ? Promise.resolve(null)
          : fetchProjectErrors(activeProject.id, { status: 'unresolved' }),
      ]);
      if (seq !== requestSeqRef.current) return;
      const list = (res.errors || []).map((e) => ({
        ...e,
        type: e.errorType,
      }));
      setErrors(list);
      if (unresolvedRes) {
        setTotalUnresolved((unresolvedRes.errors || []).length);
      } else {
        setTotalUnresolved(list.filter((e) => e.status === 'unresolved').length);
      }
      setSelectedId((prev) =>
        list.length > 0 && !list.some((x) => x.id === prev) ? list[0].id : list.length === 0 ? null : prev
      );
    } catch (err) {
      if (seq !== requestSeqRef.current) return;
      setApiError(getApiErrorMessage(err, 'Failed to load errors.'));
    } finally {
      if (seq === requestSeqRef.current) setLoading(false);
    }
  }, [isDemo, activeProject?.id, filter, debouncedSearch]);

  // Clear selected error when switching projects
  useEffect(() => {
    if (!isDemo) setSelectedId(null);
  }, [isDemo, activeProject?.id]);

  useEffect(() => {
    if (isDemo) {
      setErrors(initialErrors);
      setSelectedId(initialErrors[0].id);
    } else {
      loadErrors();
    }
  }, [isDemo, loadErrors]);

  // Real-time error grouping updates over Socket.IO
  useEffect(() => {
    if (isDemo || !activeProject?.id) return undefined;
    const socket = getSocket();
    const join = () => socket.emit('project:join', activeProject.id);
    if (socket.connected) join();
    socket.on('connect', join);
    const onError = () => loadErrors();
    socket.on('error:new', onError);
    return () => {
      socket.off('connect', join);
      socket.off('error:new', onError);
    };
  }, [isDemo, activeProject?.id, loadErrors]);

  const filteredErrors = useMemo(() => {
    if (!isDemo) return errors;
    return errors.filter((err) => {
      const matchTab = filter === 'all' || err.status === filter;
      const matchSearch =
        !search.trim() ||
        err.type.toLowerCase().includes(search.toLowerCase()) ||
        err.message.toLowerCase().includes(search.toLowerCase()) ||
        err.endpoint.toLowerCase().includes(search.toLowerCase());
      return matchTab && matchSearch;
    });
  }, [isDemo, errors, filter, search]);

  // Always resolve activeError against the currently visible filtered list so Resolved tab never pins unresolved items
  const activeError =
    filteredErrors.find((e) => e.id === selectedId) || filteredErrors[0] || null;

  // Keep selectedId synchronized when filteredErrors changes
  useEffect(() => {
    if (filteredErrors.length === 0) {
      if (selectedId !== null) setSelectedId(null);
    } else if (!filteredErrors.some((e) => e.id === selectedId)) {
      setSelectedId(filteredErrors[0].id);
    }
  }, [filteredErrors, selectedId]);

  async function toggleResolve(errObj) {
    const nextStatus = errObj.status === 'resolved' ? 'unresolved' : 'resolved';
    if (isDemo) {
      setErrors((prev) => prev.map((e) => (e.id === errObj.id ? { ...e, status: nextStatus } : e)));
      showToast({
        type: 'success',
        message: `${errObj.type} marked as ${nextStatus} (demo).`,
      });
      return;
    }

    setUpdatingId(errObj.id);
    try {
      await updateErrorStatusApi(activeProject.id, errObj.id, nextStatus);
      showToast({ type: 'success', message: `${errObj.type} marked as ${nextStatus}.` });
      await loadErrors();
    } catch (err) {
      setApiError(getApiErrorMessage(err, 'Failed to update error status.'));
    } finally {
      setUpdatingId(null);
    }
  }

  function handleExportCsv() {
    const ok = downloadCsv(
      `tracepilot-errors-${activeProject?.name || 'workspace'}-${filter}.csv`,
      [
        { header: 'Error Type', key: 'type' },
        { header: 'Message', key: 'message' },
        { header: 'Endpoint', key: 'endpoint' },
        { header: 'Status Code', key: 'statusCode' },
        { header: 'Occurrences', key: 'occurrences' },
        { header: 'State', key: 'status' },
        { header: 'First Seen', value: (e) => formatDate(e.firstSeen) },
        { header: 'Last Seen', value: (e) => formatDate(e.lastSeen) },
      ],
      filteredErrors
    );
    if (ok) {
      showToast({
        type: 'success',
        message: `Exported ${filteredErrors.length} error group(s) to CSV.`,
      });
    }
  }

  const unresolvedCount = isDemo
    ? errors.filter((e) => e.status === 'unresolved').length
    : totalUnresolved ?? errors.filter((e) => e.status === 'unresolved').length;

  if (!isDemo && !loading && !apiError && errors.length === 0 && filter === 'all' && !search.trim()) {
    return (
      <div className="py-6">
        <EmptyWorkspace
          hasProjects={true}
          projectName={activeProject?.name || ''}
          title="No errors captured yet"
          description="HTTP 5xx responses and errors passed to monitor.captureError will be fingerprinted, grouped, and displayed here automatically."
        />
      </div>
    );
  }

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-text sm:text-2xl">Errors</h1>
          <p className="mt-1 text-sm text-text-muted">
            Errors grouped deterministically by SHA-256 fingerprint. Resolve or reopen recurring
            issues.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-2 rounded-lg border border-danger/30 bg-danger/10 px-3 py-1.5 text-xs font-medium text-danger-text">
            <AlertTriangle className="h-3.5 w-3.5" />
            {unresolvedCount} unresolved issue{unresolvedCount === 1 ? '' : 's'}
          </span>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredErrors.length === 0}
            className="btn-secondary"
          >
            <Download className="h-3.5 w-3.5" /> Export CSV
          </button>
          {!isDemo && (
            <button type="button" onClick={loadErrors} disabled={loading} className="btn-secondary">
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
            </button>
          )}
        </div>
      </div>

      {apiError && <ErrorState message={apiError} onRetry={loadErrors} retrying={loading} />}

      <div className="card-surface flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-subtle" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search error type or endpoint..."
            aria-label="Search errors by type, message, or endpoint"
            className="input-field pl-9 pr-8"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Clear error search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-text-subtle hover:text-text"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        <div
          role="tablist"
          aria-label="Filter errors by resolution state"
          className="flex items-center gap-1 rounded-lg border border-border bg-surface-inset p-1"
        >
          {['all', 'unresolved', 'resolved'].map((tab) => (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={filter === tab}
              onClick={() => setFilter(tab)}
              className={`rounded-md px-3 py-1 text-xs font-medium capitalize transition-colors ${
                filter === tab ? 'bg-primary text-white' : 'text-text-muted hover:text-text'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {!isDemo && loading && errors.length === 0 ? (
        <TableSkeleton rows={5} cols={4} />
      ) : (
        <div className="grid gap-4 lg:grid-cols-5">
          <div className="card-surface min-w-0 overflow-hidden lg:col-span-2">
            <div className="divide-y divide-border">
              {filteredErrors.length === 0 ? (
                <p className="px-4 py-10 text-center text-sm text-text-subtle">
                  No {filter === 'all' ? '' : filter} errors match your filter.
                </p>
              ) : (
                filteredErrors.map((err) => {
                  const isActive = activeError?.id === err.id;
                  return (
                    <button
                      key={err.id}
                      type="button"
                      aria-current={isActive ? 'true' : undefined}
                      onClick={() => setSelectedId(err.id)}
                      className={`block w-full px-4 py-3.5 text-left transition-colors ${
                        isActive ? 'bg-primary/10' : 'hover:bg-surface-hover/70'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="mono-text truncate text-xs font-semibold text-text">
                          {err.type}
                        </span>
                        <StatusBadge code={err.statusCode} />
                      </div>
                      <p className="mt-1 line-clamp-2 text-xs text-text-muted">{err.message}</p>
                      <div className="mt-2 flex items-center justify-between text-[11px] text-text-subtle">
                        <span className="mono-text tabular-nums-metric">{err.occurrences} events</span>
                        <span
                          className={`font-medium capitalize ${
                            err.status === 'resolved' ? 'text-success-text' : 'text-danger-text'
                          }`}
                        >
                          {err.status}
                        </span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          <div className="card-surface min-w-0 p-5 lg:col-span-3">
            {activeError ? (
              <div className="space-y-5">
                <div className="flex flex-col justify-between gap-3 border-b border-border pb-4 sm:flex-row sm:items-start">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="mono-text text-lg font-semibold text-text">{activeError.type}</h2>
                      <StatusBadge code={activeError.statusCode} />
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                          activeError.status === 'resolved'
                            ? 'bg-success/15 text-success-text'
                            : 'bg-danger/15 text-danger-text'
                        }`}
                      >
                        {activeError.status}
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm text-text-muted">{activeError.message}</p>
                  </div>

                  <button
                    type="button"
                    disabled={updatingId === activeError.id}
                    onClick={() => toggleResolve(activeError)}
                    className={`${
                      activeError.status === 'resolved' ? 'btn-secondary' : 'btn-primary'
                    } shrink-0 whitespace-nowrap`}
                  >
                    {updatingId === activeError.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : activeError.status === 'resolved' ? (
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

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded-lg border border-border bg-surface-inset p-3">
                    <p className="text-[11px] text-text-subtle">Endpoint</p>
                    <Tooltip content={activeError.endpoint}>
                      <p className="mono-text mt-1 break-all text-xs font-medium text-text">
                        {activeError.endpoint}
                      </p>
                    </Tooltip>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="rounded-lg border border-border bg-surface-inset p-3">
                      <p className="text-[11px] text-text-subtle">Events</p>
                      <p className="mono-text tabular-nums-metric mt-1 text-xs font-semibold text-text">
                        {activeError.occurrences}
                      </p>
                    </div>
                    <div className="rounded-lg border border-border bg-surface-inset p-3">
                      <p className="text-[11px] text-text-subtle">First Seen</p>
                      <p className="mono-text mt-1 truncate text-xs font-medium text-text">
                        {formatDate(activeError.firstSeen)}
                      </p>
                    </div>
                    <div className="rounded-lg border border-border bg-surface-inset p-3">
                      <p className="text-[11px] text-text-subtle">Last Seen</p>
                      <p className="mono-text mt-1 truncate text-xs font-medium text-text">
                        {formatDate(activeError.lastSeen)}
                      </p>
                    </div>
                  </div>
                </div>

                {activeError.lastRequestId && (
                  <p className="mono-text text-[11px] text-text-subtle">
                    Last request ID:{' '}
                    <span className="text-secondary-text">{activeError.lastRequestId}</span>
                  </p>
                )}

                <div className="min-w-0">
                  <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-text-subtle">
                    Sanitized Stack Trace
                  </h3>
                  {activeError.stackTrace ? (
                    <pre className="mono-text max-w-full overflow-x-auto rounded-xl border border-border bg-surface-inset p-4 text-xs leading-6 text-danger-text">
                      {activeError.stackTrace}
                    </pre>
                  ) : (
                    <p className="rounded-xl border border-border bg-surface-inset px-4 py-3 text-xs text-text-subtle">
                      No stack trace captured (enable <code>captureStack: true</code> in SDK
                      options when needed).
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <p className="py-12 text-center text-sm text-text-subtle">
                Select an error from the list to inspect details.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
