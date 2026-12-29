// A custom React "hook": reusable state + logic for switching packs on/off,
// shared by the store page and the pack page.

import { useEffect, useState } from 'react';
import { api } from '../api';

export function useEnabledPacks(user) {
  const [enabled, setEnabled] = useState(new Set());
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) return;
    api('/api/settings').then(s => setEnabled(new Set(s.pack_ids.map(String)))).catch(() => {});
  }, [user]);

  async function toggle(packId, on) {
    const id = String(packId);
    const next = new Set(enabled);
    if (on) next.add(id); else next.delete(id);
    if (next.size === 0) {
      setError('Keep at least one pack switched on, so Bandook has quotes to use.');
      return;
    }
    setBusyId(id);
    setError('');
    try {
      const s = await api('/api/settings/packs', { method: 'PUT', body: { pack_ids: [...next].map(Number) } });
      setEnabled(new Set(s.pack_ids.map(String)));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  return { enabled, toggle, busyId, error, clearError: () => setError('') };
}
