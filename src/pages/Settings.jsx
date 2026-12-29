// Personal settings: auto-rename, description text, title length, preview,
// disconnect and log out.

import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../auth';
import { Button, Field, inputClass, Loading, Notice, PageHeader, Section, Toggle } from '../components/ui';

export default function Settings() {
  const { logout, refresh } = useAuth();
  const navigate = useNavigate();
  const [settings, setSettings] = useState(null);
  const [description, setDescription] = useState('');
  const [maxLength, setMaxLength] = useState(120);
  const [preview, setPreview] = useState(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);

  const loadPreview = () => api('/api/settings/preview')
    .then(setPreview)
    .catch(err => setPreview({ error: err.message }));

  useEffect(() => {
    api('/api/settings').then(s => {
      setSettings(s);
      setDescription(s.custom_description || '');
      setMaxLength(s.max_title_length);
    });
    loadPreview();
  }, []);

  async function save(changes) {
    setSaving(true);
    setMessage(null);
    try {
      const s = await api('/api/settings', { method: 'PUT', body: changes });
      setSettings(s);
      setMessage({ tone: 'good', text: 'Settings saved.' });
      loadPreview();
    } catch (err) {
      setMessage({ tone: 'bad', text: err.message });
    } finally {
      setSaving(false);
    }
  }

  async function disconnect() {
    if (!window.confirm('Disconnect Bandook from Strava? Auto-rename stops until you connect again. Titles already given stay as they are.')) return;
    await api('/api/me/disconnect', { method: 'POST' });
    await refresh();
    navigate('/dashboard');
  }

  if (!settings) return <Loading />;
  const dirty = description !== (settings.custom_description || '') || maxLength !== settings.max_title_length;

  return (
    <>
      <PageHeader title="Settings" />
      <div className="mb-6"><Notice tone={message?.tone} onClose={() => setMessage(null)}>{message?.text}</Notice></div>

      <Section title="Auto-rename">
        <div className="flex items-start justify-between gap-6">
          <p className="max-w-xl text-muted">
            When Strava sends a new activity with a default title like "Morning Run", Bandook replaces it with a quote.
            Titles you've written yourself are never changed.
          </p>
          <Toggle label="Auto-rename" checked={settings.auto_rename} disabled={saving} onChange={v => save({ auto_rename: v })} />
        </div>
      </Section>

      <Section title="Titles and descriptions">
        <div className="grid gap-8 md:grid-cols-2">
          <div className="space-y-6">
            <Field label={`Longest title: ${maxLength} characters`} hint="Longer quotes are skipped. Shorter titles read better in the Strava feed.">
              <input
                type="range" min="30" max="300" step="10"
                value={maxLength}
                onChange={e => setMaxLength(Number(e.target.value))}
                className="w-full accent-[var(--accent-strong)]"
              />
            </Field>
            <Field label="Description text" hint="Added under the quote's source in the activity description. Write {link} to insert Bandook's web address. Leave empty to use each pack's own text. Anything you write in a description yourself is kept.">
              <textarea
                rows={3}
                maxLength={500}
                value={description}
                onChange={e => setDescription(e.target.value)}
                placeholder="e.g. Named by Bandook. Sub-2 loading…"
                className={inputClass}
              />
            </Field>
            <Button variant="primary" disabled={!dirty} busy={saving} onClick={() => save({ custom_description: description, max_title_length: maxLength })}>
              Save changes
            </Button>
          </div>

          <div>
            <p className="mb-1.5 text-sm font-medium">Preview with saved settings</p>
            <div className="rounded-xl border border-line p-5">
              {!preview ? <Loading /> : preview.error ? <p className="text-bad">{preview.error}</p> : (
                <>
                  <p className="font-display text-xl font-semibold leading-snug tracking-tight">{preview.name}</p>
                  <p className="mt-3 whitespace-pre-line text-sm text-muted">{preview.description}</p>
                  <p className="mt-3 text-xs text-muted">From {preview.pack}</p>
                </>
              )}
            </div>
            <Button size="sm" variant="quiet" className="mt-2" onClick={loadPreview}>Show another</Button>
          </div>
        </div>
      </Section>

      <Section title="Account">
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" onClick={() => { logout(); navigate('/'); }}>Log out</Button>
          <Button variant="danger" onClick={disconnect}>Disconnect Strava</Button>
        </div>
        <p className="mt-3 max-w-xl text-sm text-muted">
          Disconnecting removes Bandook's access to your Strava account and deletes the access keys Bandook stored.
        </p>
      </Section>
    </>
  );
}
