import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { Search, ArrowUpDown, Loader2 } from 'lucide-react';
import DataTable, { MethodBadge } from '../../components/common/DataTable';
import EmptyWorkspace from '../../components/common/EmptyWorkspace';
import RetentionBanner from '../../components/common/RetentionBanner';
import { initialEndpoints } from '../../data/mockData';
import { fetchProjectEndpoints, getApiErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

export default function Endpoints() {
  const { isDemo, activeProject, timeRange } = useAuth();
  const [realEndpoints, setRealEndpoints] = useState([]);
  const [retentionMeta, setRetentionMeta] = useState({ exceeds: false, days: 7 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [methodFilter, setMethodFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('requests');
  const [sortDir, setSortDir] = useState('desc');

  const load = useCallback(async () => {
    if (isDemo || !activeProject?.id) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetchProjectEndpoints(activeProject.id, timeRange);
      setRealEndpoints(res.endpoints || []);
      setRetentionMeta({
        exceeds: Boolean(res.exceedsRetention && timeRange === '30d'),
        days: res.retentionDays || 7,
      });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load endpoints.'));
    } finally {
      setLoading(false);
    }
  }, [isDemo, activeProject?.id, timeRange]);

  useEffect(() => {
    load();
  }, [load]);

  function toggleSort(field) {
    if (sortBy === field) setSortDir((prev) => (prev === 'desc' ? 'asc' : 'desc'));
    else {
      setSortBy(field);
      setSortDir('desc');
    }
  }

  const source = isDemo ? initialEndpoints : realEndpoints;
  const rows = useMemo(() => {
    const filtered = source.filter((ep) => {
      const matchSearch = !search.trim() || ep.path.toLowerCase().includes(search.toLowerCase());
      const matchMethod = methodFilter === 'ALL' || ep.method === methodFilter;
      return matchSearch && matchMethod;
    });
    return [...filtered].sort((a, b) => (a[sortBy] - b[sortBy]) * (sortDir === 'desc' ? -1 : 1));
  }, [source, search, methodFilter, sortBy, sortDir]);

  const columns = [
    { key: 'method', label: 'Method', render: (row) => <MethodBadge method={row.method} /> },
    { key: 'path', label: 'Endpoint Path', render: (row) => <span className="mono-text font-medium text-[#FAFAFA]">{row.path}</span> },
    { key: 'requests', label: `Requests (${timeRange})`, align: 'right', render: (row) => <span className="mono-text text-[#A1A1AA]">{row.requests.toLocaleString()}</span> },
    {
      key: 'avgLatency',
      label: 'Avg Response',
      align: 'right',
      render: (row) => (
        <span className={`mono-text font-medium ${row.avgLatency > 300 ? 'text-[#EF4444]' : row.avgLatency > 200 ? 'text-[#F59E0B]' : 'text-[#22C55E]'}`}>{row.avgLatency}ms</span>
      ),
    },
    { key: 'p95Latency', label: 'P95', align: 'right', render: (row) => <span className="mono-text text-[#A1A1AA]">{row.p95Latency}ms</span> },
    {
      key: 'errorRate',
      label: 'Error %',
      align: 'right',
      render: (row) => <span className={`mono-text ${row.errorRate >= 3 ? 'text-[#EF4444]' : row.errorRate >= 2 ? 'text-[#F59E0B]' : 'text-[#A1A1AA]'}`}>{row.errorRate}%</span>,
    },
    {
      key: 'status',
      label: 'Health',
      align: 'right',
      render: (row) => {
        const badgeMap = {
          healthy: 'border-[#22C55E]/25 bg-[#22C55E]/10 text-[#22C55E]',
          warning: 'border-[#F59E0B]/25 bg-[#F59E0B]/10 text-[#F59E0B]',
          critical: 'border-[#EF4444]/25 bg-[#EF4444]/10 text-[#EF4444]',
        };
        return <span className={`inline-flex rounded border px-2 py-0.5 text-[11px] font-medium capitalize ${badgeMap[row.status]}`}>{row.status}</span>;
      },
    },
  ];

  if (!isDemo && !loading && !error && realEndpoints.length === 0) {
    return <div className="py-6"><EmptyWorkspace hasProjects={true} projectName={activeProject?.name || ''} /></div>;
  }

  return (
    <div className="space-y-5 animate-fade-in">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-[#FAFAFA] sm:text-2xl">Endpoints</h1>
        <p className="mt-1 text-sm text-[#A1A1AA]">Grouped by HTTP method and normalized route pattern ({timeRange}).</p>
      </div>

      {error && <div className="rounded-lg border border-[#EF4444]/30 bg-[#EF4444]/10 px-4 py-3 text-xs text-[#FCA5A5]">{error}</div>}
      {!isDemo && (
        <RetentionBanner
          exceedsRetention={retentionMeta.exceeds && timeRange === '30d'}
          range={timeRange}
          retentionDays={retentionMeta.days}
        />
      )}

      <div className="card-surface flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1 sm:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#71717A]" />
            <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search endpoint path..." className="input-field pl-9" />
          </div>
          <div className="flex items-center gap-1 rounded-lg border border-[#27272A] bg-[#09090B] p-1">
            {['ALL', 'GET', 'POST', 'PUT', 'DELETE'].map((m) => (
              <button key={m} type="button" onClick={() => setMethodFilter(m)} className={`mono-text rounded px-2.5 py-1 text-xs transition-colors ${methodFilter === m ? 'bg-[#8B5CF6] text-white' : 'text-[#A1A1AA] hover:text-[#FAFAFA]'}`}>{m}</button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-[#71717A]">Sort:</span>
          {[['requests', 'Requests'], ['avgLatency', 'Avg Time'], ['errorRate', 'Error %'], ['p95Latency', 'P95']].map(([key, label]) => (
            <button key={key} type="button" onClick={() => toggleSort(key)} className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 transition-colors ${sortBy === key ? 'border-[#8B5CF6]/50 bg-[#8B5CF6]/15 text-[#FAFAFA]' : 'border-[#27272A] bg-[#09090B] text-[#A1A1AA] hover:text-[#FAFAFA]'}`}>
              {label} <ArrowUpDown className="h-3 w-3" />
            </button>
          ))}
        </div>
      </div>

      <div className="card-surface overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-12 text-sm text-[#A1A1AA]"><Loader2 className="h-4 w-4 animate-spin text-[#8B5CF6]" /> Loading endpoints...</div>
        ) : (
          <DataTable columns={columns} rows={rows} />
        )}
      </div>
    </div>
  );
}
