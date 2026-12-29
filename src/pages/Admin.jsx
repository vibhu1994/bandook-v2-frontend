// Admin home: numbers, the review queue, published community packs, and
// official packs (where CSV uploads happen).

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { number, shortDate } from '../lib/format';
import { Empty, Loading, PageHeader, Section, StatusBadge } from '../components/ui';

const TABS = [['pending', 'Waiting for review'], ['approved', 'Live'], ['rejected', 'Changes requested']];

export default function Admin() {
  const [stats, setStats] = useState(null);
  const [official, setOfficial] = useState(null);
  const [tab, setTab] = useState('pending');
  const [packs, setPacks] = useState(null);

  useEffect(() => {
    api('/api/admin/stats').then(setStats);
    api('/api/admin/official-packs').then(setOfficial);
  }, []);

  useEffect(() => {
    setPacks(null);
    api(`/api/admin/packs?status=${tab}`).then(setPacks);
  }, [tab]);

  return (
    <>
      <PageHeader title="Admin" />

      {stats && (
        <dl className="grid grid-cols-2 gap-6 border-b border-line pb-8 sm:grid-cols-4">
          {[
            ['Connected users', `${stats.connected_users} of ${stats.users}`],
            ['Packs to review', stats.pending_packs],
            ['Renames this week', number(stats.renames_7d)],
            ['Renames in total', number(stats.renames_total)],
          ].map(([label, value]) => (
            <div key={label}>
              <dt className="text-sm text-muted">{label}</dt>
              <dd className="mt-1 font-display text-3xl font-semibold tracking-tight">{value}</dd>
            </div>
          ))}
        </dl>
      )}

      <Section title="Community packs">
        <div className="mb-4 flex flex-wrap gap-1" role="tablist">
          {TABS.map(([key, label]) => (
            <button key={key} role="tab" aria-selected={tab === key} onClick={() => setTab(key)}
              className={`rounded-md px-3 py-1.5 text-sm ${tab === key ? 'bg-panel font-medium' : 'text-muted hover:text-ink'}`}>
              {label}
            </button>
          ))}
        </div>
        {packs === null ? <Loading /> : packs.length === 0 ? (
          <Empty>{tab === 'pending' ? 'Nothing to review right now.' : 'No packs here.'}</Empty>
        ) : (
          <ul className="divide-y divide-line">
            {packs.map(p => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                <div>
                  <Link to={`/admin/review/${p.id}`} className="font-display text-lg font-semibold tracking-tight hover:underline">{p.name}</Link>
                  <p className="text-sm text-muted">
                    {p.quote_count} quotes by {p.created_by_name || 'a former user'}
                    {p.submitted_at && <>, submitted {shortDate(p.submitted_at)}</>}
                  </p>
                </div>
                <StatusBadge status={p.status} />
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Official packs" description="Edit details, add quotes one by one or by CSV upload, and download backups.">
        {!official ? <Loading /> : (
          <ul className="divide-y divide-line">
            {official.map(p => (
              <li key={p.id} className="flex items-center justify-between gap-3 py-4">
                <Link to={`/admin/official/${p.id}`} className="font-display text-lg font-semibold tracking-tight hover:underline">{p.name}</Link>
                <span className="text-sm text-muted">{p.quote_count === 0 ? 'Empty, shown as coming soon' : `${number(p.quote_count)} quotes`}</span>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </>
  );
}
