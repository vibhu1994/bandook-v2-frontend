// "Activities": recent Strava activities with Rename buttons, plus history.

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, LOGIN_URL } from '../api';
import { useAuth } from '../auth';
import { dateTime, duration, km } from '../lib/format';
import { Button, ButtonLink, Empty, Loading, Notice, PageHeader, Section } from '../components/ui';

export default function Dashboard() {
  const { user } = useAuth();
  const [activities, setActivities] = useState(null);
  const [history, setHistory] = useState([]);
  const [settings, setSettings] = useState(null);
  const [renamingId, setRenamingId] = useState(null);
  const [justRenamed, setJustRenamed] = useState(null);
  const [sweeping, setSweeping] = useState(false);
  const [message, setMessage] = useState(null);   // { tone, text }

  const loadHistory = () => api('/api/renames').then(setHistory).catch(() => {});

  useEffect(() => {
    if (!user.strava_connected) return;
    api('/api/activities')
      .then(setActivities)
      .catch(err => { setActivities([]); setMessage({ tone: 'bad', text: err.message }); });
    api('/api/settings').then(setSettings).catch(() => {});
    loadHistory();
  }, [user.strava_connected]);

  async function rename(activity) {
    setRenamingId(activity.id);
    setMessage(null);
    try {
      const result = await api(`/api/activities/${activity.id}/rename`, { method: 'POST' });
      // Update just that row in place, instead of reloading everything.
      setActivities(list => list.map(a => a.id === activity.id ? { ...a, name: result.newName, has_default_name: false } : a));
      setJustRenamed(activity.id);
      loadHistory();
    } catch (err) {
      setMessage({ tone: 'bad', text: err.message });
    } finally {
      setRenamingId(null);
    }
  }

  async function renameAllDefaults() {
    setSweeping(true);
    setMessage(null);
    try {
      const { renamed } = await api('/api/rename/sweep', { method: 'POST' });
      if (renamed.length === 0) {
        setMessage({ tone: 'info', text: 'Nothing to rename: none of your activities from the last two weeks still have a default title.' });
      } else {
        const names = Object.fromEntries(renamed.map(r => [String(r.activityId), r.newName]));
        setActivities(list => list.map(a => names[a.id] ? { ...a, name: names[a.id], has_default_name: false } : a));
        setMessage({ tone: 'good', text: `Renamed ${renamed.length} ${renamed.length === 1 ? 'activity' : 'activities'}.` });
        loadHistory();
      }
    } catch (err) {
      setMessage({ tone: 'bad', text: err.message });
    } finally {
      setSweeping(false);
    }
  }

  if (!user.strava_connected) {
    return (
      <div className="max-w-lg">
        <PageHeader title="Reconnect Strava">
          Bandook no longer has access to your Strava account, so it can't rename activities.
          This happens if you disconnected Bandook or removed it in Strava's settings.
        </PageHeader>
        <ButtonLink href={LOGIN_URL} variant="primary">Connect with Strava</ButtonLink>
      </div>
    );
  }

  const defaultCount = activities?.filter(a => a.has_default_name).length || 0;

  return (
    <>
      <PageHeader
        title={`Hi, ${user.display_name.split(' ')[0]}`}
        actions={<Button variant="primary" onClick={renameAllDefaults} busy={sweeping}>Rename all default titles</Button>}
      >
        {settings && (settings.auto_rename
          ? <>Auto-rename is on: new activities with a default title get a quote automatically. <Link to="/settings" className="text-ink underline underline-offset-2">Settings</Link></>
          : <>Auto-rename is off, so only the activities you rename here change. <Link to="/settings" className="text-ink underline underline-offset-2">Turn it on</Link></>)}
      </PageHeader>

      <div className="mb-6"><Notice tone={message?.tone} onClose={() => setMessage(null)}>{message?.text}</Notice></div>

      <Section
        title="Recent activities"
        description={activities && defaultCount > 0 ? `${defaultCount} still ${defaultCount === 1 ? 'has' : 'have'} a default title.` : undefined}
      >
        {activities === null ? <Loading /> : activities.length === 0 ? (
          <Empty>No activities yet. Record one on Strava and it will show up here.</Empty>
        ) : (
          <ul className="divide-y divide-line">
            {activities.map(a => (
              <li key={a.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className={`font-display text-lg font-semibold leading-snug tracking-tight ${justRenamed === a.id ? 'just-renamed' : ''}`}>
                    {a.has_default_name && <span className="mr-2 inline-block size-2 rounded-full bg-accent align-middle" title="Default title" />}
                    {a.name}
                  </p>
                  <p className="mt-1 flex flex-wrap gap-x-4 text-sm text-muted">
                    <span>{dateTime(a.start_date)}</span>
                    <span>{a.sport_type}</span>
                    {a.distance_m > 0 && <span>{km(a.distance_m)}</span>}
                    <span>{duration(a.moving_time_s)}</span>
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <a
                    href={`https://www.strava.com/activities/${a.id}`}
                    target="_blank" rel="noreferrer"
                    className="px-2 text-sm font-medium text-accent-strong hover:underline"
                  >
                    View on Strava
                  </a>
                  <Button size="sm" onClick={() => rename(a)} busy={renamingId === a.id} disabled={renamingId !== null && renamingId !== a.id}>
                    {a.has_default_name ? 'Rename' : 'New title'}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Rename history" description="The last 20 titles Bandook gave your activities.">
        {history.length === 0 ? <Empty>Nothing renamed yet.</Empty> : (
          <ul className="divide-y divide-line">
            {history.map((r, i) => (
              <li key={i} className="py-3 text-[15px]">
                <p><span className="text-muted line-through decoration-accent/60">{r.old_name}</span></p>
                <p className="font-medium">{r.new_name}</p>
                <p className="mt-0.5 text-sm text-muted">
                  {dateTime(r.created_at)}
                  {r.pack_name && <> from {r.pack_name}</>}
                  {r.trigger === 'webhook' && <>, automatically</>}
                  {r.trigger === 'sweep' && <>, caught up later</>}
                </p>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </>
  );
}
