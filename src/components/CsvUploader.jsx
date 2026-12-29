// CSV upload: pick file -> check & preview -> upload in batches -> result.
// Used by authors (their packs) and the admin (official packs); the page
// passes in `uploadBatch`, the function that sends one batch to the right
// endpoint.

import { useRef, useState } from 'react';
import { downloadText, parseQuotesCsv, templateCsv } from '../lib/csv';
import { number } from '../lib/format';
import { Button, Notice } from './ui';

const BATCH_SIZE = 500;   // the backend accepts at most 500 quotes per request

export default function CsvUploader({ uploadBatch, sourceLabel, onDone }) {
  const fileInput = useRef(null);
  const [parsed, setParsed] = useState(null);       // result of reading the file
  const [progress, setProgress] = useState(null);   // { done, total }
  const [result, setResult] = useState(null);       // { tone, text }

  async function onFile(e) {
    const file = e.target.files[0];
    e.target.value = '';   // allow choosing the same file again later
    if (!file) return;
    setResult(null);
    try {
      const p = await parseQuotesCsv(file);
      if (p.missingTextColumn) {
        setParsed(null);
        setResult({ tone: 'bad', text: 'This file has no "text" column. Start from the template so the column names match.' });
        return;
      }
      setParsed({ ...p, fileName: file.name });
    } catch {
      setResult({ tone: 'bad', text: "Couldn't read that file. Save it as CSV (UTF-8) and try again." });
    }
  }

  async function upload() {
    const { quotes } = parsed;
    let added = 0, skipped = 0;
    setProgress({ done: 0, total: quotes.length });
    try {
      for (let start = 0; start < quotes.length; start += BATCH_SIZE) {
        const batch = quotes.slice(start, start + BATCH_SIZE);
        try {
          const r = await uploadBatch(batch.map(({ row, ...q }) => q));
          added += r.added;
          skipped += r.skipped_duplicates;
        } catch (err) {
          // The backend reports "Quote 7: ..." (position inside the batch).
          // Translate that into the spreadsheet row the user can find.
          const m = err.message.match(/^Quote (\d+): (.*)$/);
          const msg = m ? `Row ${batch[Number(m[1]) - 1].row}: ${m[2]}` : err.message;
          throw new Error(`${msg}${added ? ` (${number(added)} quotes before this row were already added)` : ''}`);
        }
        setProgress({ done: Math.min(start + BATCH_SIZE, quotes.length), total: quotes.length });
      }
      setResult({ tone: 'good', text: `Added ${number(added)} quotes${skipped ? `, skipped ${number(skipped)} already in the pack` : ''}.` });
      setParsed(null);
    } catch (err) {
      setResult({ tone: 'bad', text: err.message });
    } finally {
      setProgress(null);
      onDone?.();
    }
  }

  return (
    <div className="rounded-xl border border-line p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-medium">Upload a CSV file</p>
          <p className="text-sm text-muted">Columns: text (required), source, attribution, year. Fill it in Excel or Google Sheets.</p>
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="quiet" onClick={() => downloadText(templateCsv(sourceLabel), 'bandook-quotes-template.csv')}>
            Download template
          </Button>
          <Button size="sm" onClick={() => fileInput.current.click()} disabled={Boolean(progress)}>Choose file</Button>
          <input ref={fileInput} type="file" accept=".csv,text/csv" className="hidden" onChange={onFile} />
        </div>
      </div>

      {parsed && (
        <div className="mt-5 border-t border-line pt-4">
          <p className="text-sm">
            <span className="font-medium">{parsed.fileName}</span>: {number(parsed.quotes.length)} quotes found
            {parsed.skipped.length > 0 && <>; {parsed.skipped.length === 1 ? `row ${parsed.skipped[0]} has` : `${parsed.skipped.length} rows have`} no text and will be skipped{parsed.skipped.length > 1 && <> (rows {parsed.skipped.slice(0, 8).join(', ')}{parsed.skipped.length > 8 ? '…' : ''})</>}</>}.
            Duplicates already in the pack are skipped automatically.
          </p>
          {parsed.quotes.length > 0 && (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-muted">
                  <tr><th className="py-1 pr-3 font-normal">Row</th><th className="py-1 pr-3 font-normal">Text</th><th className="py-1 pr-3 font-normal">Source</th><th className="py-1 pr-3 font-normal">Attribution</th><th className="py-1 font-normal">Year</th></tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {parsed.quotes.slice(0, 5).map(q => (
                    <tr key={q.row}><td className="py-1.5 pr-3 text-muted">{q.row}</td><td className="py-1.5 pr-3">{q.text}</td><td className="py-1.5 pr-3">{q.source}</td><td className="py-1.5 pr-3">{q.attribution}</td><td className="py-1.5">{q.year}</td></tr>
                  ))}
                </tbody>
              </table>
              {parsed.quotes.length > 5 && <p className="mt-1 text-sm text-muted">…and {number(parsed.quotes.length - 5)} more</p>}
            </div>
          )}
          <div className="mt-4 flex gap-2">
            <Button variant="primary" onClick={upload} busy={Boolean(progress)} disabled={parsed.quotes.length === 0}>
              {progress ? `Uploading ${number(progress.done)} of ${number(progress.total)}…` : `Upload ${number(parsed.quotes.length)} quotes`}
            </Button>
            {!progress && <Button variant="quiet" onClick={() => setParsed(null)}>Cancel</Button>}
          </div>
        </div>
      )}

      {result && <div className="mt-4"><Notice tone={result.tone} onClose={() => setResult(null)}>{result.text}</Notice></div>}
    </div>
  );
}
