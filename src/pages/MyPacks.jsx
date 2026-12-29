// "My packs": packs you've made, their review status, and a form to start one.

import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { shortDate } from '../lib/format';
import { Button, Empty, Field, inputClass, Loading, Notice, PageHeader, Section, StatusBadge } from '../components/ui';

export default function MyPacks() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [name, setName] = useState('');
  const [sourceLabel, setSourceLabel] = useState('Movie');
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => { api('/api/my/packs').then(setData); }, []);

  async function create(e) {
    e.preventDefault();   // stop the browser's default "reload page on submit"
    setCreating(true);
    setError('');
    try {
      const pack = await api('/api/my/packs', { method: 'POST', body: { name, source_label: sourceLabel } });
      navigate(`/my-packs/${pack.id}`);
    } catch (err) {
      setError(err.message);
      setCreating(false);
    }
  }

  if (!data) return <Loading />;
  const min = data.limits.MIN_QUOTES_TO_SUBMIT;

  return (
    <>
      <PageHeader title="My packs">
        Build a pack of quotes from anything you love: a film series, a show, a game, your running club's in-jokes.
        Once it has at least {min} quotes, submit it. After a quick review it appears in the pack list for everyone, with your name on it.
      </PageHeader>

      <Section title="Your packs">
        {data.packs.length === 0 ? <Empty>You haven't made a pack yet. Start one below.</Empty> : (
          <ul className="divide-y divide-line">
            {data.packs.map(p => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                <div className="min-w-0">
                  <Link to={`/my-packs/${p.id}`} className="font-display text-lg font-semibold tracking-tight hover:underline">{p.name}</Link>
                  <p className="text-sm text-muted">
                    {p.quote_count} quotes{p.status === 'draft' && p.quote_count < min && `, ${min - p.quote_count} more to submit`}
                    , updated {shortDate(p.updated_at)}
                  </p>
                  {p.status === 'rejected' && p.review_note && <p className="mt-1 text-sm">Reviewer's note: {p.review_note}</p>}
                </div>
                <StatusBadge status={p.status} />
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Start a new pack">
        <form onSubmit={create} className="grid max-w-xl gap-4">
          <Field label="Pack name">
            <input className={inputClass} value={name} onChange={e => setName(e.target.value)} placeholder="e.g. The Office" required minLength={3} maxLength={60} />
          </Field>
          <Field label="Where quotes come from" hint="Used as a label in the pack, e.g. Movie: Sholay.">
            <select className={inputClass} value={sourceLabel} onChange={e => setSourceLabel(e.target.value)}>
              {['Movie', 'Show', 'Book', 'Game', 'Hero', 'Person', 'Source'].map(s => <option key={s}>{s}</option>)}
            </select>
          </Field>
          {error && <Notice tone="bad">{error}</Notice>}
          <div><Button variant="primary" type="submit" busy={creating}>Create pack</Button></div>
        </form>
      </Section>
    </>
  );
}
