import React, { useState, useEffect, useMemo } from 'react';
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
} from 'lucide-react';
import DataTable, { MethodBadge, StatusBadge } from '../components/DataTable';
import {
  generateInitialLiveRequests,
  createSimulatedRequest,
} from '../data/mockData';

const PAGE_SIZE = 10;

export default function LiveRequests() {
  const [requests, setRequests] = useState(() => generateInitialLiveRequests(35));
  const [isPaused, setIsPaused] = useState(false);
  const [search, setSearch] = useState('');
  const [methodFilter, setMethodFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [copiedId, setCopiedId] = useState(false);

  // Simulated incoming requests using setInterval with proper cleanup
  useEffect(() => {
    if (isPaused) return;

    const intervalId = setInterval(() => {
      const nextRequest = createSimulatedRequest();
      setRequests((prev) => [nextRequest, ...prev.slice(0, 99)]);
    }, 2200);

    // Cleanup function stops the interval when paused or unmounted
    return () => clearInterval(intervalId);
  }, [isPaused]);

  const filteredRequests = useMemo(() => {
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
  }, [requests, search, methodFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredRequests.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = filteredRequests.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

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
    {
      key: 'timestamp',
      label: 'Timestamp',
      render: (row) => <span className="mono-text text-xs text-[#A1A1AA]">{row.timestamp}</span>,
    },
    {
      key: 'method',
      label: 'Method',
      render: (row) => <MethodBadge method={row.method} />,
    },
    {
      key: 'endpoint',
      label: 'Endpoint',
      render: (row) => <span className="mono-text text-[#FAFAFA]">{row.endpoint}</span>,
    },
    {
      key: 'statusCode',
      label: 'Status',
      render: (row) => <StatusBadge code={row.statusCode} />,
    },
    {
      key: 'responseTime',
      label: 'Response Time',
      align: 'right',
      render: (row) => (
        <span
          className={`mono-text font-medium ${
            row.responseTime > 350
              ? 'text-[#EF4444]'
              : row.responseTime > 200
              ? 'text-[#F59E0B]'
              : 'text-[#22C55E]'
          }`}
        >
          {row.responseTime}ms
        </span>
      ),
    },
    {
      key: 'id',
      label: 'Request ID',
      align: 'right',
      render: (row) => <span className="mono-text text-xs text-[#71717A]">{row.id}</span>,
    },
  ];

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl font-semibold tracking-tight text-[#FAFAFA] sm:text-2xl">
              Live Requests
            </h1>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                isPaused
                  ? 'border-[#F59E0B]/30 bg-[#F59E0B]/10 text-[#F59E0B]'
                  : 'border-[#22C55E]/30 bg-[#22C55E]/10 text-[#22C55E]'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isPaused ? 'bg-[#F59E0B]' : 'animate-pulse-dot bg-[#22C55E]'
                }`}
              />
              {isPaused ? 'PAUSED' : 'STREAMING'}
            </span>
          </div>
          <p className="mt-1 text-sm text-[#A1A1AA]">
            Simulated real-time API traffic. Click any row to inspect trace details.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsPaused((prev) => !prev)}
            className={isPaused ? 'btn-primary' : 'btn-secondary'}
          >
            {isPaused ? (
              <>
                <Play className="h-3.5 w-3.5" /> Resume
              </>
            ) : (
              <>
                <Pause className="h-3.5 w-3.5" /> Pause
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              setRequests([]);
              setSelectedRequest(null);
              setPage(1);
            }}
            className="btn-secondary"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear
          </button>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="card-surface flex flex-col gap-3 p-4 md:flex-row md:items-center md:justify-between">
        <div className="relative flex-1 md:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#71717A]" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Filter by endpoint or request ID..."
            className="input-field pl-9"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={methodFilter}
            onChange={(e) => {
              setMethodFilter(e.target.value);
              setPage(1);
            }}
            className="input-field w-auto py-1.5 text-xs"
            aria-label="Filter by HTTP method"
          >
            <option value="ALL">All Methods</option>
            <option value="GET">GET</option>
            <option value="POST">POST</option>
            <option value="PUT">PUT</option>
            <option value="DELETE">DELETE</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="input-field w-auto py-1.5 text-xs"
            aria-label="Filter by status code"
          >
            <option value="ALL">All Statuses</option>
            <option value="2xx">2xx Success</option>
            <option value="3xx">3xx Redirect</option>
            <option value="4xx">4xx Client Error</option>
            <option value="5xx">5xx Server Error</option>
          </select>

          <span className="mono-text text-xs text-[#71717A]">
            {filteredRequests.length} rows
          </span>
        </div>
      </div>

      {/* Table + Side Detail Drawer */}
      <div className="card-surface overflow-hidden">
        <DataTable
          columns={columns}
          rows={pageRows}
          onRowClick={(row) => setSelectedRequest(row)}
          getRowClassName={(row) =>
            `${row.isNew ? 'animate-row-flash' : ''} ${
              selectedRequest?.id === row.id ? 'bg-[#8B5CF6]/10' : ''
            }`
          }
          emptyMessage="No requests captured yet. Resume the stream or relax filters."
        />

        {/* Pagination */}
        <div className="flex items-center justify-between border-t border-[#27272A] px-4 py-3 text-xs text-[#A1A1AA]">
          <span className="mono-text">
            Page {safePage} of {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="btn-secondary px-2.5 py-1.5 text-xs"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Prev
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="btn-secondary px-2.5 py-1.5 text-xs"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Request Details Slide-over Panel */}
      {selectedRequest && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-black/60"
            onClick={() => setSelectedRequest(null)}
          />
          <aside className="animate-slide-in-right relative z-10 flex h-full w-full max-w-md flex-col border-l border-[#27272A] bg-[#141417] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#27272A] px-5 py-4">
              <div>
                <h2 className="text-sm font-semibold text-[#FAFAFA]">Request Details</h2>
                <p className="mono-text text-xs text-[#71717A]">{selectedRequest.id}</p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => copyRequestId(selectedRequest.id)}
                  className="rounded-lg border border-[#27272A] p-1.5 text-[#A1A1AA] hover:text-[#FAFAFA]"
                  title="Copy Request ID"
                >
                  {copiedId ? (
                    <Check className="h-4 w-4 text-[#22C55E]" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedRequest(null)}
                  className="rounded-lg border border-[#27272A] p-1.5 text-[#A1A1AA] hover:text-[#FAFAFA]"
                  aria-label="Close panel"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-5">
              <div className="rounded-xl border border-[#27272A] bg-[#09090B] p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <MethodBadge method={selectedRequest.method} />
                  <StatusBadge code={selectedRequest.statusCode} />
                  <span className="mono-text ml-auto text-xs font-semibold text-[#FAFAFA]">
                    {selectedRequest.responseTime}ms
                  </span>
                </div>
                <p className="mono-text mt-3 break-all text-sm text-[#FAFAFA]">
                  {selectedRequest.endpoint}
                </p>
              </div>

              {/* Simple latency breakdown */}
              <div>
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#71717A]">
                  Timing Breakdown
                </h3>
                <div className="space-y-3 rounded-xl border border-[#27272A] bg-[#09090B] p-4 text-xs">
                  <div>
                    <div className="mb-1 flex justify-between">
                      <span className="text-[#A1A1AA]">Express Handler</span>
                      <span className="mono-text text-[#FAFAFA]">
                        {Math.max(5, selectedRequest.responseTime - selectedRequest.dbTime)}ms
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-[#27272A]">
                      <div
                        className="h-1.5 rounded-full bg-[#8B5CF6]"
                        style={{
                          width: `${Math.min(
                            100,
                            Math.round(
                              ((selectedRequest.responseTime - selectedRequest.dbTime) /
                                selectedRequest.responseTime) *
                                100
                            )
                          )}%`,
                        }}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="mb-1 flex justify-between">
                      <span className="text-[#A1A1AA]">MongoDB Queries ({selectedRequest.queryCount})</span>
                      <span className="mono-text text-[#FAFAFA]">{selectedRequest.dbTime}ms</span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-[#27272A]">
                      <div
                        className="h-1.5 rounded-full bg-[#22D3EE]"
                        style={{
                          width: `${Math.min(
                            100,
                            Math.round((selectedRequest.dbTime / selectedRequest.responseTime) * 100)
                          )}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Metadata */}
              <div>
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#71717A]">
                  Metadata
                </h3>
                <dl className="divide-y divide-[#27272A] rounded-xl border border-[#27272A] bg-[#09090B] text-xs">
                  {[
                    ['Timestamp', selectedRequest.timestamp],
                    ['Client IP', selectedRequest.ip],
                    ['Region', selectedRequest.region],
                    ['Payload Size', selectedRequest.payloadSize],
                    ['User Agent', selectedRequest.userAgent],
                  ].map(([k, v]) => (
                    <div key={k} className="flex items-start justify-between gap-4 px-4 py-2.5">
                      <dt className="text-[#71717A]">{k}</dt>
                      <dd className="mono-text text-right text-[#FAFAFA]">{v}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
