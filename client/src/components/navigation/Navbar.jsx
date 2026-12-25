import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X, ArrowRight } from 'lucide-react';
import Logo from '../common/Logo';
import { useAuth } from '../../context/AuthContext';

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { isAuthenticated } = useAuth();
  const location = useLocation();
  const isHome = location.pathname === '/';

  const navLinks = [
    { label: 'Features', href: isHome ? '#features' : '/#features', external: false },
    { label: 'How it Works', href: isHome ? '#how-it-works' : '/#how-it-works', external: false },
    { label: 'Documentation', to: '/docs' },
    { label: 'Live Demo', to: '/demo' },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-[#27272A]/80 bg-[#09090B]/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link to="/" className="flex items-center focus:outline-none">
          <Logo size={28} />
        </Link>

        {/* Desktop links */}
        <nav className="hidden items-center gap-7 md:flex" aria-label="Primary navigation">
          {navLinks.map((item) =>
            item.to ? (
              <Link
                key={item.label}
                to={item.to}
                className="text-sm text-[#A1A1AA] transition-colors hover:text-[#FAFAFA]"
              >
                {item.label}
              </Link>
            ) : (
              <a
                key={item.label}
                href={item.href}
                className="text-sm text-[#A1A1AA] transition-colors hover:text-[#FAFAFA]"
              >
                {item.label}
              </a>
            )
          )}
        </nav>

        {/* Desktop auth CTAs */}
        <div className="hidden items-center gap-3 md:flex">
          {isAuthenticated ? (
            <Link to="/dashboard" className="btn-primary">
              Open Dashboard
              <ArrowRight className="h-4 w-4" />
            </Link>
          ) : (
            <>
              <Link to="/login" className="btn-ghost">
                Login
              </Link>
              <Link to="/register" className="btn-primary">
                Get Started
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#27272A] text-[#A1A1AA] hover:text-[#FAFAFA] md:hidden"
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="animate-fade-in border-t border-[#27272A] bg-[#09090B] px-4 py-4 md:hidden">
          <nav className="flex flex-col gap-1">
            {navLinks.map((item) =>
              item.to ? (
                <Link
                  key={item.label}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm text-[#A1A1AA] hover:bg-[#141417] hover:text-[#FAFAFA]"
                >
                  {item.label}
                </Link>
              ) : (
                <a
                  key={item.label}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm text-[#A1A1AA] hover:bg-[#141417] hover:text-[#FAFAFA]"
                >
                  {item.label}
                </a>
              )
            )}
          </nav>
          <div className="mt-4 flex flex-col gap-2 border-t border-[#27272A] pt-4">
            {isAuthenticated ? (
              <Link
                to="/dashboard"
                onClick={() => setMobileOpen(false)}
                className="btn-primary w-full"
              >
                Open Dashboard
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="btn-secondary w-full"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="btn-primary w-full"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
