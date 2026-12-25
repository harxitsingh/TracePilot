import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, ArrowRight, Loader2, Check } from 'lucide-react';
import Logo from '../../components/common/Logo';
import { useAuth } from '../../context/AuthContext';
import { getApiErrorMessage } from '../../services/api';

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

  function validateForm() {
    if (name.trim().length < 2) return 'Please enter your full name.';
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
      navigate('/dashboard');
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
          <h2 className="text-3xl font-semibold leading-tight tracking-tight text-[#FAFAFA]">
            Built for backend clarity and faster debugging.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#A1A1AA]">
            Create a TracePilot account secured by Express.js, MongoDB, bcryptjs, and HTTP-only
            JWT cookies.
          </p>
          <ul className="mt-6 space-y-3 text-sm text-[#D4D4D8]">
            {[
              'Passwords hashed with bcryptjs before saving',
              'Sessions stored in HTTP-only cookies (no localStorage JWT)',
              'Isolated Demo Mode available anytime to explore sample data',
            ].map((item) => (
              <li key={item} className="flex items-center gap-2.5">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#22C55E]/15 text-[#22C55E]">
                  <Check className="h-3 w-3" />
                </span>
                {item}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-[#71717A]">
          Real-time analytics, error tracking, alerts, and local SDK included.
        </p>
      </div>

      {/* Right Form */}
      <div className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md animate-fade-up">
          <div className="mb-8 lg:hidden">
            <Link to="/">
              <Logo size={26} />
            </Link>
          </div>

          <h1 className="text-2xl font-semibold tracking-tight text-[#FAFAFA]">Create account</h1>
          <p className="mt-1.5 text-sm text-[#A1A1AA]">
            Create your TracePilot account to monitor your Node.js and Express.js applications.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            {error && (
              <div className="rounded-lg border border-[#EF4444]/30 bg-[#EF4444]/10 px-3 py-2 text-xs text-[#FCA5A5]">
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
                placeholder="Harshit Singh"
                className="input-field"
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
              />
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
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

          <p className="mt-6 text-center text-xs text-[#A1A1AA]">
            Already have an account?{' '}
            <Link to="/login" className="font-medium text-[#8B5CF6] hover:text-[#A78BFA]">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
