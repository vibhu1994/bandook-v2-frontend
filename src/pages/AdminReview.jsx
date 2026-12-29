// Review one community pack: read through its quotes, then approve, ask for
// changes, or (for live packs) unpublish.

import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, downloadFile } from '../api';
import { credit, number } from '../lib/format';
import { Button, Field, inputClass, Loading, Notice, Section, StatusBadge } from '../components/ui';

const PAGE_SIZE = 100;

export default function AdminReview() {
  const { id } = useParams();
  const [pack, setPack] = useState(null);
  const [page, setPage] = useState(0);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState('');
  const [message, setMessage] = useState(null);

  const load = useCallback(
    () => api(`/api/admin/packs/${id}?offset=${page * PAGE_SIZE}&limit=${PAGE_SIZE}`).then(setPack),
    [id, page]
  );
  useEffect(() => { load().catch(err => setMessage({ tone: 'bad', text: err.message })); }, [load]);

  async function act(action, success) {
    setBusy(action);
    setMessage(null);
    try {
      await api(`/api/admin/packs/${id}/${action}`, { method: 'POST', body: { note } });
      setMessage({ tone: 'good', text: success });
      setNote('');
      await load();
    } catch (err) {
      setMessage({ tone: 'bad', text: err.message });
    } finally {
      setBusy('');
    }
  }

  if (!pack) return message ? <Notice tone="bad">{message.text}</Notice> : <Loading />;
  const pages = Math.max(1, Math.ceil(pack.page.total / PAGE_SIZE));

  return (
    <>
      <Link to="/admin" className="text-sm text-muted hover:text-ink">Admin</Link>
      <header className="mt-3 flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-2xl">
          <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">{pack.name}</h1>
          <p className="mt-2 text-muted">{number(pack.quote_count)} quotes by {pack.created_by_name || 'a former user'}</p>
          {pack.description && <p className="mt-3">{pack.description}</p>}
          {pack.activity_description && (
            <p className="mt-3 text-sm text-muted">Activity description: <span className="whitespace-pre-line text-ink">{pack.activity_description}</span></p>
          )}
        </div>
        <StatusBadge status={pack.status} />
      </header>

      <div className="mt-6"><Notice tone={message?.tone} onClose={() => setMessage(null)}>{message?.text}</Notice></div>

      {(pack.status === 'pending' || pack.status === 'approved') && (
        <Section title="Decision">
          <div className="max-w-xl space-y-4">
            <Field
              label={pack.status === 'pending' ? 'Note to the author' : 'Reason for unpublishing'}
              hint={pack.status === 'pending' ? 'Required when asking for changes; say what to fix.' : 'The author will see this.'}
            >
              <textarea rows={3} className={inputClass} value={note} onChange={e => setNote(e.target.value)} maxLength={500} />
            </Field>
            <div className="flex flex-wrap gap-3">
              {pack.status === 'pending' && <>
                <Button variant="primary" busy={busy === 'approve'} onClick={() => act('approve', 'Approved. The pack is now live.')}>Approve</Button>
                <Button busy={busy === 'reject'} onClick={() => act('reject', 'Sent back to the author with your note.')}>Ask for changes</Button>
              </>}
              {pack.status === 'approved' && (
                <Button variant="danger" busy={busy === 'unpublish'}
                  onClick={() => window.confirm('Remove this pack from the pack list for everyone?') && act('unpublish', 'Unpublished. Users who had it switched on have been moved off it.')}>
                  Unpublish
                </Button>
              )}
            </div>
          </div>
        </Section>
      )}

      <Section
        title="Quotes"
        actions={<Button size="sm" variant="quiet" onClick={() => downloadFile(`/api/admin/packs/${id}/quotes.csv`, `${pack.slug}.csv`)}>Download CSV</Button>}
      >
        <ol className="divide-y divide-line">
          {pack.quotes.map(q => (
            <li key={q.id} className="py-3">
              <p>{q.text}</p>
              {credit(q) && <p className="text-sm text-muted">{credit(q)}</p>}
            </li>
          ))}
        </ol>
        {pages > 1 && (
          <div className="mt-4 flex items-center gap-3 text-sm">
            <Button size="sm" disabled={page === 0} onClick={() => setPage(p => p - 1)}>Previous</Button>
            <span className="text-muted">Page {page + 1} of {pages}</span>
            <Button size="sm" disabled={page + 1 >= pages} onClick={() => setPage(p => p + 1)}>Next</Button>
          </div>
        )}
      </Section>
    </>
  );
}
