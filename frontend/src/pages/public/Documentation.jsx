import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Copy, Check, BookOpen, Terminal, Info, Search } from 'lucide-react';
import { sdkCodeSnippet } from '../../data/mockData';

const configSnippet = `{
  apiKey: process.env.TRACEPILOT_API_KEY,         // Generated in Dashboard -> API Keys
  endpoint: 'http://localhost:5000/api/ingest/events',
  environment: process.env.NODE_ENV || 'development',
  version: '1.0.0',                               // Optional release tag
  batchSize: 25,                                  // Max 100 events per POST
  flushIntervalMs: 3000,                          // Background flush timer
  maxQueueSize: 500,                              // Drops oldest if collector is down
  timeoutMs: 4000,                                // AbortController fetch timeout
  maxRetries: 2,                                  // Retries on network/5xx only (0-3)
  captureStack: false,                            // Opt-in sanitized stack traces
  captureHealth: true,                            // Process CPU, RSS, heap, event loop
  healthIntervalMs: 30000,                        // Minimum 5000ms
  ignoreRoutes: ['/favicon.ico'],
  onError: (err) => console.warn(err.message),
}`;

const metricsList = [
  {
    title: 'Average Response Time',
    desc: 'Mean latency across all requests to an endpoint. Helpful as a baseline, though outliers can distort it.',
  },
  {
    title: 'P95 & P99 Latency',
    desc: '95% (or 99%) of requests finish faster than this value. Reveals slow tail experiences hidden by averages.',
  },
  {
    title: 'Error Rate',
    desc: 'Percentage of HTTP responses returning 4xx or 5xx status codes out of total requests in the selected window.',
  },
  {
    title: 'Event Loop Delay',
    desc: 'Node.js mean histogram lag showing how long queued callbacks wait before running. Spikes point to synchronous blocking.',
  },
  {
    title: 'Mongoose Operation Metadata',
    desc: 'Tracks model name, operation (find, save, aggregate, etc.), duration, and success/failure without storing documents or query values. (COLLSCAN examples appear only in Demo Mode.)',
  },
  {
    title: 'Deployment Regression',
    desc: 'Compares equal before/after windows around a release marker to highlight slower routes or elevated errors.',
  },
];

const tocItems = [
  { id: 'doc-start', label: '1. Getting Started' },
  { id: 'doc-install', label: '2. Installation Guide' },
  { id: 'doc-express', label: '3. Express Integration' },
  { id: 'doc-config', label: '4. SDK Configuration' },
  { id: 'doc-metrics', label: '5. Monitoring Metrics' },
];

export default function Documentation() {
  const [copiedBlock, setCopiedBlock] = useState('');
  const [filterText, setFilterText] = useState('');
  const timerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  async function copy(text, id) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Ignore clipboard failures in restricted environments
    }
    setCopiedBlock(id);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setCopiedBlock(''), 1600);
  }

  const filteredMetrics = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    if (!q) return metricsList;
    return metricsList.filter(
      (m) => m.title.toLowerCase().includes(q) || m.desc.toLowerCase().includes(q)
    );
  }, [filterText]);

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex flex-col justify-between gap-4 border-b border-border pb-6 lg:flex-row lg:items-end">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-secondary/30 bg-secondary/10 px-3 py-1 text-xs font-medium text-secondary-text">
            <BookOpen className="h-3.5 w-3.5" />
            Documentation · Local SDK Guide
          </div>
          <h1 className="mt-3 text-2xl font-semibold tracking-tight text-text sm:text-3xl">
            TracePilot Documentation
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-text-muted">
            Learn how TracePilot instruments Node.js &amp; Express.js applications, installs the
            local SDK, and computes telemetry metrics.
          </p>
        </div>

        <div className="relative w-full lg:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-text-subtle" />
          <input
            type="text"
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            placeholder="Filter metrics guide..."
            aria-label="Filter documentation metrics"
            className="input-field pl-9 text-xs"
          />
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-[200px_minmax(0,1fr)]">
        {/* Sticky section outline */}
        <aside className="hidden lg:block">
          <nav aria-label="Documentation sections" className="sticky top-24 space-y-1">
            <p className="px-2.5 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-text-subtle">
              On this page
            </p>
            {tocItems.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                className="block rounded-lg px-2.5 py-1.5 text-xs font-medium text-text-muted transition-colors hover:bg-surface-hover hover:text-text"
              >
                {item.label}
              </a>
            ))}
          </nav>
        </aside>

        <div className="min-w-0 max-w-3xl space-y-6">
          {/* SDK Notice */}
          <div className="flex items-start gap-3 rounded-xl border border-primary/30 bg-primary/10 p-4 text-sm">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary-text" />
            <div className="text-xs leading-relaxed text-text-muted">
              <strong className="text-text">Local SDK Package:</strong> TracePilot&apos;s backend,
              real-time analytics, error tracking, server health, Mongoose monitoring, alerts, and
              deployment comparison are all live. The{' '}
              <code className="mono-text text-secondary-text">@tracepilot/express</code> SDK lives
              locally in <code className="mono-text text-text">sdk/</code> and is{' '}
              <strong className="text-text">not published to npm</strong>.
            </div>
          </div>

          {/* 1. Getting Started */}
          <section id="doc-start" className="card-surface scroll-mt-24 space-y-3 p-6">
            <h2 className="text-lg font-semibold text-text">1. Getting Started</h2>
            <p className="text-sm leading-relaxed text-text-muted">
              TracePilot uses an Express middleware to intercept incoming HTTP requests, compute
              monotonic duration via{' '}
              <code className="mono-text text-text">res.on(&apos;finish&apos;)</code>, and send
              non-blocking batches to your MongoDB-backed collector API.
            </p>
            <ol className="list-decimal space-y-1.5 pl-5 text-sm text-text-muted">
              <li>Create a project in the TracePilot dashboard (demo sample: ShopAPI).</li>
              <li>Generate a project API key under the API Keys page and store it once safely.</li>
              <li>
                Install the local middleware (
                <code className="mono-text text-text">npm install ../TracePilot/sdk</code>) and
                mount it before your routes.
              </li>
              <li>Inspect live streams, slow endpoints, grouped errors, and version diffs.</li>
            </ol>
          </section>

          {/* 2. Installation Guide */}
          <section id="doc-install" className="card-surface scroll-mt-24 space-y-3 p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-semibold text-text">2. Installation Guide</h2>
              <span className="rounded border border-border bg-surface-inset px-2 py-0.5 text-[10px] font-medium uppercase text-text-subtle">
                Local Package · Not on npm
              </span>
            </div>
            <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-surface-inset px-4 py-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <Terminal className="h-4 w-4 shrink-0 text-primary-text" />
                <code className="mono-text truncate text-xs text-text">
                  npm install ../TracePilot/sdk
                </code>
              </div>
              <button
                type="button"
                onClick={() => copy('npm install ../TracePilot/sdk', 'install')}
                className="inline-flex shrink-0 items-center gap-1 rounded px-2 py-1 text-xs font-medium text-text-muted hover:bg-surface-hover hover:text-text"
                aria-label="Copy SDK install command"
              >
                {copiedBlock === 'install' ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-success-text" />
                    <span className="text-success-text">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
          </section>

          {/* 3. Express Integration */}
          <section id="doc-express" className="card-surface scroll-mt-24 overflow-hidden">
            <div className="flex items-center justify-between border-b border-border px-6 py-4">
              <h2 className="text-lg font-semibold text-text">3. Express.js Integration Example</h2>
              <button
                type="button"
                onClick={() => copy(sdkCodeSnippet, 'sdk')}
                className="btn-secondary px-2.5 py-1 text-xs"
              >
                {copiedBlock === 'sdk' ? (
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
            <pre className="mono-text overflow-x-auto bg-surface-inset p-5 text-xs leading-6 text-code">
              <code>{sdkCodeSnippet}</code>
            </pre>
          </section>

          {/* 4. Configuration */}
          <section id="doc-config" className="card-surface scroll-mt-24 overflow-hidden">
            <div className="flex items-center justify-between border-b border-border px-6 py-4">
              <h2 className="text-lg font-semibold text-text">4. Configuration Options</h2>
              <button
                type="button"
                onClick={() => copy(configSnippet, 'cfg')}
                className="btn-secondary px-2.5 py-1 text-xs"
              >
                {copiedBlock === 'cfg' ? (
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
            <pre className="mono-text overflow-x-auto bg-surface-inset p-5 text-xs leading-6 text-code">
              <code>{configSnippet}</code>
            </pre>
          </section>

          {/* 5. Understanding Metrics */}
          <section id="doc-metrics" className="card-surface scroll-mt-24 space-y-4 p-6">
            <h2 className="text-lg font-semibold text-text">5. Understanding Monitoring Metrics</h2>
            {filteredMetrics.length === 0 ? (
              <p className="py-4 text-center text-xs text-text-subtle">
                No metric guides match &ldquo;{filterText}&rdquo;.
              </p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {filteredMetrics.map((item) => (
                  <div
                    key={item.title}
                    className="rounded-lg border border-border bg-surface-inset p-4"
                  >
                    <h3 className="text-sm font-semibold text-text">{item.title}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-text-muted">{item.desc}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
