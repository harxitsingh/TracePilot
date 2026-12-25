import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  Pause,
  Play,
  Search,
  Trash2,
  X,
  ChevronLeft,
  ChevronRight,
  Copy,
  Check,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import DataTable, { MethodBadge, StatusBadge } from '../../components/common/DataTable';
import RetentionBanner from '../../components/common/RetentionBanner';
import useDebounce from '../../hooks/useDebounce';
import {
  generateInitialLiveRequests,
  createSimulatedRequest,
} from '../../data/mockData';
import {
  fetchProjectRequests,
  fetchRequestDetail,
  getApiErrorMessage,
} from '../../services/api';
import { getSocket } from '../../services/socket';
import { useAuth } from '../../context/AuthContext';
import { formatShortTime as formatTs } from '../../utils/formatters';

const PAGE_SIZE = 10;

export default function LiveRequests() {
  const { isDemo, activeProject, timeRange } = useAuth();

  const [requests, setRequests] = useState(() => (isDemo ? generateInitialLiveRequests(35) : []));
  const [isPaused, setIsPaused] = useState(false);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 280);
  const [methodFilter, setMethodFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [retentionMeta, setRetentionMeta] = useState({ exceeds: false, days: 7 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [selectedRequest, setSelectedRequest] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [copiedId, setCopiedId] = useState(false);
  const seenIdsRef = useRef(new Set());
  const requestSeqRef = useRef(0);

  // Demo mode simulation
  useEffect(() => {
    if (!isDemo || isPaused) return;
    const intervalId = setInterval(() => {
      const nextRequest = createSimulatedRequest();
      setRequests((prev) => [nextRequest, ...prev.slice(0, 99)]);
    }, 2200);
    return () => clearInterval(intervalId);
  }, [isDemo, isPaused]);

  // Real mode historical fetch (debounced search + stale-response guard)
  const loadRealRequests = useCallback(async () => {
    if (isDemo || !activeProject?.id) return;
    const seq = ++requestSeqRef.current;
    setLoading(true);
    setError('');
    try {
      const res = await fetchProjectRequests(activeProject.id, {
        page,
        limit: PAGE_SIZE,
        method: methodFilter,
        status: statusFilter,
        search: debouncedSearch,
        range: timeRange,
      });
      if (seq !== requestSeqRef.current) return; // Discard stale response
      const mapped = (res.requests || []).map((r) => ({ ...r, responseTime: r.durationMs }));
      seenIdsRef.current = new Set(mapped.map((r) => r.id));
      setRequests(mapped);
      setTotalPages(res.pagination?.totalPages || 1);
      setTotalCount(res.pagination?.total || 0);
      setRetentionMeta({
        exceeds: Boolean(res.exceedsRetention && timeRange === '30d'),
        days: res.retentionDays || 7,
      });
    } catch (err) {
      if (seq !== requestSeqRef.current) return;
      setError(getApiErrorMessage(err, 'Failed to load requests.'));
    } finally {
      if (seq === requestSeqRef.current) setLoading(false);
    }
  }, [isDemo, activeProject?.id, page, methodFilter, statusFilter, debouncedSearch, timeRange]);

  useEffect(() => {
    if (!isDemo) loadRealRequests();
  }, [isDemo, loadRealRequests]);

  // Allow closing Request Details drawer with Escape key
  useEffect(() => {
    if (!selectedRequest) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setSelectedRequest(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedRequest]);

  // Reset drawer and pagination when switching projects
  useEffect(() => {
    setSelectedRequest(null);
    setPage(1);
  }, [activeProject?.id]);

  // Real mode Socket.IO live stream (re-fetches missed events after reconnect)
  useEffect(() => {
    if (isDemo || !activeProject?.id) return;
    const socket = getSocket();

    const handleConnect = () => {
      socket.emit('project:join', activeProject.id);
      if (!isPaused && page === 1) loadRealRequests();
    };
    if (socket.connected) socket.emit('project:join', activeProject.id);
    socket.on('connect', handleConnect);

    const onNewRequest = (evt) => {
      if (isPaused || page !== 1) return;
      if (methodFilter !== 'ALL' && evt.method !== methodFilter) return;
      if (
        statusFilter !== 'ALL' &&
        !((statusFilter === '2xx' && evt.statusCode >= 200 && evt.statusCode < 300) ||
          (statusFilter === '3xx' && evt.statusCode >= 300 && evt.statusCode < 400) ||
          (statusFilter === '4xx' && evt.statusCode >= 400 && evt.statusCode < 500) ||
          (statusFilter === '5xx' && evt.statusCode >= 500))
      ) {
        return;
      }
      const q = search.trim().toLowerCase();
      if (q && !evt.endpoint.toLowerCase().includes(q) && !String(evt.id || '').toLowerCase().includes(q)) {
        return;
      }
      if (seenIdsRef.current.has(evt.id)) return;
      seenIdsRef.current.add(evt.id);
      if (seenIdsRef.current.size > 200) {
        const first = seenIdsRef.current.values().next().value;
        seenIdsRef.current.delete(first);
      }
      setRequests((prev) => [
        { ...evt, responseTime: evt.durationMs, isNew: true },
        ...prev.slice(0, PAGE_SIZE - 1),
      ]);
      setTotalCount((c) => c + 1);
    };
    socket.on('request:new', onNewRequest);

    return () => {
      socket.off('connect', handleConnect);
      socket.off('request:new', onNewRequest);
    };
  }, [isDemo, activeProject?.id, isPaused, page, methodFilter, statusFilter, search, loadRealRequests]);

  const demoFiltered = useMemo(() => {
    if (!isDemo) return [];
    return requests.filter((req) => {
      const matchesSearch =
        !search.trim() ||
        req.endpoint.toLowerCase().includes(search.toLowerCase()) ||
        req.id.toLowerCase().includes(search.toLowerCase());
      const matchesMethod = methodFilter === 'ALL' || req.method === methodFilter;
      const matchesStatus =
        statusFilter === 'ALL' ||
        (statusFilter === '2xx' && req.statusCode >= 200 && req.statusCode < 300) ||
        (statusFilter === '3xx' && req.statusCode >= 300 && req.statusCode < 400) ||
        (statusFilter === '4xx' && req.statusCode >= 400 && req.statusCode < 500) ||
        (statusFilter === '5xx' && req.statusCode >= 500);
      return matchesSearch && matchesMethod && matchesStatus;
    });
  }, [isDemo, requests, search, methodFilter, statusFilter]);

  const displayRows = isDemo
    ? demoFiltered.slice((Math.min(page, Math.max(1, Math.ceil(demoFiltered.length / PAGE_SIZE))) - 1) * PAGE_SIZE, Math.min(page, Math.max(1, Math.ceil(demoFiltered.length / PAGE_SIZE))) * PAGE_SIZE)
    : requests;
  const displayTotalPages = isDemo
    ? Math.max(1, Math.ceil(demoFiltered.length / PAGE_SIZE))
    : totalPages;
  const displayCount = isDemo ? demoFiltered.length : totalCount;
  const safePage = Math.min(page, displayTotalPages);

  async function handleSelectRow(row) {
    setSelectedRequest(row);
    if (!isDemo && activeProject?.id) {
      setDetailLoading(true);
      try {
        const res = await fetchRequestDetail(activeProject.id, row.id);
        setSelectedRequest({ ...res.request, responseTime: res.request.durationMs });
      } catch {
        // Keep basic row info if detail fetch fails
      } finally {
        setDetailLoading(false);
      }
    }
  }

  async function copyRequestId(id) {
    try {
      await navigator.clipboard.writeText(id);
    } catch {
      // Ignore clipboard failures
    }
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 1500);
  }

  const columns = [
    { key: 'timestamp', label: 'Timestamp', render: (row) => <span className="mono-text text-xs text-[#A1A1AA]">{formatTs(row.timestamp)}</span> },
    { key: 'method', label: 'Method', render: (row) => <MethodBadge method={row.method} /> },
    { key: 'endpoint', label: 'Endpoint', render: (row) => <span className="mono-text text-[#FAFAFA]">{row.endpoint}</span> },
    { key: 'statusCode', label: 'Status', render: (row) => <StatusBadge code={row.statusCode} /> },
    {
      key: 'responseTime',
      label: 'Response Time',
      align: 'right',
      render: (row) => (
        <span className={`mono-text font-medium ${row.responseTime > 350 ? 'text-[#EF4444]' : row.responseTime > 200 ? 'text-[#F59E0B]' : 'text-[#22C55E]'}`}>
          {row.responseTime}ms
        </span>
      ),
    },
    { key: 'id', label: 'Request ID', align: 'right', render: (row) => <span className="mono-text text-xs text-[#71717A]">{row.id}</span> },
  ];

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl font-semibold tracking-tight text-[#FAFAFA] sm:text-2xl">Live Requests</h1>
            <span className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${isPaused ? 'border-[#F59E0B]/30 bg-[#F59E0B]/10 text-[#F59E0B]' : 'border-[#22C55E]/30 bg-[#22C55E]/10 text-[#22C55E]'}`}>
              <span className={`h-1.5 w-1.5 rounded-full ${isPaused ? 'bg-[#F59E0B]' : 'animate-pulse-dot bg-[#22C55E]'}`} />
              {isPaused ? 'PAUSED' : isDemo ? 'SIMULATED' : 'SOCKET.IO LIVE'}
            </span>
          </div>
          <p className="mt-1 text-sm text-[#A1A1AA]">
            {isDemo
              ? 'Simulated real-time API traffic. Click any row to inspect details.'
              : `Real-time HTTP traces for ${activeProject?.name}. Click any row to inspect request & error details.`}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setIsPaused((prev) => !prev)} className={isPaused ? 'btn-primary' : 'btn-secondary'}>
            {isPaused ? (<><Play className="h-3.5 w-3.5" /> Resume</>) : (<><Pause className="h-3.5 w-3.5" /> Pause</>)}
          </button>
          {isDemo ? (
            <button type="button" onClick={() => { setRequests([]); setSelectedRequest(null); setPage(1); }} className="btn-secondary">
              <Trash2 className="h-3.5 w-3.5" /> Clear
            </button>
          ) : (
            <button type="button" onClick={loadRealRequests} className="btn-secondary">
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-[#EF4444]/30 bg-[#EF4444]/10 px-4 py-3 text-xs text-[#FCA5A5]">{error}</div>
      )}
      {!isDemo && (
        <RetentionBanner
          exceedsRetention={retentionMeta.exceeds && timeRange === '30d'}
          range={timeRange}
          retentionDays={retentionMeta.days}
        />
      )}

      <div className="card-surface flex flex-col gap-3 p-4 md:flex-row md:items-center md:justify-between">
        <div className="relative flex-1 md:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#71717A]" />
          <input type="text" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Filter by endpoint or request ID..." className="input-field pl-9" />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select value={methodFilter} onChange={(e) => { setMethodFilter(e.target.value); setPage(1); }} className="input-field w-auto py-1.5 text-xs">
            <option value="ALL">All Methods</option>
            <option value="GET">GET</option>
            <option value="POST">POST</option>
            <option value="PUT">PUT</option>
            <option value="PATCH">PATCH</option>
            <option value="DELETE">DELETE</option>
          </select>
          <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }} className="input-field w-auto py-1.5 text-xs">
            <option value="ALL">All Statuses</option>
            <option value="2xx">2xx Success</option>
            <option value="3xx">3xx Redirect</option>
            <option value="4xx">4xx Client Error</option>
            <option value="5xx">5xx Server Error</option>
          </select>
          <span className="mono-text text-xs text-[#71717A]">{displayCount} rows</span>
        </div>
      </div>

      <div className="card-surface overflow-hidden">
        {!isDemo && loading && displayRows.length === 0 ? (
          <div className="flex items-center justify-center gap-2 py-12 text-sm text-[#A1A1AA]">
            <Loader2 className="h-4 w-4 animate-spin text-[#8B5CF6]" /> Loading requests...
          </div>
        ) : (
          <DataTable
            columns={columns}
            rows={displayRows}
            onRowClick={handleSelectRow}
            getRowClassName={(row) => `${row.isNew ? 'animate-row-flash' : ''} ${selectedRequest?.id === row.id ? 'bg-[#8B5CF6]/10' : ''}`}
            emptyMessage={isDemo ? 'No requests match your filters.' : 'No monitoring data yet. Connect your application to get started.'}
          />
        )}

        <div className="flex items-center justify-between border-t border-[#27272A] px-4 py-3 text-xs text-[#A1A1AA]">
          <span className="mono-text">Page {safePage} of {displayTotalPages}</span>
          <div className="flex items-center gap-2">
            <button type="button" disabled={safePage <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} className="btn-secondary px-2.5 py-1.5 text-xs"><ChevronLeft className="h-3.5 w-3.5" /> Prev</button>
            <button type="button" disabled={safePage >= displayTotalPages} onClick={() => setPage((p) => Math.min(displayTotalPages, p + 1))} className="btn-secondary px-2.5 py-1.5 text-xs">Next <ChevronRight className="h-3.5 w-3.5" /></button>
          </div>
        </div>
      </div>

      {selectedRequest &&
        createPortal(
          <div className="fixed inset-0 z-[100] flex justify-end">
            <div className="fixed inset-0 bg-black/60" onClick={() => setSelectedRequest(null)} />
            <aside role="dialog" aria-modal="true" aria-label="Request Details" className="animate-slide-in-right relative z-10 flex h-full w-full max-w-md flex-col border-l border-[#27272A] bg-[#141417] shadow-2xl">
              <div className="flex items-center justify-between border-b border-[#27272A] px-5 py-4">
                <div>
                  <h2 className="text-sm font-semibold text-[#FAFAFA]">Request Details</h2>
                  <p className="mono-text text-xs text-[#71717A]">{selectedRequest.id}</p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button type="button" onClick={() => copyRequestId(selectedRequest.id)} className="rounded-lg border border-[#27272A] p-1.5 text-[#A1A1AA] hover:text-[#FAFAFA]" title="Copy Request ID">
                    {copiedId ? <Check className="h-4 w-4 text-[#22C55E]" /> : <Copy className="h-4 w-4" />}
                  </button>
                  <button type="button" onClick={() => setSelectedRequest(null)} className="rounded-lg border border-[#27272A] p-1.5 text-[#A1A1AA] hover:text-[#FAFAFA]" aria-label="Close request details">
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="flex-1 space-y-5 overflow-y-auto p-5">
                <div className="rounded-xl border border-[#27272A] bg-[#09090B] p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <MethodBadge method={selectedRequest.method} />
                    <StatusBadge code={selectedRequest.statusCode} />
                    <span className="mono-text ml-auto text-xs font-semibold text-[#FAFAFA]">{selectedRequest.responseTime}ms</span>
                  </div>
                  <p className="mono-text mt-3 break-all text-sm text-[#FAFAFA]">{selectedRequest.endpoint}</p>
                </div>

                <dl className="divide-y divide-[#27272A] rounded-xl border border-[#27272A] bg-[#09090B] text-xs">
                  {[
                    ['Timestamp', formatTs(selectedRequest.timestamp)],
                    ['Environment', selectedRequest.environment || activeProject?.environment || '—'],
                    ['Version', selectedRequest.version || '—'],
                    ...(isDemo
                      ? [['Client IP', selectedRequest.ip], ['Payload Size', selectedRequest.payloadSize], ['User Agent', selectedRequest.userAgent]]
                      : []),
                  ].map(([k, v]) => (
                    <div key={k} className="flex items-start justify-between gap-4 px-4 py-2.5">
                      <dt className="text-[#71717A]">{k}</dt>
                      <dd className="mono-text text-right text-[#FAFAFA]">{v}</dd>
                    </div>
                  ))}
                </dl>

                {detailLoading && (
                  <div className="flex items-center gap-2 text-xs text-[#A1A1AA]">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#8B5CF6]" /> Checking related errors...
                  </div>
                )}

                {!isDemo && selectedRequest.relatedError && (
                  <div className="space-y-2 rounded-xl border border-[#EF4444]/30 bg-[#EF4444]/5 p-4">
                    <p className="mono-text text-xs font-semibold text-[#EF4444]">{selectedRequest.relatedError.errorType}</p>
                    <p className="text-xs text-[#FCA5A5]">{selectedRequest.relatedError.message}</p>
                    {selectedRequest.relatedError.stackTrace && (
                      <pre className="mono-text mt-2 max-h-40 overflow-auto rounded bg-[#09090B] p-2.5 text-[11px] text-[#FCA5A5]">
                        {selectedRequest.relatedError.stackTrace}
                      </pre>
                    )}
                  </div>
                )}

                {!isDemo && (
                  <p className="text-[11px] text-[#71717A]">
                    Privacy note: TracePilot never stores request bodies, response bodies, cookies, or Authorization headers.
                  </p>
                )}
              </div>
            </aside>
          </div>,
          document.body
        )}
    </div>
  );
}
