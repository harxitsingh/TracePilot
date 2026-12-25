import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ShieldAlert } from 'lucide-react';
import Logo from '../../components/common/Logo';

export default function ResetPassword() {
  return (
    <div className="grid min-h-screen bg-[#09090B] lg:grid-cols-2">
      <div className="relative hidden flex-col justify-between border-r border-[#27272A] bg-[#0D0D10] p-10 lg:flex">
        <div className="hero-grid pointer-events-none absolute inset-0 opacity-60" />
        <Link to="/" className="relative">
          <Logo size={28} />
        </Link>
        <div className="relative max-w-md">
          <h2 className="text-3xl font-semibold text-[#FAFAFA]">Secure password updates.</h2>
          <p className="mt-3 text-sm leading-relaxed text-[#A1A1AA]">
            Link-based password resets are unavailable until email recovery is configured. Signed-in
            users can change their password directly in Settings.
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
            <ShieldAlert className="mx-auto h-10 w-10 text-[#F59E0B]" />
            <h1 className="mt-4 text-xl font-semibold text-[#FAFAFA]">
              Reset Password Unavailable
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#A1A1AA]">
              Email reset links are not implemented yet. To change an existing account password,
              sign in and go to <span className="text-[#FAFAFA]">Dashboard → Settings</span>.
            </p>
            <Link to="/login" className="btn-primary mt-6 w-full">
              Return to Login
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
