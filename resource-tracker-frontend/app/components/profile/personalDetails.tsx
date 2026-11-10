'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { FALLBACK_PROFILE_TITLES, getProfile, getProfileTitles, saveProfile, type Profile, type ProfileUpdate } from '@/lib/profile';
import { useCurrentUser } from '@/lib/useCurrentUser';
import { Field, inputClass, primaryButton, secondaryButton } from './Form-parts';

const EMPTY: Profile = {
  firstName: '', middleName: '', lastName: '', username: '', role: '', position: '',
  phoneNumber: '', address: '', title: '',
};

export function ProfilePage() {
  const { user, loading: userLoading } = useCurrentUser();
  const [profile, setProfile] = useState<Profile>(EMPTY);
  const [titles, setTitles] = useState<string[]>(FALLBACK_PROFILE_TITLES);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError('');
    try {
      const [current, titleOptions] = await Promise.all([getProfile(), getProfileTitles()]);
      setProfile(current);
      setTitles(titleOptions);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load your profile.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => { void load(); }, [load]);

  const fullName = [profile.firstName, profile.middleName, profile.lastName].filter(Boolean).join(' ');
  const role = profile.role || user?.role || '';
  const roleLabel = role
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
  const rows: [string, string][] = [
    ['First name', profile.firstName], ['Middle name', profile.middleName], ['Last name', profile.lastName],
    ['Username', profile.username || user?.username || ''], ['Role', roleLabel], ['Position', profile.position],
    ['Phone number', profile.phoneNumber], ['Address', profile.address], ['Title', profile.title],
  ];

  async function onSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true); setError(''); setMessage('');
    const form = new FormData(event.currentTarget);
    const update: ProfileUpdate = {
      firstName: String(form.get('firstName') ?? '').trim(),
      middleName: String(form.get('middleName') ?? '').trim(),
      lastName: String(form.get('lastName') ?? '').trim(),
      position: String(form.get('position') ?? '').trim(),
      phoneNumber: String(form.get('phoneNumber') ?? '').trim(),
      address: String(form.get('address') ?? '').trim(),
      title: String(form.get('title') ?? ''),
    };
    try {
      const saved = await saveProfile(update);
      setProfile(saved);
      setEditing(false);
      setMessage('Profile changes saved.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to save your profile.');
    } finally { setSaving(false); }
  }

  if (userLoading || loading) return <p className="p-8 text-muted-foreground">Loading profile…</p>;
  if (!user) return null;

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 p-6">
      <section className="flex items-center gap-6 rounded-xl border border-border bg-surface p-6">
        <div aria-hidden="true" className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-highlight bg-avatar text-2xl font-semibold">
          {fullName.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('') || user.name.slice(0, 1).toUpperCase()}
        </div>
        <div><h1 className="text-xl font-semibold">{fullName || user.name}</h1><p className="text-sm text-muted-foreground">{profile.position}</p></div>
      </section>
      <section className="rounded-xl border border-border bg-surface p-6">
        <h2 className="mb-4 text-lg font-semibold">Personal details</h2>
        {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}
        {message && <p role="status" className="mb-4 rounded-lg bg-green-50 p-3 text-sm text-green-800">{message}</p>}
        {editing ? <form onSubmit={onSave} className="flex flex-col gap-4">
          {(['firstName', 'middleName', 'lastName', 'position', 'phoneNumber', 'address'] as const).map((name) => {
            const labels = { firstName: 'First name', middleName: 'Middle name (optional)', lastName: 'Last name', position: 'Position (optional)', phoneNumber: 'Phone number', address: 'Address' };
            return <Field key={name} id={`profile-${name}`} label={labels[name]}>
              <input id={`profile-${name}`} name={name} defaultValue={profile[name]} className={inputClass} type={name === 'phoneNumber' ? 'tel' : 'text'} />
            </Field>;
          })}
          <Field id="profile-title" label="Title">
            <select id="profile-title" name="title" defaultValue={profile.title} className={inputClass} required>
              <option value="" disabled>Select a title</option>
              {profile.title && !titles.includes(profile.title) && <option value={profile.title}>{profile.title}</option>}
              {titles.map((title) => <option key={title} value={title}>{title}</option>)}
            </select>
          </Field>
          <p className="text-xs text-muted-foreground">Username and role are managed by your administrator.</p>
          <div className="flex gap-3">
            <button type="submit" disabled={saving} className={primaryButton}>{saving ? 'Saving…' : 'Save changes'}</button>
            <button type="button" disabled={saving} onClick={() => { setEditing(false); setError(''); }} className={secondaryButton}>Cancel</button>
          </div>
        </form> : <>
          <dl>{rows.map(([label, value]) => <div key={label} className="flex items-center justify-between gap-4 border-b border-border py-3 last:border-0"><dt className="text-sm text-muted-foreground">{label}</dt><dd className="text-right font-medium">{value || '—'}</dd></div>)}</dl>
          <button type="button" onClick={() => { setMessage(''); setEditing(true); }} className={`${primaryButton} mt-6`}>Edit Profile</button>
        </>}
      </section>
      <section className="rounded-xl border border-border bg-surface p-6">
        <h2 className="mb-2 text-lg font-semibold">Account security</h2>
        <p className="mb-4 text-sm text-muted-foreground">Change your password using your current password. If you forgot it, use the reset flow from login.</p>
        <Link href="/profile/change-password" className={primaryButton}>Change password</Link>
      </section>
    </main>
  );
}
