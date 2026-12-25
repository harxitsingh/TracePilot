import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, MailWarning } from 'lucide-react';
import Logo from '../../components/common/Logo';

export default function ForgotPassword() {
  return (
    <div className="grid min-h-screen bg-[#09090B] lg:grid-cols-2">
      <div className="relative hidden flex-col justify-between border-r border-[#27272A] bg-[#0D0D10] p-10 lg:flex">
        <div className="hero-grid pointer-events-none absolute inset-0 opacity-60" />
        <Link to="/" className="relative">
          <Logo size={28} />
        </Link>
        <div className="relative max-w-md">
          <h2 className="text-3xl font-semibold text-[#FAFAFA]">Email recovery coming soon.</h2>
          <p className="mt-3 text-sm leading-relaxed text-[#A1A1AA]">
            Email-based password reset tokens require an SMTP/email provider and will be added in a
            future phase. If you are already logged in, you can change your password inside Settings.
          </p>
        </div>
        <p className="relative text-xs text-[#71717A]">TracePilot · Account Security</p>
      </div>

      <div className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md animate-fade-up">
          <Link
            to="/login"
            className="mb-8 inline-flex items-center gap-1.5 text-xs text-[#A1A1AA] hover:text-[#FAFAFA]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to login
          </Link>

          <div className="card-surface p-6 text-center">
            <MailWarning className="mx-auto h-10 w-10 text-[#F59E0B]" />
            <h1 className="mt-4 text-xl font-semibold text-[#FAFAFA]">
              Password Recovery Unavailable
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#A1A1AA]">
              Forgot password via email is not enabled yet because email recovery is planned for a
              later release. Signed-in users can update their password anytime from{' '}
              <span className="text-[#FAFAFA]">Dashboard → Settings</span>.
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
      </div>
    </div>
  );
}
