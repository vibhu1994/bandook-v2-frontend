// =====================================================================
// Who is logged in? Shared with every page through React "context".
// =====================================================================
// React basics used here:
//   * A component is a function that returns what to show (JSX, HTML-like).
//   * useState holds a value; changing it with its setter re-draws the UI.
//   * useEffect runs code after drawing, e.g. to load data from the server.
//   * Context passes a value to every component below it, without handing
//     it down through every level. Here: the current user + login helpers.

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { api, clearToken, getToken, setToken } from './api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // "loading" stays true until we know whether a stored token is still
  // valid, so pages don't flash the logged-out view for a moment.
  const [loading, setLoading] = useState(Boolean(getToken()));

  const refresh = useCallback(async () => {
    if (!getToken()) { setUser(null); setLoading(false); return; }
    try {
      const { user } = await api('/api/me');
      setUser(user);
    } catch (err) {
      if (err.status === 401) setUser(null);   // token expired or invalid
    } finally {
      setLoading(false);
    }
  }, []);

  // On first load: check the stored token. Also listen for api.js saying
  // "the server rejected our token".
  useEffect(() => {
    refresh();
    const onLoggedOut = () => setUser(null);
    window.addEventListener('bandook:logged-out', onLoggedOut);
    return () => window.removeEventListener('bandook:logged-out', onLoggedOut);
  }, [refresh]);

  const loginWithToken = useCallback(async token => {
    setToken(token);
    setLoading(true);
    await refresh();
  }, [refresh]);

  const logout = useCallback(() => {
    clearToken();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, refresh, loginWithToken, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);

// Wrap pages that need login:  <RequireAuth><Dashboard /></RequireAuth>
// Logged-out visitors are sent to the home page instead.
export function RequireAuth({ children, admin = false }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/" replace />;
  if (admin && !user.is_admin) return <Navigate to="/dashboard" replace />;
  return children;
}
