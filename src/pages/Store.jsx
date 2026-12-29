// "Packs": every published pack. Logged-in users can switch packs on/off.

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../auth';
import { number } from '../lib/format';
import { useEnabledPacks } from '../lib/useEnabledPacks';
import { Badge, ButtonLink, Loading, Notice, PageHeader, Toggle } from '../components/ui';

export default function Store() {
  const { user } = useAuth();
  const [packs, setPacks] = useState(null);
  const { enabled, toggle, busyId, error, clearError } = useEnabledPacks(user);

  useEffect(() => { api('/api/packs').then(setPacks).catch(() => setPacks([])); }, []);

  return (
    <>
      <PageHeader
        title="Quote packs"
        actions={user && <ButtonLink to="/my-packs">Make your own pack</ButtonLink>}
      >
        Switch on the packs you want titles from. With more than one on, each rename picks a pack at random, so small packs get their turn too.
      </PageHeader>

      <div className="mb-6"><Notice tone="bad" onClose={clearError}>{error}</Notice></div>

      {packs === null ? <Loading /> : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {packs.map(p => {
            const on = enabled.has(String(p.id));
            return (
              <li key={p.id} className={`flex flex-col rounded-xl border p-5 ${on ? 'border-accent/60' : 'border-line'}`}>
                <div className="flex items-start justify-between gap-3">
                  <Link to={`/packs/${p.slug}`} className="font-display text-xl font-semibold leading-tight tracking-tight hover:underline">
                    {p.name}
                  </Link>
                  {user && !p.coming_soon && (
                    <Toggle label={`Use ${p.name}`} checked={on} disabled={busyId === String(p.id)} onChange={v => toggle(p.id, v)} />
                  )}
                </div>
                <p className="mt-2 flex-1 text-[15px] text-muted">{p.description}</p>
                <div className="mt-4 flex flex-wrap items-center gap-2 text-sm text-muted">
                  {p.coming_soon ? <Badge tone="accent">Coming soon</Badge> : <span>{number(p.quote_count)} quotes</span>}
                  <span className="ml-auto">{p.is_official ? 'Official' : `by ${p.created_by_name || 'a former user'}`}</span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
