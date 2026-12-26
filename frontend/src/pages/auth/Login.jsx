import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Eye, EyeOff, ArrowRight, Loader2, ShieldCheck } from 'lucide-react';
import Logo from '../../components/common/Logo';
import ThemeToggleButton from '../../components/common/ThemeToggle';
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
  const location = useLocation();
  const redirectTo =
    typeof location.state?.from === 'string' && location.state.from.startsWith('/dashboard')
      ? location.state.from
      : '/dashboard';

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
      navigate(redirectTo, { replace: true });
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
    <div className="grid min-h-screen bg-bg text-text lg:grid-cols-2">
      {/* Left Split Panel */}
      <div className="relative hidden flex-col justify-between overflow-hidden border-r border-border bg-bg-subtle p-10 lg:flex">
        <div className="hero-grid pointer-events-none absolute inset-0 opacity-70" />
        <div className="relative">
          <Link to="/" className="inline-flex rounded-md">
            <Logo size={28} />
          </Link>
        </div>

        <div className="relative max-w-md">
          <span className="inline-flex items-center gap-2 rounded-full border border-secondary/30 bg-secondary/10 px-3 py-1 text-xs font-medium text-secondary-text">
            <ShieldCheck className="h-3.5 w-3.5" />
            HTTP-Only Cookie Authentication
          </span>
          <h2 className="mt-5 text-3xl font-semibold leading-tight tracking-tight text-text">
            Pinpoint slow endpoints before users feel them.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-text-muted">
            Monitor live Express.js traffic, inspect grouped 5xx errors, track Mongoose query
            timings, and compare deployments across equal windows.
          </p>

          <div className="card-surface mt-8 space-y-2.5 p-4 text-xs">
            <div className="flex items-center justify-between">
              <span className="mono-text text-text-muted">GET /api/services</span>
              <span className="mono-text font-medium text-success-text">200 OK · 94ms</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="mono-text text-text-muted">POST /api/orders</span>
              <span className="mono-text font-medium text-warning-text">201 Created · 284ms</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="mono-text text-text-muted">POST /api/payments</span>
              <span className="mono-text font-medium text-danger-text">504 Timeout · 3012ms</span>
            </div>
          </div>
        </div>

        <p className="relative text-xs text-text-subtle">
          Passwords are hashed with bcryptjs on the server and JWT sessions live in HTTP-only cookies.
        </p>
      </div>

      {/* Right Auth Form */}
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
          <h1 className="text-2xl font-semibold tracking-tight text-text">Welcome back</h1>
          <p className="mt-1.5 text-sm text-text-muted">
            Sign in to your TracePilot account to continue.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            {error && (
              <div
                role="alert"
                className="rounded-lg border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-xs text-danger-text"
              >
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
                required
              />
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label htmlFor="login-password" className="text-xs font-medium text-text-muted">
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  className="text-xs font-medium text-primary-text hover:underline"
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
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-text-subtle transition-colors hover:text-text"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-xs text-text-muted">
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-border bg-surface-inset accent-primary"
              />
              Keep me signed in for 7 days
            </label>

            <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Signing in...
                </>
              ) : (
                <>
                  Sign In
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          <div className="my-5 flex items-center gap-3 text-xs text-text-subtle">
            <span className="h-px flex-1 bg-border" />
            <span>OR</span>
            <span className="h-px flex-1 bg-border" />
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={handleDemoLogin}
            className="btn-secondary w-full py-2.5"
          >
            Continue with Demo Workspace (ShopAPI)
          </button>

          <p className="mt-6 text-center text-xs text-text-muted">
            Don&apos;t have an account?{' '}
            <Link to="/register" className="font-medium text-primary-text hover:underline">
              Create one
            </Link>
          </p>
        </div>

        <div className="text-center text-[11px] text-text-subtle lg:text-left">
          Protected by CSRF origin verification &amp; rate limiting
        </div>
      </div>
    </div>
  );
}
