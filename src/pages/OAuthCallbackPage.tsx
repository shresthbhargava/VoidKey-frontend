import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Loader2, AlertCircle } from 'lucide-react';

export const OAuthCallbackPage: React.FC = () => {
  const navigate = useNavigate();
  const { loginWithOAuthData } = useAuth();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    try {
      // The token arrives in the URL fragment (#), e.g. #token=...&name=...&email=...
      const hash = window.location.hash;
      if (!hash || hash.length <= 1) {
        setError('No authentication fragment received from OAuth provider.');
        return;
      }

      const params = new URLSearchParams(hash.substring(1));
      const token = params.get('token');
      const rawName = params.get('name') || '';
      const rawEmail = params.get('email') || '';

      if (!token) {
        setError('Missing authentication token in OAuth response.');
        return;
      }

      const name = decodeURIComponent(rawName);
      const email = decodeURIComponent(rawEmail);

      // Store in auth context and localStorage
      loginWithOAuthData(token, name, email);

      // Clean the URL fragment so token isn't lingering in history
      window.history.replaceState(null, '', window.location.pathname);

      // Navigate to dashboard
      navigate('/dashboard', { replace: true });
    } catch (err: unknown) {
      console.error('OAuth callback error:', err);
      setError(err instanceof Error ? err.message : 'Failed to complete OAuth sign-in.');
    }
  }, [loginWithOAuthData, navigate]);

  return (
    <div className="relative min-h-[calc(100vh-80px)] w-full flex items-center justify-center p-6 overflow-hidden bg-[#0A0A0A]">
      {/* Immersive AI Chromatic Background */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        <img
          src="/colorful-bg.jpg"
          alt="Atmospheric Background"
          className="w-full h-full object-cover opacity-60 scale-105"
        />
        <div className="absolute inset-0 bg-black/45 backdrop-blur-[2px]" />
      </div>

      <div className="relative z-10 max-w-md w-full bg-white rounded-3xl border border-white/30 shadow-2xl p-10 text-center space-y-4">
        {error ? (
          <>
            <div className="w-12 h-12 rounded-full bg-red-100 mx-auto flex items-center justify-center text-red-600">
              <AlertCircle size={24} />
            </div>
            <h2 className="text-xl font-bold text-neutral-900">Authentication Failed</h2>
            <p className="text-xs text-neutral-500">{error}</p>
            <div className="pt-2">
              <Link
                to="/auth"
                className="inline-block px-5 py-2.5 bg-[#0A0A0A] hover:bg-neutral-800 text-white text-xs font-semibold rounded-full shadow-xs transition-all"
              >
                Return to Sign In
              </Link>
            </div>
          </>
        ) : (
          <>
            <Loader2 size={32} className="animate-spin text-neutral-900 mx-auto" />
            <h2 className="text-lg font-bold text-neutral-900">Finalizing Authentication</h2>
            <p className="text-xs text-neutral-500">
              Verifying credentials and taking you to your forms...
            </p>
          </>
        )}
      </div>
    </div>
  );
};

export default OAuthCallbackPage;
