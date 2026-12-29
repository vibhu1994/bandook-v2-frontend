// Home page for visitors: what Bandook does, a live demo, and how to start.

import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, LOGIN_URL } from '../api';
import { useAuth } from '../auth';
import { number } from '../lib/format';
import ActivityCard from '../components/ActivityCard';
import { ButtonLink } from '../components/ui';

// Fallback if the backend is asleep, so the demo never looks empty.
const FALLBACK = [{ text: 'Mogambo khush hua', source: 'Mr. India', attribution: 'Mogambo', year: 1987 }];

export default function Landing() {
  const { user } = useAuth();
  const [packs, setPacks] = useState([]);
  const [quote, setQuote] = useState(null);
  const [busy, setBusy] = useState(false);
  const queue = useRef([]);   // sample quotes not shown yet

  // Take the next sample quote; fetch 20 fresh ones when we run out.
  // Only short ones: they make the best titles.
  const shuffle = useCallback(async () => {
    if (queue.current.length === 0) {
      setBusy(true);
      try {
        const pack = await api('/api/packs/bollywood');
        queue.current = pack.sample.filter(q => q.text.length <= 70);
      } catch {
        queue.current = [];
      } finally {
        setBusy(false);
      }
      if (queue.current.length === 0) queue.current = [...FALLBACK];
    }
    setQuote(queue.current.shift());
  }, []);

  useEffect(() => {
    shuffle();
    api('/api/packs').then(setPacks).catch(() => {});
  }, [shuffle]);

  return (
    <>
      <section className="grid items-center gap-10 md:grid-cols-[1.05fr_1fr] md:gap-14">
        <div>
          <h1 className="font-display text-4xl font-bold leading-[1.05] tracking-tight sm:text-5xl">
            Your runs deserve better titles than Morning Run.
          </h1>
          <p className="mt-5 max-w-xl text-lg text-muted">
            Bandook renames new Strava activities with a line from a film, a book or a game.
            Pick the quote packs you like, and every upload gets a title worth reading.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            {user
              ? <ButtonLink to="/dashboard" variant="primary">Go to your activities</ButtonLink>
              : <ButtonLink href={LOGIN_URL} variant="primary">Connect with Strava</ButtonLink>}
            <Link to="/packs" className="font-medium text-muted hover:text-ink">Browse quote packs</Link>
          </div>
          <p className="mt-4 text-sm text-muted">Free. Only titles you haven't changed yourself are touched.</p>
        </div>
        <ActivityCard quote={quote} onShuffle={shuffle} busy={busy} />
      </section>

      <section className="mt-20 border-t border-line pt-10">
        <h2 className="font-display text-2xl font-semibold tracking-tight">How it works</h2>
        {/* A real sequence of steps, so a numbered list fits here. */}
        <ol className="mt-6 grid gap-8 sm:grid-cols-3">
          {[
            ['Connect Strava', 'Give Bandook permission to see and rename your activities. You can disconnect any time.'],
            ['Choose your packs', 'Bollywood is on from the start. Add Harry Potter, Dota 2 or packs made by other runners.'],
            ['Just go running', 'When a new activity arrives with its default name, Bandook swaps in a quote within a minute or so.'],
          ].map(([title, text], i) => (
            <li key={title}>
              <span className="font-display text-3xl font-semibold text-accent">{i + 1}</span>
              <h3 className="mt-2 font-semibold">{title}</h3>
              <p className="mt-1 text-muted">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      {packs.length > 0 && (
        <section className="mt-20 border-t border-line pt-10">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 className="font-display text-2xl font-semibold tracking-tight">Quote packs</h2>
            <Link to="/packs" className="text-sm font-medium text-accent-strong hover:underline">See all packs</Link>
          </div>
          <ul className="mt-4 divide-y divide-line">
            {packs.slice(0, 5).map(p => (
              <li key={p.id} className="flex items-baseline justify-between gap-4 py-3">
                <Link to={`/packs/${p.slug}`} className="font-medium hover:underline">{p.name}</Link>
                <span className="text-sm text-muted">
                  {p.coming_soon ? 'Coming soon' : `${number(p.quote_count)} quotes`}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
