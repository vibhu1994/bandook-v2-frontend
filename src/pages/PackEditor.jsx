// Edit a pack: details, quotes (one by one or CSV), status actions.
//
// Two modes, one page:
//   mode="author" -> /my-packs/:id         your own community pack
//   mode="admin"  -> /admin/official/:id   an official pack (admin only)
// The differences: which backend endpoints are used, when editing is
// allowed, and the author-only review actions (submit / withdraw / delete).

import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, downloadFile } from '../api';
import { credit, number } from '../lib/format';
import CsvUploader from '../components/CsvUploader';
import { Button, Empty, Field, inputClass, Loading, Notice, Section, StatusBadge } from '../components/ui';

const PAGE_SIZE = 50;

export default function PackEditor({ mode }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const isAdmin = mode === 'admin';
  const base = isAdmin ? `/api/admin/packs/${id}` : `/api/my/packs/${id}`;

  const [pack, setPack] = useState(null);
  const [quotes, setQuotes] = useState([]);   // the quotes currently shown
  const [total, setTotal] = useState(0);      // matching quotes overall
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [details, setDetails] = useState(null);
  const [newQuote, setNewQuote] = useState({ text: '', source: '', attribution: '', year: '' });
  const [busy, setBusy] = useState('');       // which action is running
  const [message, setMessage] = useState(null);

  // Load the pack and one page of quotes.
  // Admin: the server pages and searches (official packs can be huge).
  // Author: packs are at most 1,000 quotes, so we load all and page here.
  const load = useCallback(async () => {
    if (isAdmin) {
      const data = await api(`${base}?offset=${page * PAGE_SIZE}&limit=${PAGE_SIZE}&q=${encodeURIComponent(search)}`);
      setPack(data);
      setQuotes(data.quotes);
      setTotal(data.page.total);
    } else {
      const data = await api(base);
      setPack(data);
      const needle = search.trim().toLowerCase();
      const matching = needle
        ? data.quotes.filter(q => [q.text, q.source, q.attribution].some(v => v?.toLowerCase().includes(needle)))
        : data.quotes;
      setTotal(matching.length);
      setQuotes(matching.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE));
    }
  }, [base, isAdmin, page, search]);

  useEffect(() => { load().catch(err => setMessage({ tone: 'bad', text: err.message })); }, [load]);

  // Fill the details form once the pack has loaded.
  useEffect(() => {
    if (pack && !details) {
      setDetails({
        name: pack.name || '',
        description: pack.description || '',
        activity_description: pack.activity_description || '',
        source_label: pack.source_label || 'Source',
      });
    }
  }, [pack, details]);

  // Run an action with a busy state and a success/error message.
  async function run(name, fn, success) {
    setBusy(name);
    setMessage(null);
    try {
      await fn();
      if (success) setMessage({ tone: 'good', text: success });
      await load();
    } catch (err) {
      setMessage({ tone: 'bad', text: err.message });
    } finally {
      setBusy('');
    }
  }

  if (!pack || !details) return message ? <Notice tone="bad">{message.text}</Notice> : <Loading />;

  const editable = isAdmin ? pack.is_official : ['draft', 'rejected'].includes(pack.status);
  const min = pack.limits?.MIN_QUOTES_TO_SUBMIT ?? 25;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <>
      <Link to={isAdmin ? '/admin' : '/my-packs'} className="text-sm text-muted hover:text-ink">
        {isAdmin ? 'Admin' : 'My packs'}
      </Link>
      <header className="mt-3 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">{pack.name}</h1>
          <p className="mt-2 text-muted">{number(pack.quote_count)} quotes{isAdmin && ', official pack'}</p>
        </div>
        {!isAdmin && <StatusBadge status={pack.status} />}
      </header>

      {/* What the author should do next, depending on status */}
      {!isAdmin && (
        <div className="mt-6">
          {pack.status === 'draft' && (
            <Notice>
              {pack.quote_count < min
                ? <>Only you can see this pack. Add {min - pack.quote_count} more {min - pack.quote_count === 1 ? 'quote' : 'quotes'} (at least {min}) and an activity description, then submit it for review.</>
                : <>Ready when you are. Submit the pack for review, and once it's approved it shows up in the pack list for everyone.</>}
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <div className="h-1.5 w-48 overflow-hidden rounded-full bg-line" aria-hidden="true">
                  <div className="h-full bg-accent" style={{ width: `${Math.min(100, (pack.quote_count / min) * 100)}%` }} />
                </div>
                <Button size="sm" variant="primary" disabled={pack.quote_count < min} busy={busy === 'submit'}
                  onClick={() => run('submit', () => api(`${base}/submit`, { method: 'POST' }), 'Submitted for review. You can still withdraw it to make changes.')}>
                  Submit for review
                </Button>
              </div>
            </Notice>
          )}
          {pack.status === 'pending' && (
            <Notice>
              Waiting for review. The pack is locked so the reviewer sees exactly what you sent.
              <div className="mt-3">
                <Button size="sm" busy={busy === 'withdraw'} onClick={() => run('withdraw', () => api(`${base}/withdraw`, { method: 'POST' }), 'Withdrawn. You can edit the pack again.')}>
                  Withdraw to make changes
                </Button>
              </div>
            </Notice>
          )}
          {pack.status === 'rejected' && (
            <Notice tone="bad">
              <p className="font-medium">The reviewer asked for changes</p>
              <p className="mt-1">{pack.review_note}</p>
              <div className="mt-3">
                <Button size="sm" variant="primary" busy={busy === 'submit'}
                  onClick={() => run('submit', () => api(`${base}/submit`, { method: 'POST' }), 'Resubmitted for review.')}>
                  Resubmit for review
                </Button>
              </div>
            </Notice>
          )}
          {pack.status === 'approved' && (
            <Notice tone="good">This pack is live in the pack list, credited to you. <Link to={`/packs/${pack.slug}`} className="underline underline-offset-2">See it</Link></Notice>
          )}
        </div>
      )}

      <div className="mt-6"><Notice tone={message?.tone} onClose={() => setMessage(null)}>{message?.text}</Notice></div>

      <Section title="Details">
        <form
          className="grid gap-4 md:grid-cols-2"
          onSubmit={e => { e.preventDefault(); run('details', () => api(base, { method: 'PUT', body: details }), 'Details saved.'); }}
        >
          <Field label="Pack name"><input className={inputClass} disabled={!editable} value={details.name} onChange={e => setDetails({ ...details, name: e.target.value })} maxLength={60} /></Field>
          <Field label="Where quotes come from"><input className={inputClass} disabled={!editable} value={details.source_label} onChange={e => setDetails({ ...details, source_label: e.target.value })} maxLength={20} /></Field>
          <Field label="Short description" hint="Shown in the pack list.">
            <textarea rows={2} className={inputClass} disabled={!editable} value={details.description} onChange={e => setDetails({ ...details, description: e.target.value })} maxLength={300} />
          </Field>
          <Field label="Activity description" hint="Added to each renamed activity's description, under the quote's source. Write {link} to insert Bandook's web address.">
            <textarea rows={2} className={inputClass} disabled={!editable} value={details.activity_description} onChange={e => setDetails({ ...details, activity_description: e.target.value })} maxLength={500} />
          </Field>
          {editable && <div><Button type="submit" busy={busy === 'details'}>Save details</Button></div>}
        </form>
      </Section>

      {editable && (
        <Section title="Add quotes">
          <form
            className="grid gap-3 rounded-xl border border-line p-5 md:grid-cols-[2fr_1fr_1fr_90px_auto] md:items-end"
            onSubmit={e => {
              e.preventDefault();
              run('add', async () => {
                const r = await api(`${base}/quotes`, { method: 'POST', body: { quotes: [newQuote] } });
                if (r.added === 0) throw new Error('That quote is already in the pack.');
                setNewQuote({ text: '', source: '', attribution: '', year: '' });
              }, 'Quote added.');
            }}
          >
            <Field label="Quote"><input className={inputClass} value={newQuote.text} onChange={e => setNewQuote({ ...newQuote, text: e.target.value })} required maxLength={300} /></Field>
            <Field label={details.source_label || 'Source'}><input className={inputClass} value={newQuote.source} onChange={e => setNewQuote({ ...newQuote, source: e.target.value })} maxLength={100} /></Field>
            <Field label="Said by"><input className={inputClass} value={newQuote.attribution} onChange={e => setNewQuote({ ...newQuote, attribution: e.target.value })} maxLength={100} /></Field>
            <Field label="Year"><input className={inputClass} value={newQuote.year} onChange={e => setNewQuote({ ...newQuote, year: e.target.value })} inputMode="numeric" maxLength={4} /></Field>
            <Button type="submit" variant="primary" busy={busy === 'add'}>Add</Button>
          </form>
          <div className="mt-4">
            <CsvUploader
              sourceLabel={details.source_label}
              uploadBatch={batch => api(`${base}/quotes`, { method: 'POST', body: { quotes: batch } })}
              onDone={load}
            />
          </div>
        </Section>
      )}

      <Section
        title="Quotes"
        actions={<Button size="sm" variant="quiet" onClick={() => downloadFile(`${base}/quotes.csv`, `${pack.slug}.csv`)}>Download CSV</Button>}
      >
        <input
          type="search"
          placeholder="Search quotes"
          className={`${inputClass} mb-4 max-w-sm`}
          value={search}
          onChange={e => { setSearch(e.target.value); setPage(0); }}
        />
        {quotes.length === 0 ? <Empty>{search ? 'No quotes match that search.' : 'No quotes yet. Add one above or upload a CSV.'}</Empty> : (
          <ul className="divide-y divide-line">
            {quotes.map(q => (
              <li key={q.id} className="flex items-start justify-between gap-4 py-3">
                <div className="min-w-0">
                  <p>{q.text}</p>
                  {credit(q) && <p className="text-sm text-muted">{credit(q)}</p>}
                </div>
                {editable && (
                  <Button size="sm" variant="quiet" aria-label={`Delete quote: ${q.text}`}
                    onClick={() => run(`del-${q.id}`, () => api(`${base}/quotes/${q.id}`, { method: 'DELETE' }))}
                    busy={busy === `del-${q.id}`}>
                    Delete
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
        {pages > 1 && (
          <div className="mt-4 flex items-center gap-3 text-sm">
            <Button size="sm" disabled={page === 0} onClick={() => setPage(p => p - 1)}>Previous</Button>
            <span className="text-muted">Page {page + 1} of {number(pages)} ({number(total)} quotes)</span>
            <Button size="sm" disabled={page + 1 >= pages} onClick={() => setPage(p => p + 1)}>Next</Button>
          </div>
        )}
      </Section>

      {!isAdmin && editable && (
        <Section title="Delete pack">
          <p className="mb-3 text-muted">Deletes the pack and all its quotes. This can't be undone.</p>
          <Button variant="danger" busy={busy === 'delete'} onClick={async () => {
            if (!window.confirm(`Delete "${pack.name}" and all its quotes?`)) return;
            setBusy('delete');
            try { await api(base, { method: 'DELETE' }); navigate('/my-packs'); }
            catch (err) { setMessage({ tone: 'bad', text: err.message }); setBusy(''); }
          }}>Delete this pack</Button>
        </Section>
      )}
    </>
  );
}
