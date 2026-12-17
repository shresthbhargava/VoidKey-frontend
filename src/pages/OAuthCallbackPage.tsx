import React, { useEffect, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Loader2, AlertCircle } from 'lucide-react';

interface ParsedOAuthHash {
  token: string | null;
  name: string;
  email: string;
  error: string | null;
}

function parseOAuthHash(hash: string): ParsedOAuthHash {
  if (!hash || hash.length <= 1) {
    return {
      token: null,
      name: '',
      email: '',
      error: 'No authentication data received from Google.',
    };
  }
  try {
    const params = new URLSearchParams(hash.substring(1));
    const backendError = params.get('error');
    if (backendError) {
      return { token: null, name: '', email: '', error: backendError };
    }
    const token = params.get('token');
    if (!token) {
      return {
        token: null,
        name: '',
        email: '',
        error: 'Missing authentication token in OAuth response.',
      };
    }
    return {
      token,
      // URLSearchParams already decodes; decoding again breaks names containing '%'.
      name: params.get('name') || '',
      email: params.get('email') || '',
      error: null,
    };
  } catch (err: unknown) {
    return {
      token: null,
      name: '',
      email: '',
      error: err instanceof Error ? err.message : 'Failed to complete sign-in.',
    };
  }
}

export const OAuthCallbackPage: React.FC = () => {
  const navigate = useNavigate();
  const { loginWithOAuthData } = useAuth();

  const parsed = useMemo(() => parseOAuthHash(window.location.hash), []);

  useEffect(() => {
    if (!parsed.token || parsed.error) return;
    loginWithOAuthData(parsed.token, parsed.name, parsed.email);
    window.history.replaceState(null, '', window.location.pathname);
    navigate('/dashboard', { replace: true });
  }, [parsed, loginWithOAuthData, navigate]);

  return (
    <div className="min-h-[calc(100vh-56px)] bg-canvas flex items-center justify-center p-6">
      <div className="card w-full max-w-[400px] p-8 text-center space-y-4">
        {parsed.error ? (
          <>
            <AlertCircle size={24} className="text-[#991B1B] mx-auto" />
            <h1 className="font-display text-[24px] text-[#101B2A]">Sign-in failed</h1>
            <p className="text-[13px] text-[#52525B]">{parsed.error}</p>
            <div className="pt-2">
              <Link
                to="/auth"
                className="inline-flex items-center justify-center h-9 px-4 rounded-[6px] bg-[#CC4A33] hover:bg-[#B23D27] text-white text-[14px] font-medium"
              >
                Back to log in
              </Link>
            </div>
          </>
        ) : (
          <>
            <Loader2 size={22} className="animate-spin text-[#CC4A33] mx-auto" />
            <h1 className="font-display text-[24px] text-[#101B2A]">Signing you in</h1>
            <p className="text-[13px] text-[#52525B]">Taking you to your forms...</p>
          </>
        )}
      </div>
    </div>
  );
};

export default OAuthCallbackPage;
