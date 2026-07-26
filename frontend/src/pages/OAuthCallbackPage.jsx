import React, { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export const OAuthCallbackPage = ({ provider }) => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { loginWithGoogle, loginWithGitHub } = useAuth();

  useEffect(() => {
    const handleOAuthCallback = async () => {
      const code = searchParams.get('code');
      if (!code) {
        navigate('/login');
        return;
      }

      try {
        if (provider === 'google') {
          await loginWithGoogle(code, window.location.origin + '/auth/google/callback');
        } else if (provider === 'github') {
          await loginWithGitHub(code, window.location.origin + '/auth/github/callback');
        }
        navigate('/');
      } catch (err) {
        alert(`OAuth Login Failed: ${err.message}`);
        navigate('/login');
      }
    };

    handleOAuthCallback();
  }, [provider, searchParams, loginWithGoogle, loginWithGitHub, navigate]);

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4 text-center text-slate-300 space-y-4">
      <div className="w-10 h-10 border-3 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
      <p className="text-sm font-semibold">Completing {provider} authentication...</p>
    </div>
  );
};
