import React, { useState } from 'react';
import { Copy, Check, BookOpen, Terminal, Info } from 'lucide-react';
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

export default function Documentation() {
  const [copiedBlock, setCopiedBlock] = useState('');

  async function copy(text, id) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Ignore clipboard failures
    }
    setCopiedBlock(id);
    setTimeout(() => setCopiedBlock(''), 1600);
  }

  return (
    <div className="max-w-4xl space-y-8 animate-fade-in">
      <div>
        <div className="inline-flex items-center gap-2 rounded-full border border-[#22D3EE]/30 bg-[#22D3EE]/10 px-3 py-1 text-xs text-[#22D3EE]">
          <BookOpen className="h-3.5 w-3.5" />
          Documentation · Local SDK Guide
        </div>
        <h1 className="mt-3 text-2xl font-semibold tracking-tight text-[#FAFAFA] sm:text-3xl">
          TracePilot Documentation
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[#A1A1AA]">
          Learn how TracePilot monitors Node.js and Express.js APIs, how to install the local SDK,
          and what each performance metric means.
        </p>
      </div>

      {/* Planned SDK Notice */}
      <div className="flex items-start gap-3 rounded-xl border border-[#8B5CF6]/30 bg-[#8B5CF6]/10 p-4 text-sm">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#A78BFA]" />
        <div className="text-xs leading-relaxed text-[#E4E4E7]">
          <strong className="text-[#FAFAFA]">Local SDK Package:</strong> TracePilot&apos;s backend,
          real-time analytics, error tracking, server health, Mongoose monitoring, alerts, and
          deployment comparison are all live. The{' '}
          <code className="mono-text text-[#22D3EE]">@tracepilot/express</code> SDK lives locally in{' '}
          <code className="mono-text text-[#FAFAFA]">sdk/</code> and is{' '}
          <strong className="text-[#FAFAFA]">not published to npm</strong>.
        </div>
      </div>

      {/* Getting Started */}
      <section className="card-surface space-y-3 p-6">
        <h2 className="text-lg font-semibold text-[#FAFAFA]">1. Getting Started</h2>
        <p className="text-sm leading-relaxed text-[#A1A1AA]">
          TracePilot is built around a simple pipeline: an Express middleware intercepts every
          incoming request, measures how long the response takes using{' '}
          <code className="mono-text text-[#FAFAFA]">res.on(&apos;finish&apos;)</code>, and sends
          non-blocking telemetry batches to a MongoDB-backed collector API.
        </p>
        <ol className="list-decimal space-y-1.5 pl-5 text-sm text-[#A1A1AA]">
          <li>Create a project in the TracePilot dashboard (demo sample: ShopAPI).</li>
          <li>Generate a project API key under the API Keys page.</li>
          <li>Install the local Express middleware (<code className="mono-text text-[#FAFAFA]">npm install ../TracePilot/sdk</code>) and attach it before your routes.</li>
          <li>Inspect requests, slow endpoints, errors, and version comparisons.</li>
        </ol>
      </section>

      {/* Installation Guide */}
      <section className="card-surface space-y-3 p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-[#FAFAFA]">2. Installation Guide</h2>
          <span className="rounded bg-[#27272A] px-2 py-0.5 text-[10px] font-medium uppercase text-[#A1A1AA]">
            Local Package · Not on npm
          </span>
        </div>
        <div className="flex items-center justify-between rounded-lg border border-[#27272A] bg-[#09090B] px-4 py-3">
          <div className="flex items-center gap-2.5">
            <Terminal className="h-4 w-4 text-[#8B5CF6]" />
            <code className="mono-text text-xs text-[#FAFAFA]">
              npm install ../TracePilot/sdk
            </code>
          </div>
          <button
            type="button"
            onClick={() => copy('npm install ../TracePilot/sdk', 'install')}
            className="text-[#A1A1AA] hover:text-[#FAFAFA]"
            aria-label="Copy command"
          >
            {copiedBlock === 'install' ? (
              <Check className="h-4 w-4 text-[#22C55E]" />
            ) : (
              <Copy className="h-4 w-4" />
            )}
          </button>
        </div>
      </section>

      {/* Express Integration Example */}
      <section className="card-surface overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#27272A] px-6 py-4">
          <h2 className="text-lg font-semibold text-[#FAFAFA]">3. Express.js Integration Example</h2>
          <button
            type="button"
            onClick={() => copy(sdkCodeSnippet, 'sdk')}
            className="btn-secondary px-2.5 py-1 text-xs"
          >
            {copiedBlock === 'sdk' ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#22C55E]" /> Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" /> Copy
              </>
            )}
          </button>
        </div>
        <pre className="mono-text overflow-x-auto bg-[#09090B] p-5 text-xs leading-6 text-[#D4D4D8]">
          <code>{sdkCodeSnippet}</code>
        </pre>
      </section>

      {/* Configuration */}
      <section className="card-surface overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#27272A] px-6 py-4">
          <h2 className="text-lg font-semibold text-[#FAFAFA]">4. Configuration Options</h2>
          <button
            type="button"
            onClick={() => copy(configSnippet, 'cfg')}
            className="btn-secondary px-2.5 py-1 text-xs"
          >
            {copiedBlock === 'cfg' ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#22C55E]" /> Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" /> Copy
              </>
            )}
          </button>
        </div>
        <pre className="mono-text overflow-x-auto bg-[#09090B] p-5 text-xs leading-6 text-[#D4D4D8]">
          <code>{configSnippet}</code>
        </pre>
      </section>

      {/* Understanding Metrics */}
      <section className="card-surface space-y-4 p-6">
        <h2 className="text-lg font-semibold text-[#FAFAFA]">5. Understanding Monitoring Metrics</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {[
            {
              title: 'Average Response Time',
              desc: 'Mean latency across all requests to an endpoint. Helpful for quick overview, though outliers can distort it.',
            },
            {
              title: 'P95 & P99 Latency',
              desc: '95% (or 99%) of requests finish faster than this value. Reveals slow tail experiences hidden by averages.',
            },
            {
              title: 'Error Rate',
              desc: 'Percentage of HTTP responses returning 4xx or 5xx status codes out of total requests in a window.',
            },
            {
              title: 'Event Loop Delay',
              desc: 'How long Node.js waits before executing queued callbacks. High lag means synchronous code is blocking the server.',
            },
            {
              title: 'Mongoose Operation Metadata',
              desc: 'Tracks model name, operation (find, save, aggregate, etc.), duration, and success/failure without storing documents or query values. (COLLSCAN examples appear only in Demo Mode.)',
            },
            {
              title: 'Deployment Regression',
              desc: 'Occurs when a newer version increases endpoint latency compared to a baseline release.',
            },
          ].map((item) => (
            <div key={item.title} className="rounded-lg border border-[#27272A] bg-[#09090B] p-4">
              <h3 className="text-sm font-semibold text-[#FAFAFA]">{item.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-[#A1A1AA]">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
