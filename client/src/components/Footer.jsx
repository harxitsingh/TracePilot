import React from 'react';
import { Link } from 'react-router-dom';
import Logo from './Logo';

export default function Footer() {
  return (
    <footer className="border-t border-[#27272A] bg-[#09090B]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <Logo size={26} />
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-[#A1A1AA]">
              Application Performance Monitoring designed for Node.js and Express.js developers.
              Real authentication powered by Express, MongoDB, and HTTP-only JWT cookies.
            </p>
            <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-[#27272A] bg-[#141417] px-3 py-1 text-xs text-[#A1A1AA]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#22D3EE]" />
              Built for Node.js &amp; Express.js · Local SDK Available
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#FAFAFA]">
              Product
            </h3>
            <ul className="mt-3 space-y-2.5 text-sm text-[#A1A1AA]">
              <li>
                <a href="/#features" className="hover:text-[#FAFAFA]">
                  Features
                </a>
              </li>
              <li>
                <a href="/#how-it-works" className="hover:text-[#FAFAFA]">
                  How it Works
                </a>
              </li>
              <li>
                <Link to="/demo" className="hover:text-[#FAFAFA]">
                  Live Demo
                </Link>
              </li>
              <li>
                <Link to="/dashboard/deployments" className="hover:text-[#FAFAFA]">
                  Deployment Compare
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#FAFAFA]">
              Resources
            </h3>
            <ul className="mt-3 space-y-2.5 text-sm text-[#A1A1AA]">
              <li>
                <Link to="/docs" className="hover:text-[#FAFAFA]">
                  Documentation
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-[#FAFAFA]">
                  Sign In
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-[#FAFAFA]">
                  Create Account
                </Link>
              </li>
              <li>
                <Link to="/dashboard/live-requests" className="hover:text-[#FAFAFA]">
                  Request Stream
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-[#27272A] pt-6 text-xs text-[#71717A] sm:flex-row sm:items-center">
          <p>© 2026 TracePilot. Built as a student engineering project (MERN roadmap).</p>
          <p className="mono-text">Local SDK: npm install ../TracePilot/sdk · Not published to npm</p>
        </div>
      </div>
    </footer>
  );
}
