import React from 'react';
import { Link } from 'react-router-dom';
import Logo from '../common/Logo';

export default function Footer() {
  return (
    <footer className="border-t border-border bg-bg">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <Logo size={26} />
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-text-muted">
              Open-source-friendly Application Performance Monitoring built for Node.js and
              Express.js APIs with MongoDB Atlas persistence and Socket.IO telemetry streaming.
            </p>
            <p className="mono-text mt-4 text-xs text-text-subtle">
              Stack: React · Express · MongoDB Atlas · Socket.IO · @tracepilot/express
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-text">Product</h3>
            <ul className="mt-3 space-y-2.5 text-sm text-text-muted">
              <li>
                <Link to="/#features" className="transition-colors hover:text-text">
                  Features
                </Link>
              </li>
              <li>
                <Link to="/#how-it-works" className="transition-colors hover:text-text">
                  How it Works
                </Link>
              </li>
              <li>
                <Link to="/demo" className="transition-colors hover:text-text">
                  Interactive Demo
                </Link>
              </li>
              <li>
                <Link to="/dashboard/deployments" className="transition-colors hover:text-text">
                  Deployment Comparison
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-text">Resources</h3>
            <ul className="mt-3 space-y-2.5 text-sm text-text-muted">
              <li>
                <Link to="/docs" className="transition-colors hover:text-text">
                  Documentation
                </Link>
              </li>
              <li>
                <Link to="/login" className="transition-colors hover:text-text">
                  Sign In
                </Link>
              </li>
              <li>
                <Link to="/register" className="transition-colors hover:text-text">
                  Create Account
                </Link>
              </li>
              <li>
                <Link to="/dashboard/live-requests" className="transition-colors hover:text-text">
                  Live Request Stream
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-border pt-6 text-xs text-text-subtle sm:flex-row sm:items-center">
          <p>© 2026 TracePilot. Node.js &amp; Express.js APM Platform.</p>
          <p className="mono-text">Local SDK: npm install ../TracePilot/sdk · Not published to npm</p>
        </div>
      </div>
    </footer>
  );
}
