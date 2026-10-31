'use client';

import Link from 'next/link';
import { useActionState, useEffect, useId, useState } from 'react';
import { updateProfileAction, type FormState } from '@/app/profile/actions';
import type { Profile } from '@/lib/profile';
import { Field, inputClass, primaryButton, secondaryButton } from './Form-parts';

const initialState: FormState = { ok: false };

const FIELDS: { name: keyof Profile; label: string; type?: string }[] = [
  { name: 'name', label: 'Name' },
  { name: 'email', label: 'Email', type: 'email' },
  { name: 'position', label: 'Position' },
  { name: 'address', label: 'Home address' },
  { name: 'contact', label: 'Contact', type: 'tel' },
];

export function PersonalDetails({ profile }: { profile: Profile }) {
  const [isEditing, setIsEditing] = useState(false);

  return isEditing ? (
    <EditProfileForm profile={profile} onDone={() => setIsEditing(false)} />
  ) : (
    <ProfileView profile={profile} onEdit={() => setIsEditing(true)} />
  );
}

function ProfileView({ profile, onEdit }: { profile: Profile; onEdit: () => void }) {
  return (
    <>
      <dl>
        {FIELDS.map(({ name, label }) => (
          <div
            key={name}
            className="flex items-center justify-between gap-4 border-b border-border py-3"
          >
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <dd className="text-right font-medium">{profile[name]}</dd>
          </div>
        ))}
        <div className="flex items-center justify-between gap-4 py-3">
          <dt className="text-sm text-muted-foreground">Password</dt>
          <dd className="font-medium">
            <span aria-hidden="true">••••••••</span>
            <span className="sr-only">Password hidden</span>
          </dd>
        </div>
      </dl>

      <div className="mt-6 flex flex-wrap gap-3">
        <button type="button" onClick={onEdit} className={primaryButton}>
          Edit Profile
        </button>
        <Link href="/profile/change-password" className={secondaryButton}>
          Change Password
        </Link>
      </div>
    </>
  );
}

function EditProfileForm({ profile, onDone }: { profile: Profile; onDone: () => void }) {
  const [state, formAction, pending] = useActionState(updateProfileAction, initialState);
  const id = useId();

  useEffect(() => {
    if (state.ok) onDone();
  }, [state.ok, onDone]);

  return (
    <form action={formAction} className="flex flex-col gap-4" noValidate>
      {FIELDS.map((f) => {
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

      <div className="mt-2 flex gap-3">
        <button type="submit" disabled={pending} className={primaryButton}>
          {pending ? 'Saving…' : 'Save changes'}
        </button>
        <button type="button" onClick={onDone} className={secondaryButton}>
          Cancel
        </button>
      </div>
    </form>
  );
}