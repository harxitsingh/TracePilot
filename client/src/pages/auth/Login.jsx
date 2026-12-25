import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, ArrowRight, Loader2, ShieldCheck } from 'lucide-react';
import Logo from '../../components/common/Logo';
import { useAuth } from '../../context/AuthContext';
import { getApiErrorMessage } from '../../services/api';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { login, loginAsDemo } = useAuth();
  const navigate = useNavigate();

  function validateForm() {
    if (!email.trim()) return 'Please enter your email address.';
    if (!email.includes('@') || !email.includes('.')) return 'Please enter a valid email address.';
    if (password.length < 8) return 'Password must be at least 8 characters.';
    return '';
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const validationError = validateForm();
    if (validationError) {
      setError(validationError);
      return;
    }

    setError('');
    setLoading(true);
    try {
      await login({ email: email.trim(), password, remember });
      navigate('/dashboard');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Invalid email or password.'));
    } finally {
      setLoading(false);
    }
  }

  function handleDemoLogin() {
    setError('');
    loginAsDemo();
    navigate('/dashboard');
  }

  return (
    <div className="grid min-h-screen bg-[#09090B] lg:grid-cols-2">
      {/* Left Split Panel */}
      <div className="relative hidden flex-col justify-between overflow-hidden border-r border-[#27272A] bg-[#0D0D10] p-10 lg:flex">
        <div className="hero-grid pointer-events-none absolute inset-0 opacity-60" />
        <div className="relative">
          <Link to="/">
            <Logo size={28} />
          </Link>
        </div>

        <div className="relative max-w-md">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#22D3EE]/30 bg-[#22D3EE]/10 px-3 py-1 text-xs text-[#22D3EE]">
            <ShieldCheck className="h-3.5 w-3.5" />
            HTTP-Only Cookie Authentication
          </span>
          <h2 className="mt-5 text-3xl font-semibold leading-tight tracking-tight text-[#FAFAFA]">
            Pinpoint slow endpoints before users feel them.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#A1A1AA]">
            Explore the ShopAPI demo workspace with real-time simulated API traces, MongoDB
            query insights, and version-to-version latency diffs.
          </p>

          <div className="mt-8 rounded-xl border border-[#27272A] bg-[#141417] p-4">
            <div className="flex items-center justify-between text-xs">
              <span className="mono-text text-[#A1A1AA]">GET /api/services</span>
              <span className="mono-text text-[#22C55E]">200 OK · 94ms</span>
            </div>
            <div className="mt-2.5 flex items-center justify-between text-xs">
              <span className="mono-text text-[#A1A1AA]">POST /api/orders</span>
              <span className="mono-text text-[#F59E0B]">201 Created · 284ms</span>
            </div>
            <div className="mt-2.5 flex items-center justify-between text-xs">
              <span className="mono-text text-[#A1A1AA]">POST /api/payments</span>
              <span className="mono-text text-[#EF4444]">504 Timeout · 3012ms</span>
            </div>
          </div>
        </div>

        <p className="relative text-xs text-[#71717A]">
          Passwords are hashed with bcryptjs on the server and JWT tokens live in HTTP-only cookies.
        </p>
      </div>

      {/* Right Auth Form */}
      <div className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md animate-fade-up">
          <div className="mb-8 lg:hidden">
            <Link to="/">
              <Logo size={26} />
            </Link>
          </div>

          <h1 className="text-2xl font-semibold tracking-tight text-[#FAFAFA]">Welcome back</h1>
          <p className="mt-1.5 text-sm text-[#A1A1AA]">
            Sign in to your TracePilot account to continue.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            {error && (
              <div className="rounded-lg border border-[#EF4444]/30 bg-[#EF4444]/10 px-3 py-2 text-xs text-[#FCA5A5]">
                {error}
              </div>
            )}

            <div>
              <label htmlFor="login-email" className="label-text">
                Email address
              </label>
              <input
                id="login-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="input-field"
                autoComplete="email"
              />
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label htmlFor="login-password" className="text-xs font-medium text-[#A1A1AA]">
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  className="text-xs text-[#8B5CF6] hover:text-[#A78BFA]"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="input-field pr-10"
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#71717A] hover:text-[#FAFAFA]"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-xs text-[#A1A1AA]">
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-[#27272A] bg-[#09090B] accent-[#8B5CF6]"
              />
              Keep me signed in for 7 days
            </label>

            <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  Sign In
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          <div className="my-5 flex items-center gap-3 text-xs text-[#71717A]">
            <span className="h-px flex-1 bg-[#27272A]" />
            <span>OR</span>
            <span className="h-px flex-1 bg-[#27272A]" />
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={handleDemoLogin}
            className="btn-secondary w-full py-2.5"
          >
            Continue with Demo Login (ShopAPI)
          </button>

          <p className="mt-6 text-center text-xs text-[#A1A1AA]">
            Don&apos;t have an account?{' '}
            <Link to="/register" className="font-medium text-[#8B5CF6] hover:text-[#A78BFA]">
              Create one
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
