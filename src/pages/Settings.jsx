// Personal settings: auto-rename, description text, title length, preview,
// disconnect and log out.

import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../auth';
import { Button, Field, inputClass, Loading, Notice, PageHeader, Section, Toggle } from '../components/ui';

// Activity groups (they match src/sports.js in the backend).
const ACTIVITY_GROUPS = [
  ['run', 'Runs'],
  ['ride', 'Rides'],
  ['walk', 'Walks & hikes'],
  ['swim', 'Swims'],
  ['workout', 'Workouts & gym'],
  ['other', 'Everything else'],
];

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
      api('/api/settings').then(setSettings).catch(() => {});   // undo optimistic changes
    } finally {
      setSaving(false);
    }
  }

  async function deleteAccount() {
    if (!window.confirm('Delete your Bandook account? This removes your settings, rename history, unpublished packs and Bandook\'s access to Strava. Titles already given stay on Strava. This can\'t be undone.')) return;
    try {
      await api('/api/me', { method: 'DELETE' });
      logout();
      navigate('/');
    } catch (err) {
      setMessage({ tone: 'bad', text: err.message });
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

        <fieldset className={`mt-6 ${settings.auto_rename ? '' : 'opacity-50'}`} disabled={!settings.auto_rename}>
          <legend className="mb-1 text-sm font-medium">Which activities</legend>
          <p className="mb-3 text-sm text-muted">Also used by "Rename all default titles". You can still rename any single activity yourself.</p>
          <div className="flex flex-wrap gap-2">
            {ACTIVITY_GROUPS.map(([value, label]) => {
              const on = settings.auto_rename_categories.includes(value);
              return (
                <label
                  key={value}
                  className={`flex cursor-pointer items-center gap-2 rounded-full border px-3.5 py-1.5 text-[15px] ${on ? 'border-accent/60 bg-accent/5' : 'border-line'}`}
                >
                  <input
                    type="checkbox"
                    className="accent-[var(--accent-fill)]"
                    checked={on}
                    onChange={() => {
                      const next = on
                        ? settings.auto_rename_categories.filter(c => c !== value)
                        : [...settings.auto_rename_categories, value];
                      if (next.length === 0) {
                        setMessage({ tone: 'bad', text: 'Keep at least one activity type. To stop automatic renames completely, switch auto-rename off.' });
                        return;
                      }
                      setSettings(prev => ({ ...prev, auto_rename_categories: next }));   // show it straight away
                      save({ auto_rename_categories: next });
                    }}
                  />
                  {label}
                </label>
              );
            })}
          </div>
        </fieldset>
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
            <fieldset>
              <legend className="mb-1.5 text-sm font-medium">What Bandook adds to the description</legend>
              <div className="space-y-2">
                {[
                  ['full', 'Quote credit and a line of text', 'e.g. "— Sholay (1975)" and the pack\'s note, or your own text below'],
                  ['credit', 'Quote credit only', 'Just "— Sholay (1975)"'],
                  ['none', 'Nothing', 'Only the title changes; the description is left alone'],
                ].map(([value, label, hint]) => (
                  <label key={value} className="flex cursor-pointer items-start gap-3">
                    <input
                      type="radio" name="description_mode" value={value}
                      checked={settings.description_mode === value}
                      onChange={() => {
                        // Show the choice straight away ("optimistic" update);
                        // save() puts back the server's value if saving fails.
                        setSettings(prev => ({ ...prev, description_mode: value }));
                        save({ description_mode: value });
                      }}
                      className="mt-1 accent-[var(--accent-fill)]"
                    />
                    <span><span className="block text-[15px]">{label}</span><span className="block text-sm text-muted">{hint}</span></span>
                  </label>
                ))}
              </div>
            </fieldset>
            {settings.description_mode === 'full' && (
              <Field label="Your own text (optional)" hint="Replaces the pack's note. Write {link} to insert Bandook's web address. Leave empty to use each pack's own text. Anything you write in a description yourself is always kept.">
                <textarea
                  rows={3}
                  maxLength={500}
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  placeholder="e.g. Named by Bandook. Sub-2 loading…"
                  className={inputClass}
                />
              </Field>
            )}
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
                  {preview.description
                    ? <p className="mt-3 whitespace-pre-line text-sm text-muted">{preview.description}</p>
                    : <p className="mt-3 text-sm text-muted">Description left unchanged.</p>}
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
          <Button variant="danger" onClick={deleteAccount}>Delete my account</Button>
        </div>
        <p className="mt-3 max-w-xl text-sm text-muted">
          Disconnecting removes Bandook's access to Strava but keeps your settings for when you come back.
          Deleting your account also erases your settings, rename history and unpublished packs.
          Packs you published stay in the pack list without your name.
        </p>
      </Section>
    </>
  );
}
