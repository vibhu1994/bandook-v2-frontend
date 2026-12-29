// One pack: details, credit, and a random sample of its quotes.

import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../auth';
import { credit, number } from '../lib/format';
import { useEnabledPacks } from '../lib/useEnabledPacks';
import { Badge, Button, Loading, Notice, Toggle } from '../components/ui';

export default function PackDetail() {
  const { slug } = useParams();   // the :slug part of the address
  const { user } = useAuth();
  const [pack, setPack] = useState(null);
  const [error, setError] = useState('');
  const packToggle = useEnabledPacks(user);

  const load = () => api(`/api/packs/${slug}`).then(setPack).catch(err => setError(err.message));
  useEffect(() => { load(); }, [slug]);   // eslint-disable-line react-hooks/exhaustive-deps

  if (error) return <Notice tone="bad">{error}</Notice>;
  if (!pack) return <Loading />;
  const on = packToggle.enabled.has(String(pack.id));

  return (
    <>
      <Link to="/packs" className="text-sm text-muted hover:text-ink">All packs</Link>
      <header className="mt-3 flex flex-wrap items-start justify-between gap-6 border-b border-line pb-8">
        <div className="max-w-2xl">
          <h1 className="font-display text-4xl font-bold tracking-tight">{pack.name}</h1>
          {pack.description && <p className="mt-3 text-lg text-muted">{pack.description}</p>}
          <p className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted">
            {pack.coming_soon ? <Badge tone="accent">Coming soon</Badge> : <span>{number(pack.quote_count)} quotes</span>}
            <span>{pack.is_official ? 'Official pack' : `Made by ${pack.created_by_name || 'a former user'}`}</span>
          </p>
        </div>
        {user && !pack.coming_soon && pack.status === 'approved' && (
          <label className="flex items-center gap-3 rounded-xl border border-line px-4 py-3">
            <span className="font-medium">{on ? 'Using this pack' : 'Use this pack'}</span>
            <Toggle label="Use this pack" checked={on} disabled={packToggle.busyId !== null} onChange={v => packToggle.toggle(pack.id, v)} />
          </label>
        )}
      </header>

      <div className="mt-4"><Notice tone="bad" onClose={packToggle.clearError}>{packToggle.error}</Notice></div>

      {pack.sample.length > 0 && (
        <section className="mt-8">
          <div className="flex items-end justify-between gap-3">
            <h2 className="font-display text-xl font-semibold tracking-tight">A few random quotes</h2>
            <Button size="sm" variant="quiet" onClick={load}>Show others</Button>
          </div>
          <ul className="mt-4 divide-y divide-line">
            {pack.sample.map(q => (
              <li key={q.text} className="py-3">
                <p className="font-medium">{q.text}</p>
                {credit(q) && <p className="text-sm text-muted">{credit(q)}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
