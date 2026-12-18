import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { VoidKeyLogo } from '../components/VoidKeyLogo';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { AlertCircle, Loader2 } from 'lucide-react';

export const AuthPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const mode: 'login' | 'signup' =
    searchParams.get('mode') === 'signup' ? 'signup' : 'login';

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const { login, signup, isAuthenticated, sessionExpired, clearSessionExpired } = useAuth();
  const navigate = useNavigate();

  const backendBase = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080').replace(
    /\/api\/?$/,
    ''
  );
  const googleOAuthUrl = `${backendBase}/oauth2/authorization/google`;

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/dashboard', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  const toggleMode = (newMode: 'login' | 'signup') => {
    setError(null);
    setSearchParams({ mode: newMode });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email || !password) {
      setError('Please enter your email and password.');
      return;
    }

    if (mode === 'signup' && !name.trim()) {
      setError('Please enter your name.');
      return;
    }

    // Matches the backend's sign-up rules (SignupRequest): 8 characters at least, and at
    // most 72 bytes, the part of a password BCrypt actually reads.
    if (mode === 'signup' && password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (mode === 'signup' && new TextEncoder().encode(password).length > 72) {
      setError('Password can be at most 72 characters.');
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
      setError(
        err instanceof Error
          ? err.message
          : 'Could not sign in. Please check your connection and try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-56px)] grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      {/* Left: what VoidKey does, shown on wide screens */}
      <aside className="hidden lg:flex bg-ink flex-col justify-between p-12">
        <div className="space-y-4 max-w-md">
          <p className="text-[13px] font-medium text-[#F49A86]">VoidKey</p>
          <h2 className="font-display text-[40px] leading-[1.08] !text-white">
            Collect answers. Let the <span className="marker">repeats</span> and the junk come to you.
          </h2>
          <p className="text-[15px] text-[#AFBDD0] leading-relaxed">
            Build forms with show-if rules, share one link, and review flagged duplicates side by side.
          </p>
        </div>

        <figure className="bg-white rounded-[10px] p-4 max-w-md shadow-[0_12px_32px_-12px_rgba(0,0,0,0.5)] space-y-3">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center h-6 px-2 rounded-[5px] bg-[#FEF3C7] text-[#92400E] text-[12px] font-medium">
              Possible duplicate
            </span>
            <span className="text-[12px] text-[#67707E]">Confidence: High</span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-[12px] leading-relaxed text-[#18181B]">
            <p className="bg-[#F5F4EF] rounded-[6px] p-2.5">
              Severe <mark className="bg-[#FEF08A] rounded-[2px]">muscle</mark>{' '}
              <mark className="bg-[#FEF08A] rounded-[2px]">pain</mark> two weeks after{' '}
              <mark className="bg-[#FEF08A] rounded-[2px]">atorvastatin</mark>.
            </p>
            <p className="bg-[#F5F4EF] rounded-[6px] p-2.5">
              <mark className="bg-[#FEF08A] rounded-[2px]">Muscle</mark>{' '}
              <mark className="bg-[#FEF08A] rounded-[2px]">pain</mark> began 2 weeks into{' '}
              <mark className="bg-[#FEF08A] rounded-[2px]">atorvastatin</mark>.
            </p>
          </div>
          <figcaption className="text-[12px] text-[#67707E]">What a flagged pair looks like.</figcaption>
        </figure>
      </aside>

      {/* Right: the form */}
      <div className="bg-canvas flex items-center justify-center py-12 px-4">
      <div className="card w-full max-w-[400px] p-7 space-y-6">
        <div className="space-y-2">
          <Link to="/" className="inline-block hover:opacity-85 transition-opacity">
            <VoidKeyLogo size={20} variant="full" color="dark" />
          </Link>
          <h1 className="font-display text-[26px] leading-tight text-[#101B2A] pt-1">
            {mode === 'login' ? 'Log in to VoidKey' : 'Create your account'}
          </h1>
        </div>

        {sessionExpired && (
          <div className="p-3 bg-[#FFFBEB] border border-[#FDE68A] rounded-[6px] text-[#92400E] text-[13px] flex items-start gap-2">
            <AlertCircle size={15} className="shrink-0 mt-0.5" />
            <span>Your session expired. Please log in again.</span>
          </div>
        )}

        {error && (
          <div className="p-3 bg-[#FEF2F2] border border-[#FECACA] rounded-[6px] text-[#991B1B] text-[13px] flex items-start gap-2">
            <AlertCircle size={15} className="shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'signup' && (
            <Input
              label="Full name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ada Lovelace"
              required
              autoComplete="name"
            />
          )}

          <Input
            label="Email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            required
            autoComplete="email"
          />

          <Input
            label="Password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={mode === 'signup' ? '8 to 72 characters' : 'Your password'}
            required
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
          />

          <Button
            type="submit"
            variant="primary"
            size="md"
            disabled={loading}
            className="w-full"
          >
            {loading && <Loader2 size={15} className="animate-spin" />}
            <span>
              {loading
                ? 'Please wait...'
                : mode === 'login'
                ? 'Log in'
                : 'Create account'}
            </span>
          </Button>
        </form>

        <div className="relative flex items-center">
          <div className="flex-grow border-t border-[#E4E4E7]" />
          <span className="px-3 text-[12px] text-[#52525B]">or</span>
          <div className="flex-grow border-t border-[#E4E4E7]" />
        </div>

        <a
          href={googleOAuthUrl}
          className="w-full h-9 px-3.5 inline-flex items-center justify-center gap-2.5 rounded-[6px] border border-[#E4E4E7] bg-white hover:bg-[#F4F4F5] text-[14px] font-medium text-[#18181B] shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-colors"
        >
          <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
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
          <span>Continue with Google</span>
        </a>

        <div className="text-center text-[13px] text-[#52525B] pt-1">
          {mode === 'login' ? (
            <>
              Don&apos;t have an account?{' '}
              <button
                type="button"
                onClick={() => toggleMode('signup')}
                className="font-medium text-[#CC4A33] hover:text-[#B23D27] hover:underline cursor-pointer"
              >
                Sign up
              </button>
            </>
          ) : (
            <>
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => toggleMode('login')}
                className="font-medium text-[#CC4A33] hover:text-[#B23D27] hover:underline cursor-pointer"
              >
                Log in
              </button>
            </>
          )}
        </div>
      </div>
      </div>
    </div>
  );
};

export default AuthPage;
