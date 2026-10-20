'use client';

import { useActionState, useEffect, useId, useState, type ReactNode } from 'react';
import {
  changePasswordAction,
  updateProfileAction,
  type FormState,
} from '@/app/profile/actions';
import type { Profile } from '@/lib/profile';
import { Dialog } from '@/components/ui/dialog';

const initialState: FormState = { ok: false };

const buttonBase =
  'inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-60';
const primaryButton = `${buttonBase} bg-[var(--color-accent)] text-white`;
const secondaryButton = `${buttonBase} border border-[var(--color-border)] bg-[var(--color-surface)]`;

const inputClass =
  'w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2.5 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 aria-[invalid=true]:border-red-600';

export function PersonalDetails({ profile }: { profile: Profile }) {
  const [editOpen, setEditOpen] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);

  const rows: [string, string][] = [
    ['Name', profile.name],
    ['Email', profile.email],
    ['Position', profile.position],
    ['Home Address', profile.address],
    ['Contact', profile.contact],
  ];

  return (
    <>
      <dl>
        {rows.map(([label, value]) => (
          <div
            key={label}
            className="flex items-center justify-between gap-4 border-b border-[var(--color-border)] py-3"
          >
            <dt className="text-sm text-[var(--color-muted)]">{label}</dt>
            <dd className="text-right font-medium">{value}</dd>
          </div>
        ))}
        <div className="flex items-center justify-between gap-4 py-3">
          <dt className="text-sm text-[var(--color-muted)]">Password</dt>
          <dd className="font-medium">
            <span aria-hidden="true">••••••••</span>
            <span className="sr-only">Password hidden</span>
          </dd>
        </div>
      </dl>

      <div className="mt-6 flex flex-wrap gap-3">
        <button type="button" onClick={() => setEditOpen(true)} className={primaryButton}>
          Edit Profile
        </button>
        <button type="button" onClick={() => setPasswordOpen(true)} className={secondaryButton}>
          Change Password
        </button>
      </div>

      <EditProfileDialog
        open={editOpen}
        onClose={() => setEditOpen(false)}
        profile={profile}
      />
      <ChangePasswordDialog
        open={passwordOpen}
        onClose={() => setPasswordOpen(false)}
      />
    </>
  );
}

/* ---------- Shared field ---------- */

function Field({
  id,
  label,
  error,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}

/* ---------- Edit profile ---------- */

function EditProfileDialog({
  open,
  onClose,
  profile,
}: {
  open: boolean;
  onClose: () => void;
  profile: Profile;
}) {
  return (
    <Dialog open={open} onClose={onClose} title="Edit profile">
      {open && <EditProfileForm profile={profile} onDone={onClose} />}
    </Dialog>
  );
}

function EditProfileForm({ profile, onDone }: { profile: Profile; onDone: () => void }) {
  const [state, formAction, pending] = useActionState(updateProfileAction, initialState);
  const id = useId();

  useEffect(() => {
    if (state.ok) onDone();
  }, [state.ok, onDone]);

  const fields: { name: keyof Profile; label: string; type?: string }[] = [
    { name: 'name', label: 'Name' },
    { name: 'email', label: 'Email', type: 'email' },
    { name: 'position', label: 'Position' },
    { name: 'address', label: 'Home address' },
    { name: 'contact', label: 'Contact', type: 'tel' },
  ];

  return (
    <form action={formAction} className="flex flex-col gap-4" noValidate>
      {fields.map((f) => {
        const fieldId = `${id}-${f.name}`;
        const error = state.errors?.[f.name];
        return (
          <Field key={f.name} id={fieldId} label={f.label} error={error}>
            <input
              id={fieldId}
              name={f.name}
              type={f.type ?? 'text'}
              defaultValue={profile[f.name]}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? `${fieldId}-error` : undefined}
              className={inputClass}
            />
          </Field>
        );
      })}

      <div className="mt-2 flex justify-end gap-3">
        <button type="button" onClick={onDone} className={secondaryButton}>
          Cancel
        </button>
        <button type="submit" disabled={pending} className={primaryButton}>
          {pending ? 'Saving…' : 'Save changes'}
        </button>
      </div>
    </form>
  );
}

/* ---------- Change password ---------- */

function ChangePasswordDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Dialog open={open} onClose={onClose} title="Change password">
      {open && <ChangePasswordForm onDone={onClose} />}
    </Dialog>
  );
}

function ChangePasswordForm({ onDone }: { onDone: () => void }) {
  const [state, formAction, pending] = useActionState(changePasswordAction, initialState);
  const id = useId();

  useEffect(() => {
    if (state.ok) onDone();
  }, [state.ok, onDone]);

  const fields = [
    { name: 'current', label: 'Current password' },
    { name: 'next', label: 'New password' },
    { name: 'confirm', label: 'Confirm new password' },
  ] as const;

  return (
    <form action={formAction} className="flex flex-col gap-4" noValidate>
      {fields.map((f) => {
        const fieldId = `${id}-${f.name}`;
        const error = state.errors?.[f.name];
        return (
          <Field key={f.name} id={fieldId} label={f.label} error={error}>
            <input
              id={fieldId}
              name={f.name}
              type="password"
              autoComplete={f.name === 'current' ? 'current-password' : 'new-password'}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? `${fieldId}-error` : undefined}
              className={inputClass}
            />
          </Field>
        );
      })}

      <p className="text-xs text-[var(--color-muted)]">Use at least 8 characters.</p>

      <div className="mt-2 flex justify-end gap-3">
        <button type="button" onClick={onDone} className={secondaryButton}>
          Cancel
        </button>
        <button type="submit" disabled={pending} className={primaryButton}>
          {pending ? 'Updating…' : 'Update password'}
        </button>
      </div>
    </form>
  );
}