import React, { useState, useRef, useEffect, Suspense, lazy } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  Copy,
  Terminal,
  ChevronDown,
  Activity,
  AlertTriangle,
  Gauge,
  Database,
  Server,
  GitCompareArrows,
  Play,
  ArrowDownRight,
  ArrowUpRight,
  Layers,
  ShieldCheck,
} from 'lucide-react';
import Navbar from '../../components/navigation/Navbar';
import Footer from '../../components/navigation/Footer';
import { MethodBadge, StatusBadge } from '../../components/common/StatusBadge';
import { ChartCardSkeleton } from '../../components/common/Skeleton';
import {
  getMetricsByRange,
  sdkCodeSnippet,
  faqItems,
  deploymentVersions,
  initialEndpoints,
} from '../../data/mockData';

// Lazy-load Recharts preview chunk so initial landing paint remains fast
const LandingPreviewCharts = lazy(() => import('../../components/charts/LandingPreviewCharts'));

const sparkHeights = [30, 42, 36, 62, 48, 76, 66, 90, 74, 96];
const dbBarData = [
  { id: 'b1', pct: 24, warn: false },
  { id: 'b2', pct: 18, warn: false },
  { id: 'b3', pct: 48, warn: false },
  { id: 'b4', pct: 32, warn: false },
  { id: 'b5', pct: 92, warn: true },
  { id: 'b6', pct: 38, warn: false },
  { id: 'b7', pct: 20, warn: false },
];
const deployBars = [
  { id: 'd1', pct: 34, tone: 'bg-success' },
  { id: 'd2', pct: 24, tone: 'bg-secondary' },
  { id: 'd3', pct: 64, tone: 'bg-warning' },
  { id: 'd4', pct: 28, tone: 'bg-primary' },
  { id: 'd5', pct: 84, tone: 'bg-danger' },
  { id: 'd6', pct: 40, tone: 'bg-success' },
];

export default function Home() {
  const [copiedKey, setCopiedKey] = useState('');
  const [previewRange, setPreviewRange] = useState('24h');
  const [openFaq, setOpenFaq] = useState(0);
  const copyTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const previewData = getMetricsByRange(previewRange, 'shopapi');
  const v1 = deploymentVersions[0];
  const v2 = deploymentVersions[2];
  const comparisonRows = [
    { name: 'POST /api/auth/login', before: v1.metrics['POST /api/auth/login'], after: v2.metrics['POST /api/auth/login'] },
    { name: 'GET /api/services', before: v1.metrics['GET /api/services'], after: v2.metrics['GET /api/services'] },
    { name: 'POST /api/orders', before: v1.metrics['POST /api/orders'], after: v2.metrics['POST /api/orders'] },
    { name: 'GET /api/orders/:id', before: v1.metrics['GET /api/orders/:id'], after: v2.metrics['GET /api/orders/:id'] },
  ];

  async function copySnippet(text, key) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Ignore clipboard failures in restricted browser environments
    }
    setCopiedKey(key);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopiedKey(''), 1800);
  }

  return (
    <div className="min-h-screen bg-bg text-text">
      <Navbar />

      {/* HERO SECTION */}
      <section className="relative overflow-hidden border-b border-border/80">
        <div className="hero-grid pointer-events-none absolute inset-0" />

        <div className="relative mx-auto max-w-7xl px-4 pb-16 pt-16 sm:px-6 sm:pt-24 lg:px-8 lg:pb-24">
          <div className="mx-auto max-w-3xl text-center animate-fade-up">
            <p className="mono-text mb-4 text-xs font-semibold uppercase tracking-widest text-primary-text">
              Node.js &amp; Express.js Observability
            </p>

            <h1 className="text-4xl font-semibold tracking-tight text-text sm:text-6xl sm:leading-[1.08]">
              See every request.
              <br />
              <span className="text-text-muted">Understand every slowdown.</span>
            </h1>

            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-text-muted sm:text-lg">
              Monitor Express route latency, inspect fingerprinted 5xx stack traces, trace Mongoose
              database operations, and compare releases in real time.
            </p>

            {/* Primary CTAs */}
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link to="/register" className="btn-primary w-full px-6 py-2.5 sm:w-auto">
                Get Started
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/demo" className="btn-secondary w-full px-6 py-2.5 sm:w-auto">
                <Play className="h-3.5 w-3.5 text-secondary-text" />
                Explore Demo
              </Link>
            </div>

            {/* Install Command Preview */}
            <div className="mx-auto mt-7 flex max-w-md items-center justify-between gap-3 rounded-xl border border-border bg-surface px-3.5 py-2.5 shadow-card">
              <div className="flex min-w-0 items-center gap-2.5 text-left">
                <Terminal className="h-4 w-4 shrink-0 text-primary-text" />
                <code className="mono-text truncate text-xs text-text">
                  npm install ../TracePilot/sdk
                </code>
              </div>
              <button
                type="button"
                onClick={() => copySnippet('npm install ../TracePilot/sdk', 'install')}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-border bg-surface-inset px-2.5 py-1 text-[11px] font-medium text-text-muted transition-colors hover:border-border-strong hover:text-text"
                aria-label="Copy SDK install command"
              >
                {copiedKey === 'install' ? (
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
          </div>

          {/* INTERACTIVE DASHBOARD PREVIEW */}
          <div className="animate-fade-up-delay mx-auto mt-14 max-w-6xl overflow-hidden rounded-2xl border border-border bg-bg-subtle shadow-popover">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-surface px-4 py-3">
              <div className="flex min-w-0 items-center gap-3">
                <div className="hidden items-center gap-1.5 sm:flex" aria-hidden="true">
                  <span className="h-2.5 w-2.5 rounded-full bg-border-strong" />
                  <span className="h-2.5 w-2.5 rounded-full bg-border-strong" />
                  <span className="h-2.5 w-2.5 rounded-full bg-border-strong" />
                </div>
                <span className="mono-text truncate rounded border border-border bg-surface-inset px-2.5 py-0.5 text-[11px] text-text-muted">
                  ShopAPI Demo · Overview
                </span>
              </div>

              <div className="flex items-center gap-2">
                <span className="rounded border border-secondary/30 bg-secondary/10 px-2 py-0.5 text-[10px] font-semibold text-secondary-text">
                  Sample Preview Data
                </span>
                <div className="flex items-center rounded-md border border-border bg-surface-inset p-0.5">
                  {['1h', '24h', '7d'].map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setPreviewRange(r)}
                      aria-pressed={previewRange === r}
                      className={`mono-text rounded px-2 py-0.5 text-[11px] font-medium transition-colors ${
                        previewRange === r
                          ? 'bg-primary text-white'
                          : 'text-text-subtle hover:text-text'
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="p-4 sm:p-6">
              {/* Preview KPI Row */}
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <div className="rounded-xl border border-border bg-surface p-4">
                  <p className="text-[11px] font-medium text-text-muted">Total Requests</p>
                  <p className="mono-text tabular-nums-metric mt-1.5 text-xl font-semibold text-text">
                    {previewData.kpis.totalRequests.toLocaleString()}
                  </p>
                  <p className="mono-text mt-1 text-[11px] text-success-text">
                    {previewData.kpis.totalRequestsDelta}
                  </p>
                </div>
                <div className="rounded-xl border border-border bg-surface p-4">
                  <p className="text-[11px] font-medium text-text-muted">Avg Response Time</p>
                  <p className="mono-text tabular-nums-metric mt-1.5 text-xl font-semibold text-text">
                    {previewData.kpis.avgLatency}ms
                  </p>
                  <p className="mono-text mt-1 text-[11px] text-success-text">
                    {previewData.kpis.avgLatencyDelta}
                  </p>
                </div>
                <div className="rounded-xl border border-border bg-surface p-4">
                  <p className="text-[11px] font-medium text-text-muted">Error Rate</p>
                  <p className="mono-text tabular-nums-metric mt-1.5 text-xl font-semibold text-text">
                    {previewData.kpis.errorRate}%
                  </p>
                  <p className="mono-text mt-1 text-[11px] text-success-text">
                    {previewData.kpis.errorRateDelta}
                  </p>
                </div>
                <div className="rounded-xl border border-border bg-surface p-4">
                  <p className="text-[11px] font-medium text-text-muted">P95 Latency</p>
                  <p className="mono-text tabular-nums-metric mt-1.5 text-xl font-semibold text-text">
                    {previewData.kpis.p95Latency}ms
                  </p>
                  <p className="mono-text mt-1 text-[11px] text-warning-text">
                    {previewData.kpis.p95LatencyDelta}
                  </p>
                </div>
              </div>

              {/* Dual Lazy Charts */}
              <Suspense
                fallback={
                  <div className="mt-4 grid gap-4 lg:grid-cols-2">
                    <ChartCardSkeleton heightClass="h-[210px]" />
                    <ChartCardSkeleton heightClass="h-[210px]" />
                  </div>
                }
              >
                <LandingPreviewCharts previewData={previewData} previewRange={previewRange} />
              </Suspense>

              {/* Compact Endpoints Preview */}
              <div className="mt-4 overflow-x-auto rounded-xl border border-border bg-surface">
                <table className="w-full min-w-[520px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-border bg-surface-inset text-[10px] font-semibold uppercase tracking-wider text-text-subtle">
                      <th scope="col" className="px-4 py-2.5">Method</th>
                      <th scope="col" className="px-4 py-2.5">Sample Endpoint</th>
                      <th scope="col" className="px-4 py-2.5 text-right">Avg Time</th>
                      <th scope="col" className="px-4 py-2.5 text-right">Error Rate</th>
                      <th scope="col" className="px-4 py-2.5 text-right">Sample Code</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/70">
                    {initialEndpoints.slice(0, 4).map((ep, idx) => (
                      <tr key={ep.id} className="hover:bg-surface-hover/70">
                        <td className="px-4 py-2.5">
                          <MethodBadge method={ep.method} />
                        </td>
                        <td className="mono-text px-4 py-2.5 text-text">{ep.path}</td>
                        <td className="mono-text tabular-nums-metric px-4 py-2.5 text-right text-text-muted">
                          {ep.avgLatency}ms
                        </td>
                        <td className="mono-text tabular-nums-metric px-4 py-2.5 text-right text-text-muted">
                          {ep.errorRate}%
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <StatusBadge code={idx === 3 ? 500 : 200} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FEATURES SECTION */}
      <section id="features" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="mono-text text-xs font-semibold uppercase tracking-wider text-primary-text">
            Capabilities
          </p>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight text-text sm:text-4xl">
            Observability built for Express backends
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-text-muted sm:text-base">
            Focused telemetry signals that help backend engineers pinpoint slow routes, recurring
            exceptions, database stalls, and release regressions.
          </p>
        </div>

        <div className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {/* 1. Real-time HTTP traces */}
          <div className="card-interactive flex flex-col justify-between p-5">
            <div>
              <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-primary/10 text-primary-text">
                <Activity className="h-4 w-4" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-text">Real-time request stream</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-text-muted">
                Capture method, normalized Express route, status code, monotonic duration, and trace
                ID over Socket.IO without blocking responses.
              </p>
            </div>
            <div
              className="mt-5 flex h-14 items-end gap-1.5 rounded-lg border border-border bg-surface-inset p-2.5"
              aria-hidden="true"
            >
              {sparkHeights.map((h, i) => (
                <span
                  key={i}
                  className="flex-1 rounded-sm bg-primary/65"
                  style={{ height: `${h}%` }}
                />
              ))}
            </div>
          </div>

          {/* 2. Error tracking */}
          <div className="card-interactive flex flex-col justify-between p-5">
            <div>
              <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-danger/10 text-danger-text">
                <AlertTriangle className="h-4 w-4" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-text">SHA-256 error grouping</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-text-muted">
                Deterministically fingerprint exceptions by type, route, and sanitized frame, count
                occurrences, and resolve or reopen issues.
              </p>
            </div>
            <div className="mt-5 space-y-1.5 rounded-lg border border-border bg-surface-inset p-2.5 text-[11px]">
              <div className="flex items-center justify-between gap-2">
                <span className="mono-text truncate text-danger-text">PaymentTimeoutError</span>
                <StatusBadge code={504} />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="mono-text truncate text-warning-text">TokenExpiredError</span>
                <StatusBadge code={401} />
              </div>
            </div>
          </div>

          {/* 3. Tail latency analytics */}
          <div className="card-interactive flex flex-col justify-between p-5">
            <div>
              <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-secondary/10 text-secondary-text">
                <Gauge className="h-4 w-4" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-text">Tail latency percentiles</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-text-muted">
                Track Average, P95, and P99 latencies across time buckets so worst-case outliers
                never hide behind averages.
              </p>
            </div>
            <div className="mt-5 grid grid-cols-3 gap-2 rounded-lg border border-border bg-surface-inset p-2.5 text-center text-xs">
              <div>
                <p className="text-[10px] text-text-subtle">AVG</p>
                <p className="mono-text font-semibold text-secondary-text">142ms</p>
              </div>
              <div>
                <p className="text-[10px] text-text-subtle">P95</p>
                <p className="mono-text font-semibold text-primary-text">294ms</p>
              </div>
              <div>
                <p className="text-[10px] text-text-subtle">P99</p>
                <p className="mono-text font-semibold text-danger-text">418ms</p>
              </div>
            </div>
          </div>

          {/* 4. Database monitoring */}
          <div className="card-interactive flex flex-col justify-between p-5">
            <div>
              <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-primary/10 text-primary-text">
                <Database className="h-4 w-4" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-text">Mongoose operation metadata</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-text-muted">
                Record model name, operation, duration, and success/failure via Mongoose hooks
                without capturing documents or filter values.
              </p>
            </div>
            <div
              className="mt-5 flex h-14 items-end gap-1.5 rounded-lg border border-border bg-surface-inset p-2.5"
              aria-hidden="true"
            >
              {dbBarData.map((b) => (
                <span
                  key={b.id}
                  className={`flex-1 rounded-sm ${b.warn ? 'bg-danger' : 'bg-primary'}`}
                  style={{ height: `${b.pct}%` }}
                />
              ))}
            </div>
          </div>

          {/* 5. Server health */}
          <div className="card-interactive flex flex-col justify-between p-5">
            <div>
              <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-success/10 text-success-text">
                <Server className="h-4 w-4" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-text">Process health heartbeats</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-text-muted">
                Monitor Node.js process CPU, RSS/heap memory, event loop histogram delay, uptime,
                and missing-heartbeat alerts.
              </p>
            </div>
            <div className="mt-5 space-y-2 rounded-lg border border-border bg-surface-inset p-3">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-text-muted">Process CPU</span>
                <span className="mono-text text-text">42%</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-border">
                <div className="h-1.5 w-[42%] rounded-full bg-primary" />
              </div>
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-text-muted">RSS Memory</span>
                <span className="mono-text text-text">70%</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-border">
                <div className="h-1.5 w-[70%] rounded-full bg-secondary" />
              </div>
            </div>
          </div>

          {/* 6. Regression detection */}
          <div className="card-interactive flex flex-col justify-between p-5">
            <div>
              <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-secondary/10 text-secondary-text">
                <GitCompareArrows className="h-4 w-4" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-text">
                Release window comparison
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-text-muted">
                Register deployment markers and compare equal before/after windows for latency,
                error rate, and traffic shifts.
              </p>
            </div>
            <div
              className="mt-5 flex h-14 items-end gap-1.5 rounded-lg border border-border bg-surface-inset p-2.5"
              aria-hidden="true"
            >
              {deployBars.map((b) => (
                <span
                  key={b.id}
                  className={`flex-1 rounded-sm ${b.tone}`}
                  style={{ height: `${b.pct}%` }}
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* HOW THE SDK WORKS */}
      <section id="how-it-works" className="border-y border-border bg-bg-subtle">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="mono-text text-xs font-semibold uppercase tracking-wider text-secondary-text">
              Telemetry Pipeline
            </p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-text sm:text-4xl">
              How the @tracepilot/express SDK works
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-text-muted">
              Zero external dependencies, bounded memory queuing, and non-blocking batched HTTP
              ingestion keep monitoring failures isolated from your API traffic.
            </p>
          </div>

          <div className="mt-12 grid gap-5 md:grid-cols-4">
            {[
              {
                step: '01',
                title: 'Express Middleware',
                desc: 'Attaches an AsyncLocalStorage trace ID and measures response duration via monotonic hrtime on res finish.',
              },
              {
                step: '02',
                title: 'Bounded Batch Queue',
                desc: 'Buffers HTTP, Mongoose, error, and process health events up to maxQueueSize and flushes periodically.',
              },
              {
                step: '03',
                title: 'SHA-256 Ingestion API',
                desc: 'Backend hashes the x-api-key header, links events to your project, and deduplicates retried errors atomically.',
              },
              {
                step: '04',
                title: 'Atlas & Live Socket UI',
                desc: 'Stores time-series metrics in MongoDB Atlas (TTL indexed) and streams live events to authorized dashboard rooms.',
              },
            ].map((item) => (
              <div key={item.step} className="card-surface p-5">
                <span className="mono-text text-xs font-semibold text-primary-text">
                  STEP {item.step}
                </span>
                <h3 className="mt-3 text-base font-semibold text-text">{item.title}</h3>
                <p className="mt-2 text-xs leading-relaxed text-text-muted">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SDK INTEGRATION CODE PREVIEW */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div>
            <p className="mono-text text-xs font-semibold uppercase tracking-wider text-primary-text">
              Drop-In Express Setup
            </p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-text sm:text-4xl">
              Instrument an existing Express app in minutes
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-text-muted sm:text-base">
              Mount the local <code className="mono-text text-text">@tracepilot/express</code>{' '}
              package once before your routes—no route handler rewrites required.
            </p>
            <ul className="mt-6 space-y-2.5 text-sm text-text-muted">
              <li className="flex items-center gap-2.5">
                <Check className="h-4 w-4 shrink-0 text-success-text" />
                Normalizes Express router prefixes and dynamic route params automatically
              </li>
              <li className="flex items-center gap-2.5">
                <Check className="h-4 w-4 shrink-0 text-success-text" />
                Redacts sensitive keys and never stores request/response bodies or cookies
              </li>
              <li className="flex items-center gap-2.5">
                <Check className="h-4 w-4 shrink-0 text-success-text" />
                Includes graceful shutdown flush and bounded retry handling
              </li>
            </ul>
            <Link to="/docs" className="btn-secondary mt-7">
              Read Integration Guide
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="overflow-hidden rounded-xl border border-border bg-surface shadow-card">
            <div className="flex items-center justify-between border-b border-border bg-surface-inset px-4 py-2.5">
              <span className="mono-text text-xs text-text-muted">server.js</span>
              <button
                type="button"
                onClick={() => copySnippet(sdkCodeSnippet, 'sdk')}
                className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 py-1 text-[11px] font-medium text-text-muted transition-colors hover:text-text"
              >
                {copiedKey === 'sdk' ? (
                  <>
                    <Check className="h-3 w-3 text-success-text" />
                    <span className="text-success-text">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" /> Copy
                  </>
                )}
              </button>
            </div>
            <pre className="mono-text overflow-x-auto bg-surface p-4 text-xs leading-6 text-code">
              <code>{sdkCodeSnippet}</code>
            </pre>
          </div>
        </div>
      </section>

      {/* DEPLOYMENT COMPARISON + TECH STACK */}
      <section className="border-y border-border bg-bg-subtle">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="grid items-center gap-10 lg:grid-cols-2">
            <div className="order-2 lg:order-1">
              <div className="overflow-hidden rounded-xl border border-border bg-surface shadow-card">
                <div className="flex items-center justify-between border-b border-border px-4 py-3">
                  <span className="mono-text text-xs font-medium text-text">
                    Version 1.0 → Version 2.0
                  </span>
                  <span className="text-[11px] text-text-subtle">Sample ShopAPI data</span>
                </div>
                <div className="divide-y divide-border">
                  {comparisonRows.map((row) => {
                    const diff = row.after - row.before;
                    const pct = Math.round((diff / row.before) * 100);
                    const improved = diff < 0;
                    return (
                      <div
                        key={row.name}
                        className="flex items-center justify-between gap-4 px-4 py-3.5"
                      >
                        <div>
                          <p className="mono-text text-xs font-medium text-text">{row.name}</p>
                          <p className="mono-text mt-0.5 text-[11px] text-text-subtle">
                            {row.before}ms → {row.after}ms
                          </p>
                        </div>
                        <span
                          className={`mono-text inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium ${
                            improved
                              ? 'bg-success/10 text-success-text'
                              : 'bg-danger/10 text-danger-text'
                          }`}
                        >
                          {improved ? (
                            <ArrowDownRight className="h-3.5 w-3.5" />
                          ) : (
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          )}
                          {diff > 0 ? `+${pct}%` : `${pct}%`}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="order-1 lg:order-2">
              <p className="mono-text text-xs font-semibold uppercase tracking-wider text-primary-text">
                Release Intelligence
              </p>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight text-text sm:text-4xl">
                Compare windows before and after every release
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-text-muted sm:text-base">
                Spot improved and degraded endpoints side by side across equal time windows, and
                review security-first defaults baked into the MERN stack.
              </p>

              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                <div className="card-surface p-3.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-text">
                    <ShieldCheck className="h-4 w-4 text-primary-text" />
                    Security Architecture
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-text-muted">
                    HTTP-only JWT cookies, bcryptjs hashing, CSRF origin checks, and SHA-256-only
                    API key storage.
                  </p>
                </div>
                <div className="card-surface p-3.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-text">
                    <Layers className="h-4 w-4 text-secondary-text" />
                    Clean MERN Stack
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-text-muted">
                    React 18 + Vite + Tailwind + Recharts paired with Node.js, Express, MongoDB
                    Atlas, and Socket.IO.
                  </p>
                </div>
              </div>

              <Link to="/dashboard/deployments" className="btn-primary mt-7">
                Try Deployment Comparison
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ SECTION */}
      <section className="mx-auto max-w-3xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="text-center">
          <p className="mono-text text-xs font-semibold uppercase tracking-wider text-secondary-text">
            FAQ
          </p>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight text-text">
            Frequently asked questions
          </h2>
        </div>

        <div className="mt-10 divide-y divide-border rounded-xl border border-border bg-surface shadow-card">
          {faqItems.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={item.question}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-medium text-text transition-colors hover:bg-surface-hover/60"
                >
                  <span>{item.question}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-text-subtle transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-primary-text' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="animate-fade-in px-5 pb-4 text-sm leading-relaxed text-text-muted">
                    {item.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="border-t border-border bg-bg-subtle">
        <div className="mx-auto max-w-5xl px-4 py-20 text-center sm:px-6 lg:px-8">
          <h2 className="text-3xl font-semibold tracking-tight text-text sm:text-4xl">
            Explore the monitoring workspace
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-text-muted sm:text-base">
            Sign up to connect your Express API to MongoDB Atlas, or explore the isolated ShopAPI
            demo workspace immediately.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link to="/demo" className="btn-primary w-full px-6 py-2.5 sm:w-auto">
              Open Live Demo
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link to="/docs" className="btn-secondary w-full px-6 py-2.5 sm:w-auto">
              View Documentation
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
