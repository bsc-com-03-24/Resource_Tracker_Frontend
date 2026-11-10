'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { setPassword } from '@/lib/usersApi';

function isStrongPassword(password: string): boolean {
  return (
    password.length >= 8 &&
    /[a-z]/.test(password) &&
    /[A-Z]/.test(password) &&
    /\d/.test(password) &&
    /[^A-Za-z0-9]/.test(password)
  );
}

export function PasswordSetupForm({
  initialCode = '',
  initialEmail = '',
}: {
  initialCode?: string;
  initialEmail?: string;
}) {
  const [complete, setComplete] = useState(false);
  const [code, setCode] = useState(initialCode);
  const [password, setNewPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function handleSetPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setNotice('');

    if (!isStrongPassword(password)) {
      setError(
        'Use at least 12 characters with an uppercase letter, a lowercase letter, a number, and a symbol.'
      );
      return;
    }
    if (password !== confirm) {
      setError('The passwords do not match.');
      return;
    }

    setBusy(true);
    try {
      await setPassword(code.trim(), password);
      setComplete(true);
      setNotice('Your password has been updated. You can now sign in.');
      setCode('');
      setNewPassword('');
      setConfirm('');
    } catch (passwordError) {
      setError(
        passwordError instanceof Error
          ? passwordError.message
          : 'Unable to update your password.'
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {error && (
        <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
          {notice}
        </p>
      )}

      {!complete && (
        <form onSubmit={handleSetPassword} className="flex flex-col gap-4">
          <p className="text-sm text-muted-foreground">
            {initialEmail ? (
              <>
                Enter the eight-digit setup or reset code sent to{' '}
                <span className="font-medium">{initialEmail}</span>, then choose a new
                password.
              </>
            ) : (
              'Enter the eight-digit setup or reset code sent to your email, then choose a new password.'
            )}
          </p>
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Eight-digit setup or reset code
            <input
              required
              inputMode="numeric"
              minLength={8}
              maxLength={8}
              pattern="[0-9]{8}"
              autoComplete="one-time-code"
              value={code}
              onChange={(event) => setCode(event.target.value)}
              className="w-full rounded-lg border border-border bg-surface px-3 py-2.5 text-sm"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            New password
            <input
              required
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(event) => setNewPassword(event.target.value)}
              className="w-full rounded-lg border border-border bg-surface px-3 py-2.5 text-sm"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Confirm new password
            <input
              required
              type="password"
              autoComplete="new-password"
              value={confirm}
              onChange={(event) => setConfirm(event.target.value)}
              className="w-full rounded-lg border border-border bg-surface px-3 py-2.5 text-sm"
            />
          </label>
          <p className="text-xs text-muted-foreground">
            At least 12 characters, including uppercase and lowercase letters, a number, and a symbol.
          </p>
          <button
            type="submit"
            disabled={busy}
            className="rounded-lg bg-accent px-4 py-2.5 text-sm font-medium text-accent-foreground disabled:opacity-60"
          >
            {busy ? 'Updating…' : 'Set password'}
          </button>
        </form>
      )}

      {complete && (
        <Link
          href="/login"
          className="inline-flex w-fit rounded-lg bg-accent px-4 py-2.5 text-sm font-medium text-accent-foreground"
        >
          Continue to login
        </Link>
      )}
    </div>
  );
}
