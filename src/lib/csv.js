// =====================================================================
// CSV: reading uploads and making the template.
// =====================================================================
// CSV looks simple ("split on commas") but isn't: a quote can contain commas,
// quote marks or line breaks, e.g.   "He said ""Always"", and meant it"
// So we use Papa Parse, a well-tested CSV library, instead of split(',').

import Papa from 'papaparse';

export const CSV_COLUMNS = ['text', 'source', 'attribution', 'year'];

// Read a File chosen by the user. Resolves to:
//   { quotes: [{text, source, attribution, year}], skipped: [rowNumbers], missingTextColumn }
export function parseQuotesCsv(file) {
  return new Promise((resolve, reject) => {
    Papa.parse(file, {
      header: true,                 // first row = column names
      skipEmptyLines: 'greedy',     // ignore blank lines
      // Normalise headers: strip Excel's invisible byte order mark, spaces,
      // capitals. "Text " and "TEXT" both become "text".
      transformHeader: h => h.replace(/^\uFEFF/, '').trim().toLowerCase(),
      complete: ({ data, meta }) => {
        if (!meta.fields?.includes('text')) {
          resolve({ quotes: [], skipped: [], missingTextColumn: true });
          return;
        }
        const quotes = [];
        const skipped = [];
        data.forEach((row, i) => {
          const text = (row.text || '').trim();
          // Row numbers as the user sees them in Excel: +2 because of the
          // header row and because spreadsheets count from 1.
          if (!text) { skipped.push(i + 2); return; }
          quotes.push({
            text,
            source: (row.source || '').trim() || null,
            attribution: (row.attribution || '').trim() || null,
            year: (row.year || '').trim() || null,
            row: i + 2,
          });
        });
        resolve({ quotes, skipped, missingTextColumn: false });
      },
      error: reject,
    });
  });
}

// A ready-to-fill template with two example rows.
export function templateCsv(sourceLabel = 'Source') {
  const examples = {
    Book: [['It does not do to dwell on dreams and forget to live', "Philosopher's Stone", 'Dumbledore', '1997']],
    Hero: [['Get over here!', 'Pudge', '', '']],
    Movie: [['Mogambo khush hua', 'Mr. India', 'Mogambo', '1987']],
  }[sourceLabel] || [['Your quote here', 'Where it is from', 'Who said it', '2001']];

  // Papa.unparse adds the CSV quoting/escaping for us.
  return Papa.unparse([CSV_COLUMNS, ...examples, ['Quotes with commas, or "quote marks", work too', '', '', '']]);
}

export function downloadText(text, filename) {
  // \uFEFF so Excel reads the file as UTF-8 (Hindi and accents display correctly)
  const url = URL.createObjectURL(new Blob(['\uFEFF' + text], { type: 'text/csv;charset=utf-8' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: filename });
  a.click();
  URL.revokeObjectURL(url);
}
