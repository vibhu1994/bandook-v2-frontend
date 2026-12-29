// After Strava login the backend sends the browser here with
//   /auth/callback#token=...   or   /auth/callback#error=...
// We store the token and move on. The part after # never reaches any server.

import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth';
import { LOGIN_URL } from '../api';
import { ButtonLink, Notice } from '../components/ui';

export default function AuthCallback() {
  const { loginWithToken } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const done = useRef(false);   // StrictMode runs effects twice in development

  useEffect(() => {
    if (done.current) return;
    done.current = true;
    const params = new URLSearchParams(window.location.hash.slice(1));
    window.history.replaceState(null, '', '/auth/callback');   // wipe the token from the address bar
    if (params.get('token')) {
      loginWithToken(params.get('token')).then(() => navigate('/dashboard', { replace: true }));
    } else {
      setError(params.get('error') || 'Login did not complete.');
    }
  }, [loginWithToken, navigate]);

  if (!error) return <p className="text-muted">Signing you in…</p>;
  return (
    <div className="max-w-lg space-y-4">
      <h1 className="font-display text-3xl font-semibold">Couldn't connect Strava</h1>
      <Notice tone="bad">{error}</Notice>
      <div className="flex gap-3">
        <ButtonLink href={LOGIN_URL} variant="primary">Try again</ButtonLink>
        <Link to="/" className="self-center text-muted hover:text-ink">Back to home</Link>
      </div>
    </div>
  );
}
