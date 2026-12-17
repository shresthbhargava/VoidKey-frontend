import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { VoidKeyLogo } from '../components/VoidKeyLogo';
import { ArrowRight, AlertCircle, Loader2 } from 'lucide-react';

export const AuthPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialMode = searchParams.get('mode') === 'signup' ? 'signup' : 'login';
  const [mode, setMode] = useState<'login' | 'signup'>(initialMode);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const { login, signup, isAuthenticated, sessionExpired, clearSessionExpired } = useAuth();
  const navigate = useNavigate();

  const backendBase = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080').replace(/\/api\/?$/, '');
  const googleOAuthUrl = `${backendBase}/oauth2/authorization/google`;

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated) {
      navigate('/dashboard', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  // Sync mode with URL search params
  useEffect(() => {
    const urlMode = searchParams.get('mode');
    if (urlMode === 'signup' || urlMode === 'login') {
      setMode(urlMode);
    }
  }, [searchParams]);

  const toggleMode = (newMode: 'login' | 'signup') => {
    setMode(newMode);
    setError(null);
    setSearchParams({ mode: newMode });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email || !password) {
      setError('Please fill in all required fields.');
      return;
    }

    if (mode === 'signup' && !name.trim()) {
      setError('Please enter your full name.');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);

    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        await signup(name, email, password);
      }
      clearSessionExpired();
      navigate('/dashboard', { replace: true });
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Authentication request failed. Please check your network connection.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-[calc(100vh-80px)] w-full flex items-center justify-center py-12 px-4 sm:px-6 overflow-hidden bg-[#0A0A0A]">
      {/* Immersive AI Chromatic Background */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        <img
          src="/colorful-bg.jpg"
          alt="Atmospheric Background"
          className="w-full h-full object-cover opacity-60 scale-105"
        />
        <div className="absolute inset-0 bg-black/45 backdrop-blur-[2px]" />
      </div>

      <div className="relative z-10 max-w-md w-full bg-white rounded-3xl border border-white/30 shadow-2xl p-8 sm:p-10 space-y-8">
        {/* Header with VoidKey Logo & Title */}
        <div className="text-center space-y-3">
          <Link to="/" className="inline-block hover:opacity-80 transition-opacity">
            <VoidKeyLogo size={36} variant="full" color="dark" />
          </Link>
          <div className="pt-2">
            <h1 className="text-2xl font-bold tracking-tight text-neutral-900">
              {mode === 'login' ? 'Welcome back' : 'Create your account'}
            </h1>
            <p className="text-sm text-neutral-500 mt-1">
              {mode === 'login'
                ? 'Sign in to manage your forms and logic trees'
                : 'Start building intelligent conditional forms'}
            </p>
          </div>
        </div>

        {/* Session Expired Notice */}
        {sessionExpired && (
          <div className="p-4 bg-neutral-100 border border-neutral-300 rounded-2xl text-neutral-800 flex items-start gap-3 text-xs">
            <AlertCircle size={16} className="text-neutral-900 shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold text-neutral-950">Session expired</div>
              <div className="text-neutral-600 mt-0.5">
                Your authorization token has expired. Please sign in again to continue.
              </div>
            </div>
          </div>
        )}

        {/* Error State Banner */}
        {error && (
          <div className="p-4 bg-neutral-100 border border-neutral-400 rounded-2xl text-neutral-900 text-xs flex items-start gap-2.5">
            <AlertCircle size={16} className="shrink-0 mt-0.5" />
            <div className="leading-relaxed font-medium">{error}</div>
          </div>
        )}

        {/* 1. Continue with Google Button (Pill-shaped, Authentic Google Logo) */}
        <div className="space-y-3">
          <a
            href={googleOAuthUrl}
            className="w-full flex items-center justify-center gap-3 py-3 px-5 rounded-full border border-neutral-300 bg-white hover:bg-neutral-50 active:scale-[0.99] text-neutral-800 text-sm font-semibold transition-all shadow-xs cursor-pointer hover:border-neutral-400"
          >
            {/* Authentic 4-Color Google G Logo */}
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.99 0 12s.45 3.82 1.25 5.42l4.03-3.15z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
              />
            </svg>
            <span>{mode === 'signup' ? 'Sign up with Google' : 'Continue with Google'}</span>
          </a>

          {/* 2. Visual Divider */}
          <div className="relative flex py-2 items-center">
            <div className="flex-grow border-t border-neutral-200"></div>
            <span className="flex-shrink mx-4 text-xs font-medium text-neutral-400 uppercase tracking-wider">
              or continue with email
            </span>
            <div className="flex-grow border-t border-neutral-200"></div>
          </div>
        </div>

        {/* Mode Toggle Pills */}
        <div className="bg-neutral-100 p-1 rounded-full flex gap-1">
          <button
            type="button"
            onClick={() => toggleMode('login')}
            className={`flex-1 py-2 text-xs font-semibold rounded-full transition-all ${
              mode === 'login'
                ? 'bg-white text-neutral-900 shadow-xs'
                : 'text-neutral-500 hover:text-neutral-900'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => toggleMode('signup')}
            className={`flex-1 py-2 text-xs font-semibold rounded-full transition-all ${
              mode === 'signup'
                ? 'bg-white text-neutral-900 shadow-xs'
                : 'text-neutral-500 hover:text-neutral-900'
            }`}
          >
            Create Account
          </button>
        </div>

        {/* 3. Manual Email/Password Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'signup' && (
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-neutral-700 ml-1">
                Full Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Elena Vance"
                required
                className="w-full px-5 py-3 bg-neutral-50 border border-neutral-200 rounded-full text-sm text-neutral-900 placeholder-neutral-400 focus:bg-white transition-all"
              />
            </div>
          )}

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-neutral-700 ml-1">
              Email Address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="elena@voidkey.io"
              required
              className="w-full px-5 py-3 bg-neutral-50 border border-neutral-200 rounded-full text-sm text-neutral-900 placeholder-neutral-400 focus:bg-white transition-all"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-neutral-700 ml-1">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••"
              required
              className="w-full px-5 py-3 bg-neutral-50 border border-neutral-200 rounded-full text-sm text-neutral-900 placeholder-neutral-400 focus:bg-white transition-all"
            />
            <span className="block text-[11px] text-neutral-400 ml-2">
              Minimum 6 characters
            </span>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 bg-[#0A0A0A] hover:bg-neutral-800 text-white text-sm font-medium rounded-full shadow-xs transition-all disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  <span>Processing...</span>
                </>
              ) : (
                <>
                  <span>{mode === 'login' ? 'Sign in to VoidKey' : 'Create free account'}</span>
                  <ArrowRight size={15} />
                </>
              )}
            </button>
          </div>
        </form>

        {/* Footer note */}
        <div className="pt-4 border-t border-neutral-100 text-center text-xs text-neutral-500">
          <span>By signing in, you agree to VoidKey's platform security policies.</span>
        </div>
      </div>
    </div>
  );
};

export default AuthPage;
