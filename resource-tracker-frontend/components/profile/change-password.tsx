'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useActionState, useEffect, useId, useState } from 'react';
import { changePasswordAction, type FormState } from '@/app/profile/actions';
import { Field, inputClass, primaryButton, secondaryButton } from './Form-parts';

const initialState: FormState = { ok: false };

const fields = [
  { name: 'current', label: 'Current password' },
  { name: 'next', label: 'New password' },
  { name: 'confirm', label: 'Confirm new password' },
] as const;

function PasswordField({
  id,
  name,
  autoComplete,
  error,
}: {
  id: string;
  name: string;
  autoComplete: string;
  error?: string;
}) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <input
        id={id}
        name={name}
        type={visible ? 'text' : 'password'}
        autoComplete={autoComplete}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`${inputClass} pr-16`}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? 'Hide password' : 'Show password'}
        className="absolute inset-y-0 right-0 px-3 text-sm text-muted-foreground focus-visible:outline focus-visible:outline-2"
      >
        {visible ? 'Hide' : 'Show'}
      </button>
    </div>
  );
}

export function ChangePasswordForm() {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(changePasswordAction, initialState);
  const id = useId();

  useEffect(() => {
    if (state.ok) router.push('/profile');
  }, [state.ok, router]);

  return (
    <form action={formAction} className="flex flex-col gap-4" noValidate>
      {fields.map((f) => {
        const fieldId = `${id}-${f.name}`;
        const error = state.errors?.[f.name];
        return (
          <Field key={f.name} id={fieldId} label={f.label} error={error}>
            <PasswordField
              id={fieldId}
              name={f.name}
              autoComplete={f.name === 'current' ? 'current-password' : 'new-password'}
              error={error}
            />
          </Field>
        );
      })}

      <p className="text-xs text-muted-foreground">Use at least 8 characters.</p>

      <div className="mt-2 flex justify-end gap-3">
        <Link href="/profile" className={secondaryButton}>
          Cancel
        </Link>
        <button type="submit" disabled={pending} className={primaryButton}>
          {pending ? 'Updating…' : 'Update password'}
        </button>
      </div>
    </form>
  );
}