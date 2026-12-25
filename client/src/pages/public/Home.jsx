import React, { useState } from 'react';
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
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  Cell,
} from 'recharts';
import Navbar from '../../components/navigation/Navbar';
import Footer from '../../components/navigation/Footer';
import { RequestVolumeChart, ResponseTimeChart } from '../../components/charts/Charts';
import { MethodBadge, StatusBadge } from '../../components/common/DataTable';
import {
  getMetricsByRange,
  sdkCodeSnippet,
  faqItems,
  deploymentVersions,
  initialEndpoints,
} from '../../data/mockData';

const miniSparkline = [
  { v: 18 }, { v: 24 }, { v: 22 }, { v: 36 }, { v: 29 }, { v: 42 }, { v: 38 }, { v: 48 },
];
const miniBars = [
  { v: 32, c: '#22C55E' }, { v: 18, c: '#22D3EE' }, { v: 64, c: '#F59E0B' },
  { v: 24, c: '#8B5CF6' }, { v: 82, c: '#EF4444' }, { v: 40, c: '#22C55E' },
];
const miniDb = [
  { v: 18 }, { v: 12 }, { v: 44 }, { v: 28 }, { v: 92 }, { v: 35 }, { v: 16 },
];

export default function Home() {
  const [copiedInstall, setCopiedInstall] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [previewRange, setPreviewRange] = useState('24h');
  const [openFaq, setOpenFaq] = useState(0);

  const previewData = getMetricsByRange(previewRange, 'shopapi');
  const v1 = deploymentVersions[0];
  const v2 = deploymentVersions[2];
  const comparisonRows = [
    { name: 'POST /api/auth/login', before: v1.metrics['POST /api/auth/login'], after: v2.metrics['POST /api/auth/login'] },
    { name: 'GET /api/services', before: v1.metrics['GET /api/services'], after: v2.metrics['GET /api/services'] },
    { name: 'POST /api/orders', before: v1.metrics['POST /api/orders'], after: v2.metrics['POST /api/orders'] },
    { name: 'GET /api/orders/:id', before: v1.metrics['GET /api/orders/:id'], after: v2.metrics['GET /api/orders/:id'] },
  ];

  async function copyText(text, setter) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Fallback ignored in restricted environments
    }
    setter(true);
    setTimeout(() => setter(false), 1800);
  }

  return (
    <div className="min-h-screen bg-[#09090B] text-[#FAFAFA]">
      <Navbar />

      {/* HERO SECTION */}
      <section className="relative overflow-hidden border-b border-[#27272A]/70">
        <div className="hero-grid pointer-events-none absolute inset-0" />
        <div
          className="pointer-events-none absolute left-1/2 top-0 h-[340px] w-[680px] -translate-x-1/2 rounded-full opacity-20 blur-3xl"
          style={{ background: 'radial-gradient(circle, #8B5CF6 0%, transparent 70%)' }}
        />

        <div className="relative mx-auto max-w-7xl px-4 pb-16 pt-20 sm:px-6 sm:pt-24 lg:px-8 lg:pb-24">
          <div className="mx-auto max-w-3xl text-center animate-fade-up">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#27272A] bg-[#141417] px-3 py-1 text-xs text-[#A1A1AA]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#22D3EE]" />
              <span>Built for Node.js &amp; Express.js</span>
            </div>

            <h1 className="text-4xl font-semibold tracking-tight text-[#FAFAFA] sm:text-6xl sm:leading-[1.08]">
              See every request.
              <br />
              <span className="text-[#A1A1AA]">Understand every slowdown.</span>
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-[#A1A1AA] sm:text-lg">
              Monitor API performance, investigate errors, and discover bottlenecks in your
              Node.js applications from one unified dashboard.
            </p>

            {/* Primary CTAs */}
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link to="/register" className="btn-primary w-full px-5 py-2.5 sm:w-auto">
                Get Started Free
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/demo" className="btn-secondary w-full px-5 py-2.5 sm:w-auto">
                <Play className="h-3.5 w-3.5 text-[#22D3EE]" />
                Explore Live Demo
              </Link>
            </div>

            {/* Install Command Preview */}
            <div className="mx-auto mt-7 flex max-w-md items-center justify-between gap-3 rounded-lg border border-[#27272A] bg-[#141417] px-3.5 py-2.5">
              <div className="flex min-w-0 items-center gap-2.5 text-left">
                <Terminal className="h-4 w-4 shrink-0 text-[#8B5CF6]" />
                <code className="mono-text truncate text-xs text-[#FAFAFA]">
                  npm install ../TracePilot/sdk
                </code>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <span className="hidden rounded bg-[#27272A] px-1.5 py-0.5 text-[10px] text-[#A1A1AA] sm:inline">
                  Local SDK
                </span>
                <button
                  type="button"
                  onClick={() => copyText('npm install ../TracePilot/sdk', setCopiedInstall)}
                  className="rounded-md p-1.5 text-[#A1A1AA] transition-colors hover:bg-[#1B1B1F] hover:text-[#FAFAFA]"
                  aria-label="Copy install command"
                >
                  {copiedInstall ? (
                    <Check className="h-3.5 w-3.5 text-[#22C55E]" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* INTERACTIVE DASHBOARD PREVIEW (Real React Components + Recharts) */}
          <div className="animate-fade-up-delay mx-auto mt-14 max-w-6xl overflow-hidden rounded-2xl border border-[#27272A] bg-[#101013] shadow-2xl">
            {/* Mock Browser / App Chrome */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#27272A] bg-[#141417] px-4 py-3">
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#3F3F46]" />
                  <span className="h-2.5 w-2.5 rounded-full bg-[#3F3F46]" />
                  <span className="h-2.5 w-2.5 rounded-full bg-[#3F3F46]" />
                </div>
                <span className="mono-text rounded border border-[#27272A] bg-[#09090B] px-2.5 py-0.5 text-[11px] text-[#A1A1AA]">
                  app.tracepilot.dev / shopapi / overview
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded bg-[#22D3EE]/10 px-2 py-0.5 text-[10px] font-medium text-[#22D3EE]">
                  Interactive Mock Preview
                </span>
                <div className="flex items-center rounded-md border border-[#27272A] bg-[#09090B] p-0.5">
                  {['1h', '24h', '7d'].map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setPreviewRange(r)}
                      className={`mono-text rounded px-2 py-0.5 text-[11px] transition-colors ${
                        previewRange === r
                          ? 'bg-[#8B5CF6] text-white'
                          : 'text-[#71717A] hover:text-[#FAFAFA]'
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="p-4 sm:p-6">
              {/* Mini KPI Row */}
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <div className="rounded-xl border border-[#27272A] bg-[#141417] p-4">
                  <p className="text-[11px] text-[#A1A1AA]">Total Requests</p>
                  <p className="mono-text mt-1.5 text-xl font-semibold text-[#FAFAFA]">
                    {previewData.kpis.totalRequests.toLocaleString()}
                  </p>
                  <p className="mono-text mt-1 text-[11px] text-[#22C55E]">
                    {previewData.kpis.totalRequestsDelta}
                  </p>
                </div>
                <div className="rounded-xl border border-[#27272A] bg-[#141417] p-4">
                  <p className="text-[11px] text-[#A1A1AA]">Avg Response Time</p>
                  <p className="mono-text mt-1.5 text-xl font-semibold text-[#FAFAFA]">
                    {previewData.kpis.avgLatency}ms
                  </p>
                  <p className="mono-text mt-1 text-[11px] text-[#22C55E]">
                    {previewData.kpis.avgLatencyDelta}
                  </p>
                </div>
                <div className="rounded-xl border border-[#27272A] bg-[#141417] p-4">
                  <p className="text-[11px] text-[#A1A1AA]">Error Rate</p>
                  <p className="mono-text mt-1.5 text-xl font-semibold text-[#FAFAFA]">
                    {previewData.kpis.errorRate}%
                  </p>
                  <p className="mono-text mt-1 text-[11px] text-[#22C55E]">
                    {previewData.kpis.errorRateDelta}
                  </p>
                </div>
                <div className="rounded-xl border border-[#27272A] bg-[#141417] p-4">
                  <p className="text-[11px] text-[#A1A1AA]">P95 Latency</p>
                  <p className="mono-text mt-1.5 text-xl font-semibold text-[#FAFAFA]">
                    {previewData.kpis.p95Latency}ms
                  </p>
                  <p className="mono-text mt-1 text-[11px] text-[#F59E0B]">
                    {previewData.kpis.p95LatencyDelta}
                  </p>
                </div>
              </div>

              {/* Dual Live Charts */}
              <div className="mt-4 grid gap-4 lg:grid-cols-2">
                <div className="rounded-xl border border-[#27272A] bg-[#141417] p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <p className="text-xs font-medium text-[#FAFAFA]">Request Volume</p>
                    <span className="mono-text text-[11px] text-[#71717A]">ShopAPI · {previewRange}</span>
                  </div>
                  <RequestVolumeChart data={previewData.requestVolume} height={210} />
                </div>
                <div className="rounded-xl border border-[#27272A] bg-[#141417] p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <p className="text-xs font-medium text-[#FAFAFA]">Response Latency (Avg vs P95)</p>
                    <span className="mono-text text-[11px] text-[#71717A]">milliseconds</span>
                  </div>
                  <ResponseTimeChart data={previewData.responseTime} height={210} />
                </div>
              </div>

              {/* Compact Endpoints Preview */}
              <div className="mt-4 overflow-x-auto rounded-xl border border-[#27272A] bg-[#141417]">
                <table className="w-full min-w-[520px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#27272A] text-[10px] uppercase tracking-wider text-[#71717A]">
                      <th className="px-4 py-2.5">Method</th>
                      <th className="px-4 py-2.5">Sample Endpoint</th>
                      <th className="px-4 py-2.5 text-right">Avg Time</th>
                      <th className="px-4 py-2.5 text-right">Error Rate</th>
                      <th className="px-4 py-2.5 text-right">Sample Code</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#27272A]/70">
                    {initialEndpoints.slice(0, 4).map((ep, idx) => (
                      <tr key={ep.id} className="hover:bg-[#1B1B1F]/60">
                        <td className="px-4 py-2.5">
                          <MethodBadge method={ep.method} />
                        </td>
                        <td className="mono-text px-4 py-2.5 text-[#FAFAFA]">{ep.path}</td>
                        <td className="mono-text px-4 py-2.5 text-right text-[#A1A1AA]">
                          {ep.avgLatency}ms
                        </td>
                        <td className="mono-text px-4 py-2.5 text-right text-[#A1A1AA]">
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
          <p className="mono-text text-xs font-medium uppercase tracking-wider text-[#8B5CF6]">
            Capabilities
          </p>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight text-[#FAFAFA] sm:text-4xl">
            Observability built for Express backends
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#A1A1AA] sm:text-base">
            Every view focuses on the practical signals backend engineers actually check when an
            API slows down or returns 5xx errors.
          </p>
        </div>

        <div className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {/* 1. Real-time API monitoring */}
          <div className="card-interactive flex flex-col justify-between p-5">
            <div>
              <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#27272A] bg-[#8B5CF6]/10 text-[#8B5CF6]">
                <Activity className="h-4 w-4" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-[#FAFAFA]">Real-time API monitoring</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#A1A1AA]">
                Inspect incoming HTTP requests with method, path, status code, duration, and
                inspectable request details.
              </p>
            </div>
            <div className="mt-5 h-16 rounded-lg border border-[#27272A] bg-[#09090B] p-2">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={miniSparkline}>
                  <Area type="monotone" dataKey="v" stroke="#8B5CF6" strokeWidth={1.8} fill="#8B5CF6" fillOpacity={0.18} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* 2. Error tracking */}
          <div className="card-interactive flex flex-col justify-between p-5">
            <div>
              <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#27272A] bg-[#EF4444]/10 text-[#EF4444]">
                <AlertTriangle className="h-4 w-4" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-[#FAFAFA]">Error tracking</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#A1A1AA]">
                Group recurring failures by endpoint, view stack traces, count occurrences, and
                mark issues resolved.
              </p>
            </div>
            <div className="mt-5 space-y-1.5 rounded-lg border border-[#27272A] bg-[#09090B] p-2.5 text-[11px]">
              <div className="flex items-center justify-between">
                <span className="mono-text text-[#EF4444]">PaymentTimeoutError</span>
                <StatusBadge code={504} />
              </div>
              <div className="flex items-center justify-between">
                <span className="mono-text text-[#F59E0B]">TokenExpiredError</span>
                <StatusBadge code={401} />
              </div>
            </div>
          </div>

          {/* 3. Performance analytics */}
          <div className="card-interactive flex flex-col justify-between p-5">
            <div>
              <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#27272A] bg-[#22D3EE]/10 text-[#22D3EE]">
                <Gauge className="h-4 w-4" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-[#FAFAFA]">Performance analytics</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#A1A1AA]">
                Track average, P95, and P99 latency trends so tail-latency spikes never hide behind
                averages.
              </p>
            </div>
            <div className="mt-5 h-16 rounded-lg border border-[#27272A] bg-[#09090B] p-2">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={miniSparkline}>
                  <Line type="monotone" dataKey="v" stroke="#22D3EE" strokeWidth={1.8} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* 4. Database monitoring */}
          <div className="card-interactive flex flex-col justify-between p-5">
            <div>
              <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#27272A] bg-[#8B5CF6]/10 text-[#8B5CF6]">
                <Database className="h-4 w-4" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-[#FAFAFA]">Database monitoring</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#A1A1AA]">
                Track Mongoose operation durations, failures, and heavy models without storing
                documents or query values.
              </p>
            </div>
            <div className="mt-5 h-16 rounded-lg border border-[#27272A] bg-[#09090B] p-2">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={miniDb}>
                  <Bar dataKey="v" radius={[2, 2, 0, 0]}>
                    {miniDb.map((d, i) => (
                      <Cell key={i} fill={d.v > 40 ? '#EF4444' : '#8B5CF6'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* 5. Server health */}
          <div className="card-interactive flex flex-col justify-between p-5">
            <div>
              <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#27272A] bg-[#22C55E]/10 text-[#22C55E]">
                <Server className="h-4 w-4" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-[#FAFAFA]">Server health</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#A1A1AA]">
                Watch CPU load, memory footprint, Node.js event loop lag, and process uptime in one
                clean panel.
              </p>
            </div>
            <div className="mt-5 space-y-2 rounded-lg border border-[#27272A] bg-[#09090B] p-3">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-[#A1A1AA]">CPU</span>
                <span className="mono-text text-[#FAFAFA]">42%</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-[#27272A]">
                <div className="h-1.5 w-[42%] rounded-full bg-[#8B5CF6]" />
              </div>
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-[#A1A1AA]">Memory</span>
                <span className="mono-text text-[#FAFAFA]">70%</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-[#27272A]">
                <div className="h-1.5 w-[70%] rounded-full bg-[#22D3EE]" />
              </div>
            </div>
          </div>

          {/* 6. Regression detection */}
          <div className="card-interactive flex flex-col justify-between p-5">
            <div>
              <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#27272A] bg-[#22D3EE]/10 text-[#22D3EE]">
                <GitCompareArrows className="h-4 w-4" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-[#FAFAFA]">
                Performance regression detection
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#A1A1AA]">
                Compare any two releases side by side to catch slowdowns before they affect every
                user in production.
              </p>
            </div>
            <div className="mt-5 h-16 rounded-lg border border-[#27272A] bg-[#09090B] p-2">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={miniBars}>
                  <Bar dataKey="v" radius={[2, 2, 0, 0]}>
                    {miniBars.map((d, i) => (
                      <Cell key={i} fill={d.c} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how-it-works" className="border-y border-[#27272A]/70 bg-[#0D0D10]">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="mono-text text-xs font-medium uppercase tracking-wider text-[#22D3EE]">
              Workflow
            </p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-[#FAFAFA] sm:text-4xl">
              From request to root cause in three steps
            </h2>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {[
              {
                step: '01',
                title: 'Add the Express middleware',
                desc: 'Mount the lightweight local @tracepilot/express middleware before your routes with your project API key.',
              },
              {
                step: '02',
                title: 'Capture request telemetry',
                desc: 'Each request records method, route, status code, duration, and errors without blocking your API response cycle.',
              },
              {
                step: '03',
                title: 'Inspect, compare, and resolve',
                desc: 'Open TracePilot to trace slow endpoints, spot database bottlenecks, and verify release regressions across versions.',
              },
            ].map((item) => (
              <div key={item.step} className="card-surface p-6">
                <span className="mono-text text-xs font-semibold text-[#8B5CF6]">
                  STEP {item.step}
                </span>
                <h3 className="mt-3 text-lg font-semibold text-[#FAFAFA]">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#A1A1AA]">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SDK INTEGRATION CODE PREVIEW */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#8B5CF6]/30 bg-[#8B5CF6]/10 px-2.5 py-1 text-[11px] font-medium text-[#A78BFA]">
              Local SDK · Not published to npm
            </span>
            <h2 className="mt-4 text-3xl font-semibold tracking-tight text-[#FAFAFA] sm:text-4xl">
              Drop-in setup for Node.js &amp; Express.js
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#A1A1AA] sm:text-base">
              TracePilot is designed so instrumenting an existing Express API takes only a few lines
              of readable JavaScript. No complex agents or config files.
            </p>
            <ul className="mt-6 space-y-2.5 text-sm text-[#A1A1AA]">
              <li className="flex items-center gap-2.5">
                <Check className="h-4 w-4 text-[#22C55E]" />
                Zero changes required to existing route handlers
              </li>
              <li className="flex items-center gap-2.5">
                <Check className="h-4 w-4 text-[#22C55E]" />
                Environment and project tagging built in
              </li>
              <li className="flex items-center gap-2.5">
                <Check className="h-4 w-4 text-[#22C55E]" />
                Designed for MongoDB + Mongoose visibility
              </li>
            </ul>
            <Link to="/docs" className="btn-secondary mt-7">
              Read Integration Guide
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="overflow-hidden rounded-xl border border-[#27272A] bg-[#0E0E11]">
            <div className="flex items-center justify-between border-b border-[#27272A] bg-[#141417] px-4 py-2.5">
              <span className="mono-text text-xs text-[#A1A1AA]">server.js</span>
              <button
                type="button"
                onClick={() => copyText(sdkCodeSnippet, setCopiedCode)}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#27272A] bg-[#09090B] px-2.5 py-1 text-[11px] text-[#A1A1AA] hover:text-[#FAFAFA]"
              >
                {copiedCode ? (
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
            <pre className="mono-text overflow-x-auto p-4 text-xs leading-6 text-[#D4D4D8]">
              <code>{sdkCodeSnippet}</code>
            </pre>
          </div>
        </div>
      </section>

      {/* PERFORMANCE COMPARISON SECTION */}
      <section className="border-y border-[#27272A]/70 bg-[#0D0D10]">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="grid items-center gap-10 lg:grid-cols-2">
            <div className="order-2 lg:order-1">
              <div className="overflow-hidden rounded-xl border border-[#27272A] bg-[#141417]">
                <div className="flex items-center justify-between border-b border-[#27272A] px-4 py-3">
                  <span className="mono-text text-xs text-[#FAFAFA]">
                    Version 1.0 → Version 2.0
                  </span>
                  <span className="text-[11px] text-[#71717A]">Sample ShopAPI data</span>
                </div>
                <div className="divide-y divide-[#27272A]">
                  {comparisonRows.map((row) => {
                    const diff = row.after - row.before;
                    const pct = Math.round((diff / row.before) * 100);
                    const improved = diff < 0;
                    return (
                      <div key={row.name} className="flex items-center justify-between gap-4 px-4 py-3.5">
                        <div>
                          <p className="mono-text text-xs font-medium text-[#FAFAFA]">{row.name}</p>
                          <p className="mono-text mt-0.5 text-[11px] text-[#71717A]">
                            {row.before}ms → {row.after}ms
                          </p>
                        </div>
                        <span
                          className={`mono-text inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium ${
                            improved
                              ? 'bg-[#22C55E]/10 text-[#22C55E]'
                              : 'bg-[#EF4444]/10 text-[#EF4444]'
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
              <p className="mono-text text-xs font-medium uppercase tracking-wider text-[#8B5CF6]">
                Release Intelligence
              </p>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight text-[#FAFAFA] sm:text-4xl">
                Catch regressions between deployments
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#A1A1AA] sm:text-base">
                Every deploy changes performance. TracePilot lets you compare two versions endpoint
                by endpoint—highlighting faster routes in green and slowdowns in red.
              </p>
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
          <p className="mono-text text-xs font-medium uppercase tracking-wider text-[#22D3EE]">
            FAQ
          </p>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight text-[#FAFAFA]">
            Common questions
          </h2>
        </div>

        <div className="mt-10 divide-y divide-[#27272A] rounded-xl border border-[#27272A] bg-[#141417]">
          {faqItems.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={item.question}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-medium text-[#FAFAFA] hover:bg-[#1B1B1F]/60"
                >
                  <span>{item.question}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-[#71717A] transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-[#8B5CF6]' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="animate-fade-in px-5 pb-4 text-sm leading-relaxed text-[#A1A1AA]">
                    {item.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="border-t border-[#27272A] bg-[#0D0D10]">
        <div className="mx-auto max-w-5xl px-4 py-20 text-center sm:px-6 lg:px-8">
          <h2 className="text-3xl font-semibold tracking-tight text-[#FAFAFA] sm:text-4xl">
            Explore the monitoring dashboard now
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-[#A1A1AA] sm:text-base">
            Create an account secured by MongoDB and HTTP-only cookies, or jump into the isolated
            ShopAPI demo workspace to preview charts and live request streaming.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link to="/demo" className="btn-primary w-full px-6 py-2.5 sm:w-auto">
              Open Live Demo
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link to="/register" className="btn-secondary w-full px-6 py-2.5 sm:w-auto">
              Create Account
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
