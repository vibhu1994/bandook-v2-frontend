// Small helpers for showing numbers and dates the way runners expect.

export function km(meters) {
  if (meters == null) return '';
  return `${(meters / 1000).toFixed(2)} km`;
}

// 3134 seconds -> "52:14"; 3910 -> "1:05:10"
export function duration(seconds) {
  if (seconds == null) return '';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  const pad = n => String(n).padStart(2, '0');
  return h ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

// "Tue 29 Dec, 6:40 am" in the viewer's own timezone
export function dateTime(iso) {
  return new Date(iso).toLocaleString('en-IN', {
    weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit',
  });
}

export function shortDate(iso) {
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export const number = n => Number(n).toLocaleString('en-IN');

// "— Mogambo, Mr. India (1987)"
export function credit(quote) {
  const who = [quote.attribution, quote.source].filter(Boolean).join(', ');
  return who ? `${who}${quote.year ? ` (${quote.year})` : ''}` : '';
}
