'use client';

import { useEffect, useState, useSyncExternalStore, type CSSProperties } from 'react';
import { fetchSettings, saveSettings } from '../../lib/settings/api';
import type { Theme, UserSettings } from '../../lib/settings/types';
import { useCurrentUser } from '../../lib/useCurrentUser';

// The theme colors are CSS variables set on this page's own container, so they
// change only the Settings page. When the whole system is brought together,
// these can move to the root layout to apply everywhere.
const PALETTE = {
  light: {
    bg: '#f1f0ec', card: '#fdfcf8', border: '#d6d2c6', text: '#1f3d36', muted: '#5f6b66',
    accent: '#1f3d36', selected: '#e4ece7', ok: '#1f6b45',
    errBg: '#f6e3db', errBorder: '#9a4a2f', errText: '#7a3a24',
  },
  dark: {
    bg: '#16211e', card: '#1f2d29', border: '#3f544c', text: '#e8efe9', muted: '#a3b5ac',
    accent: '#8fd0b8', selected: '#2a3f38', ok: '#8fd0b8',
    errBg: '#3a2620', errBorder: '#c47a5a', errText: '#f0c3b0',
  },
} as const;

function toVars(p: (typeof PALETTE)[keyof typeof PALETTE]): CSSProperties {
  return {
    '--st-bg': p.bg, '--st-card': p.card, '--st-border': p.border, '--st-text': p.text,
    '--st-muted': p.muted, '--st-accent': p.accent, '--st-selected': p.selected, '--st-ok': p.ok,
    '--st-err-bg': p.errBg, '--st-err-border': p.errBorder, '--st-err-text': p.errText,
  } as CSSProperties;
}

const OPTIONS: { value: Theme; label: string; description: string }[] = [
  { value: 'light', label: 'Light', description: 'Bright background with dark text.' },
  { value: 'dark', label: 'Dark', description: 'Dark background that is easier on the eyes at night.' },
  { value: 'system', label: 'System default', description: 'Matches your device’s setting and changes with it.' },
];

function Swatch({ kind }: { kind: Theme }) {
  if (kind === 'system') {
    return (
      <div
        aria-hidden="true"
        className="h-16 rounded-lg border border-[#8a8f88]"
        style={{ background: 'linear-gradient(90deg, #f1f0ec 50%, #16211e 50%)' }}
      />
    );
  }
  const dark = kind === 'dark';
  return (
    <div
      aria-hidden="true"
      className="h-16 rounded-lg border p-2.5"
      style={{ background: dark ? '#16211e' : '#f1f0ec', borderColor: dark ? '#4b625a' : '#cfcabc' }}
    >
      <div className="h-2 w-3/5 rounded" style={{ background: dark ? '#e8efe9' : '#1f3d36' }} />
      <div className="mt-1.5 h-2 w-2/5 rounded" style={{ background: dark ? '#4b625a' : '#b9b5aa' }} />
    </div>
  );
}

// Follows the device's light/dark setting, including live changes.
function subscribeToDevice(onChange: () => void) {
  const mq = window.matchMedia('(prefers-color-scheme: dark)');
  mq.addEventListener('change', onChange);
  return () => mq.removeEventListener('change', onChange);
}
const deviceIsDark = () => window.matchMedia('(prefers-color-scheme: dark)').matches;

type Result = { key: string; data?: UserSettings; error?: string };
type Status = 'idle' | 'saving' | 'saved' | 'error';

export default function SettingsView() {
  const { user, loading: userLoading } = useCurrentUser();
  const [reload, setReload] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  const [pending, setPending] = useState<Theme | null>(null);
  const [status, setStatus] = useState<Status>('idle');
  const [failedTheme, setFailedTheme] = useState<Theme | null>(null);
  const deviceDark = useSyncExternalStore(subscribeToDevice, deviceIsDark, () => false);

  const key = `${user?.id ?? 'none'}|${reload}`;

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    fetchSettings(user).then(
      (data) => {
        if (!cancelled) setResult({ key, data });
      },
      (e: unknown) => {
        if (!cancelled) {
          setResult({ key, error: e instanceof Error ? e.message : 'Something went wrong.' });
        }
      }
    );
    return () => {
      cancelled = true;
    };
  }, [key, user]);

  if (userLoading || !user) return <p className="p-8 text-[#5f6b66]">Loading...</p>;

  const current = result && result.key === key ? result : null;
  const loaded = current?.data !== undefined;
  const theme: Theme = pending ?? current?.data?.theme ?? 'light';
  const resolved = theme === 'system' ? (deviceDark ? 'dark' : 'light') : theme;

  function choose(next: Theme) {
    if (!user) return;
    setPending(next);
    setStatus('saving');
    setFailedTheme(null);
    saveSettings(user, { theme: next }).then(
      (saved) => {
        setResult((r) => (r ? { ...r, data: saved } : r));
        setPending(null);
        setStatus('saved');
      },
      () => {
        // Keep the previous theme if saving did not work.
        setPending(null);
        setStatus('error');
        setFailedTheme(next);
      }
    );
  }

  return (
    // 61px is the height of the shared header, so the themed area reaches the bottom.
    <div
      style={toVars(PALETTE[resolved])}
      className="min-h-[calc(100vh-61px)] bg-[var(--st-bg)] px-8 py-7 text-[var(--st-text)]"
    >
      <div className="max-w-3xl">
        <h1 className="text-3xl font-semibold">Settings</h1>
        <p className="mb-6 mt-1.5 text-sm text-[var(--st-muted)]">
          Manage your personal preferences. They are saved to your account.
        </p>

        {current?.error && (
          <p
            role="alert"
            className="mb-4 rounded-lg border border-[var(--st-err-border)] bg-[var(--st-err-bg)] px-4 py-3 text-sm text-[var(--st-err-text)]"
          >
            {current.error}{' '}
            <button type="button" onClick={() => setReload((n) => n + 1)} className="underline">
              Try again
            </button>
          </p>
        )}

        {!current && <p className="text-sm text-[var(--st-muted)]">Loading your settings...</p>}

        {loaded && (
          <section className="rounded-xl border border-[var(--st-border)] bg-[var(--st-card)] p-5">
            <h2 className="text-lg font-semibold">Appearance</h2>
            <p className="mb-4 mt-1 text-sm text-[var(--st-muted)]">Choose how this page looks.</p>

            <fieldset className="grid gap-3.5 sm:grid-cols-3" disabled={status === 'saving'}>
              <legend className="sr-only">Theme</legend>
              {OPTIONS.map((o) => {
                const on = theme === o.value;
                return (
                  <label
                    key={o.value}
                    className={`block cursor-pointer rounded-xl border-2 p-3.5 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[var(--st-accent)] ${on ? 'border-[var(--st-accent)] bg-[var(--st-selected)]' : 'border-[var(--st-border)]'}`}
                  >
                    <span className="mb-2.5 flex items-center gap-2 font-semibold">
                      <input
                        type="radio"
                        name="theme"
                        value={o.value}
                        checked={on}
                        onChange={() => choose(o.value)}
                        className="size-4 accent-[var(--st-accent)]"
                      />
                      {o.label}
                    </span>
                    <Swatch kind={o.value} />
                    <span className="mt-2.5 block text-[13px] text-[var(--st-muted)]">{o.description}</span>
                  </label>
                );
              })}
            </fieldset>

            <div className="mt-4 min-h-6 text-sm" aria-live="polite">
              {status === 'saving' && <p className="text-[var(--st-muted)]">Saving...</p>}
              {status === 'saved' && (
                <p role="status" className="text-[var(--st-ok)]">
                  Saved. Your theme is remembered whenever you sign in.
                </p>
              )}
              {status === 'error' && (
                <p role="alert" className="text-[var(--st-err-text)]">
                  Couldn’t save your settings. Your previous theme is still in use.{' '}
                  <button
                    type="button"
                    onClick={() => failedTheme && choose(failedTheme)}
                    className="font-medium underline"
                  >
                    Try again
                  </button>
                </p>
              )}
            </div>
          </section>
        )}

        <section className="mt-5 rounded-xl border border-dashed border-[var(--st-muted)] p-5">
          <div className="flex items-center gap-2.5">
            <h2 className="text-lg font-semibold">Notifications</h2>
            <span className="rounded-full border border-[var(--st-muted)] px-2 py-0.5 text-xs text-[var(--st-muted)]">
              Coming soon
            </span>
          </div>
          <p className="mt-1.5 text-sm text-[var(--st-muted)]">
            You will be able to turn specific notifications on or off here once the list of
            notification types is confirmed.
          </p>
        </section>
      </div>
    </div>
  );
}
