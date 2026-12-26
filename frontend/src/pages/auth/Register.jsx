import React, { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, ArrowRight, Loader2, Check } from 'lucide-react';
import Logo from '../../components/common/Logo';
import ThemeToggleButton from '../../components/common/ThemeToggle';
import { useAuth } from '../../context/AuthContext';
import { getApiErrorMessage } from '../../services/api';

function evaluatePasswordStrength(pw) {
  if (!pw) return { score: 0, label: '', colorClass: 'bg-border' };
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (pw.length >= 12) score += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1;
  if (/\d/.test(pw) || /[^A-Za-z0-9]/.test(pw)) score += 1;

  if (score <= 1) return { score: 1, label: 'Weak — use 8+ chars with letters & numbers', colorClass: 'bg-danger' };
  if (score <= 2) return { score: 2, label: 'Fair — add uppercase or symbols', colorClass: 'bg-warning' };
  if (score === 3) return { score: 3, label: 'Good password strength', colorClass: 'bg-secondary' };
  return { score: 4, label: 'Strong password', colorClass: 'bg-success' };
}

export default function Register() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { register, loginAsDemo } = useAuth();
  const navigate = useNavigate();

  const strength = useMemo(() => evaluatePasswordStrength(password), [password]);

  function validateForm() {
    if (name.trim().length < 2) return 'Please enter your full name (at least 2 characters).';
    if (!email.includes('@') || !email.includes('.')) return 'Please enter a valid email address.';
    if (password.length < 8) return 'Password must be at least 8 characters.';
    if (password !== confirmPassword) return 'Passwords do not match.';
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
      await register({ name: name.trim(), email: email.trim(), password });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not create account. Please try again.'));
    } finally {
      setLoading(false);
    }
  }

  function handleDemoLogin() {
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
          <h2 className="text-3xl font-semibold leading-tight tracking-tight text-text">
            Built for backend clarity and faster root-cause debugging.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-text-muted">
            Create a TracePilot workspace backed by Express.js, MongoDB Atlas, bcryptjs, and
            HTTP-only JWT session cookies.
          </p>
          <ul className="mt-6 space-y-3 text-sm text-text">
            {[
              'Passwords hashed with bcryptjs before saving',
              'Sessions stored in HTTP-only cookies (no localStorage JWT)',
              'SHA-256-only API key storage with instant revocation',
              'Isolated Demo Mode available anytime to explore ShopAPI',
            ].map((item) => (
              <li key={item} className="flex items-center gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-success/15 text-success-text">
                  <Check className="h-3 w-3" />
                </span>
                <span className="text-text-muted">{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-text-subtle">
          Real-time analytics, error tracking, alerts, and local SDK included.
        </p>
      </div>

      {/* Right Form */}
      <div className="relative flex flex-col justify-between p-6 sm:p-10">
        <div className="flex items-center justify-between">
          <Link to="/" className="lg:hidden">
            <Logo size={26} />
          </Link>
          <div className="ml-auto">
            <ThemeToggleButton />
          </div>
        </div>

        <div className="mx-auto my-auto w-full max-w-md py-6">
          <h1 className="text-2xl font-semibold tracking-tight text-text">Create account</h1>
          <p className="mt-1.5 text-sm text-text-muted">
            Set up your TracePilot account to monitor your Node.js and Express.js services.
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
              <label htmlFor="reg-name" className="label-text">
                Full name
              </label>
              <input
                id="reg-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your full name"
                className="input-field"
                autoComplete="name"
                required
              />
            </div>

            <div>
              <label htmlFor="reg-email" className="label-text">
                Email address
              </label>
              <input
                id="reg-email"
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
              <label htmlFor="reg-password" className="label-text">
                Password
              </label>
              <div className="relative">
                <input
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="input-field pr-10"
                  autoComplete="new-password"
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
              {password && (
                <div className="mt-2 space-y-1">
                  <div className="grid grid-cols-4 gap-1" aria-hidden="true">
                    {[1, 2, 3, 4].map((step) => (
                      <span
                        key={step}
                        className={`h-1 rounded-full ${
                          strength.score >= step ? strength.colorClass : 'bg-border'
                        }`}
                      />
                    ))}
                  </div>
                  <p className="text-[11px] text-text-subtle">{strength.label}</p>
                </div>
              )}
            </div>

            <div>
              <label htmlFor="reg-confirm" className="label-text">
                Confirm password
              </label>
              <input
                id="reg-confirm"
                type={showPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter your password"
                className="input-field"
                autoComplete="new-password"
                required
              />
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Creating account...
                </>
              ) : (
                <>
                  Create Account
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          <button
            type="button"
            disabled={loading}
            onClick={handleDemoLogin}
            className="btn-secondary mt-3 w-full py-2.5"
          >
            Skip &amp; Try Demo Workspace
          </button>

          <p className="mt-6 text-center text-xs text-text-muted">
            Already have an account?{' '}
            <Link to="/login" className="font-medium text-primary-text hover:underline">
              Sign in
            </Link>
          </p>
        </div>

        <div className="text-center text-[11px] text-text-subtle lg:text-left">
          Requires Node.js backend running for account creation
        </div>
      </div>
    </div>
  );
}
