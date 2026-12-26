import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ShieldAlert } from 'lucide-react';
import Logo from '../../components/common/Logo';
import ThemeToggleButton from '../../components/common/ThemeToggle';

export default function ResetPassword() {
  return (
    <div className="grid min-h-screen bg-bg text-text lg:grid-cols-2">
      <div className="relative hidden flex-col justify-between overflow-hidden border-r border-border bg-bg-subtle p-10 lg:flex">
        <div className="hero-grid pointer-events-none absolute inset-0 opacity-70" />
        <Link to="/" className="relative inline-flex rounded-md">
          <Logo size={28} />
        </Link>
        <div className="relative max-w-md">
          <h2 className="text-3xl font-semibold text-text">Authenticated password updates.</h2>
          <p className="mt-3 text-sm leading-relaxed text-text-muted">
            Tokenized email reset links are disabled while no SMTP transport is configured.
            Updating your password from Settings immediately invalidates prior sessions via JWT{' '}
            <code className="mono-text text-text">tokenVersion</code>.
          </p>
        </div>
        <p className="relative text-xs text-text-subtle">TracePilot · Account Security</p>
      </div>

      <div className="relative flex flex-col justify-between p-6 sm:p-10">
        <div className="flex items-center justify-between">
          <Link to="/" className="lg:hidden">
            <Logo size={26} />
          </Link>
          <div className="ml-auto">
            <ThemeToggleButton />
          </div>
        </div>

        <div className="mx-auto my-auto w-full max-w-md py-8">
          <Link
            to="/login"
            className="mb-6 inline-flex items-center gap-1.5 text-xs font-medium text-text-muted hover:text-text"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to login
          </Link>

          <div className="card-surface p-6 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-warning/30 bg-warning/10 text-warning-text">
              <ShieldAlert className="h-6 w-6" />
            </div>
            <h1 className="mt-4 text-xl font-semibold text-text">
              Reset Password Unavailable
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-text-muted">
              Email reset links are not implemented because outbound email delivery is not
              configured. Sign in and go to{' '}
              <span className="font-medium text-text">Dashboard → Settings</span> to change your
              password securely.
            </p>
            <Link to="/login" className="btn-primary mt-6 w-full">
              Return to Login
            </Link>
          </div>
        </div>

        <div />
      </div>
    </div>
  );
}
