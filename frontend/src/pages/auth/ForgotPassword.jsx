import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, MailWarning } from 'lucide-react';
import Logo from '../../components/common/Logo';
import ThemeToggleButton from '../../components/common/ThemeToggle';

export default function ForgotPassword() {
  return (
    <div className="grid min-h-screen bg-bg text-text lg:grid-cols-2">
      <div className="relative hidden flex-col justify-between overflow-hidden border-r border-border bg-bg-subtle p-10 lg:flex">
        <div className="hero-grid pointer-events-none absolute inset-0 opacity-70" />
        <Link to="/" className="relative inline-flex rounded-md">
          <Logo size={28} />
        </Link>
        <div className="relative max-w-md">
          <h2 className="text-3xl font-semibold text-text">Email recovery not configured.</h2>
          <p className="mt-3 text-sm leading-relaxed text-text-muted">
            Out-of-band password reset emails require an SMTP or transactional email provider,
            which is not configured in this backend. Signed-in users can change their password
            directly inside Settings.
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
              <MailWarning className="h-6 w-6" />
            </div>
            <h1 className="mt-4 text-xl font-semibold text-text">
              Password Recovery Unavailable
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-text-muted">
              Forgot password via email is not enabled because outbound SMTP recovery is not
              implemented in the backend. Signed-in users can update their password anytime from{' '}
              <span className="font-medium text-text">Dashboard → Settings</span>.
            </p>
            <div className="mt-6 flex flex-col gap-2">
              <Link to="/login" className="btn-primary w-full">
                Return to Login
              </Link>
              <Link to="/demo" className="btn-secondary w-full">
                Explore Demo Workspace
              </Link>
            </div>
          </div>
        </div>

        <div />
      </div>
    </div>
  );
}
