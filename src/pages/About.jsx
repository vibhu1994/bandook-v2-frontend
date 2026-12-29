// About the creator, how to support Bandook, and how Bandook uses data.
// Edit the text here freely: it's plain JSX.

import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { api } from '../api';
import { Button } from '../components/ui';

// ---- Your details (change here) ----
const UPI_ID = 'vibhu.1994@okaxis';
const UPI_NAME = 'Vibhu Gupta';
const STRAVA_PROFILE = 'https://www.strava.com/athletes/94975934';

// A "upi://pay" link opens any UPI app (GPay, PhonePe, Paytm...) on a phone,
// with the payee filled in. The same link inside a QR code works when
// scanned from a laptop screen.
const UPI_LINK = `upi://pay?${new URLSearchParams({ pa: UPI_ID, pn: UPI_NAME, cu: 'INR', tn: 'Support Bandook' })}`;

export default function About() {
  const [creator, setCreator] = useState(null);
  const [qr, setQr] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    // Name and Strava photo come from the admin account (filled in when you
    // log in), so the photo stays current without uploading anything.
    api('/api/creator').then(setCreator).catch(() => {});
    QRCode.toDataURL(UPI_LINK, { width: 360, margin: 1, color: { dark: '#1f2328', light: '#ffffff' } }).then(setQr);
  }, []);

  async function copyUpi() {
    await navigator.clipboard.writeText(UPI_ID);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const name = creator?.display_name || UPI_NAME;

  return (
    <div className="grid gap-12 md:grid-cols-[1.4fr_1fr]">
      <article>
        <div className="flex items-center gap-4">
          {creator?.profile_photo_url
            ? <img src={creator.profile_photo_url} alt={name} className="size-20 rounded-full border border-line object-cover" />
            : <span className="grid size-20 place-items-center rounded-full bg-panel font-display text-2xl font-semibold text-muted">{name[0]}</span>}
          <div>
            <h1 className="font-display text-3xl font-semibold tracking-tight">Over10k</h1>
            <a href={creator?.strava_url || STRAVA_PROFILE} target="_blank" rel="noreferrer" className="font-medium text-accent-strong hover:underline">
              {name} on Strava
            </a>
          </div>
        </div>

        <div className="mt-8 max-w-[62ch] space-y-4 text-lg leading-relaxed">
          <p>
            Over10k is an amateur runner, still chasing a sub-2-hour half marathon. Along the way the number of
            runs shot up, and Bandok.com was fun for a while, but the titles it generated weren't very relatable.
          </p>
          <p>
            So Bandook came along, to let every runner choose where their titles come from: Bollywood, books,
            games, or a pack they made themselves.
          </p>
          <p className="text-muted">
            Bandook is free, and it's built and hosted by one person. If it makes your feed a little more fun,
            you can chip in towards development and hosting.
          </p>
        </div>

        <section className="mt-12 border-t border-line pt-8">
          <h2 className="font-display text-xl font-semibold tracking-tight">What Bandook does with your data</h2>
          <ul className="mt-4 max-w-[62ch] list-disc space-y-2 pl-5 text-muted">
            <li>It can see only activities visible to everyone or your followers. "Only You" activities and the hidden parts of routes inside your privacy zones are never shared with Bandook.</li>
            <li>It reads recent activities only to find default titles, and changes only the title and, if you choose, the end of the description.</li>
            <li>It stores your name, Strava photo, encrypted access keys, and a history of the titles it changed. Nothing else about your activities is kept, and nothing is shared or shown to anyone else.</li>
            <li>Delete your account in Settings, or remove Bandook in your Strava settings, and everything Bandook stored about you is erased.</li>
          </ul>
        </section>
      </article>

      <aside className="h-fit rounded-2xl border border-line p-6">
        <h2 className="font-display text-xl font-semibold tracking-tight">Support Bandook</h2>
        <p className="mt-2 text-muted">Any amount helps cover hosting and the Strava subscription the app needs.</p>
        {qr && <img src={qr} alt={`UPI QR code for ${UPI_ID}`} className="mx-auto mt-6 w-full max-w-[220px] rounded-lg border border-line bg-white p-2" />}
        <p className="mt-3 text-center text-sm text-muted">Scan with any UPI app</p>

        <div className="mt-6 flex items-center justify-between gap-3 rounded-lg bg-panel px-4 py-3">
          <code className="truncate font-sans text-[15px] font-medium">{UPI_ID}</code>
          <Button size="sm" variant="quiet" onClick={copyUpi}>{copied ? 'Copied' : 'Copy'}</Button>
        </div>
        {/* Only phones know what to do with upi:// links, so show this on small screens. */}
        <a href={UPI_LINK} className="mt-3 block rounded-lg bg-accent-fill px-4 py-2.5 text-center font-medium text-white md:hidden">
          Pay with a UPI app
        </a>
      </aside>
    </div>
  );
}
