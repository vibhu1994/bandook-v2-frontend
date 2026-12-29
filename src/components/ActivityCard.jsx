// The landing page's demo: a Strava-style activity with its boring default
// name crossed out and a quote in its place. "Show another" swaps the quote.

import { credit } from '../lib/format';

export default function ActivityCard({ quote, onShuffle, busy }) {
  return (
    <figure className="rounded-2xl border border-line bg-paper p-5 shadow-[0_1px_0_var(--line),0_12px_32px_-16px_rgba(0,0,0,0.18)] sm:p-6">
      <div className="flex items-center gap-3">
        <span className="grid size-10 place-items-center rounded-full bg-panel font-display font-semibold text-muted" aria-hidden="true">You</span>
        <div className="text-sm leading-tight">
          <p className="font-medium">You</p>
          <p className="text-muted">Today at 6:12 am</p>
        </div>
      </div>

      <p className="mt-5 text-[15px] text-muted line-through decoration-accent decoration-2">Morning Run</p>
      <blockquote
        key={quote?.text}   /* new key = React redraws it, replaying the glow */
        className="just-renamed mt-1 min-h-[2.6em] font-display text-2xl font-semibold leading-snug tracking-tight sm:text-[1.7rem]"
      >
        {quote ? quote.text : '…'}
      </blockquote>

      <dl className="mt-5 grid grid-cols-3 gap-4 border-t border-line pt-4 text-sm">
        <div><dt className="text-muted">Distance</dt><dd className="font-medium">10.02 km</dd></div>
        <div><dt className="text-muted">Pace</dt><dd className="font-medium">5:13 /km</dd></div>
        <div><dt className="text-muted">Time</dt><dd className="font-medium">52:14</dd></div>
      </dl>

      <figcaption className="mt-4 flex items-center justify-between gap-3 text-sm">
        <span className="text-muted">{quote && credit(quote) ? `— ${credit(quote)}` : ''}</span>
        {onShuffle && (
          <button onClick={onShuffle} disabled={busy} className="shrink-0 font-medium text-accent-strong hover:underline disabled:opacity-50">
            Show another
          </button>
        )}
      </figcaption>
    </figure>
  );
}
