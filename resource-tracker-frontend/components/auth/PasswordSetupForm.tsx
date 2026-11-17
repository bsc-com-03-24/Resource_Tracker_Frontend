'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { requestPasswordCode, setPassword } from '@/lib/usersApi';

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
  const [email, setEmail] = useState(initialEmail);
  const [password, setNewPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [resending, setResending] = useState(false);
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

  async function handleResendCode() {
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setError('Add your email address before requesting a new code.');
      return;
    }

    setError('');
    setNotice('');
    setResending(true);

    try {
      const result = await requestPasswordCode(trimmedEmail);
      setNotice(result.message || 'A new password code has been sent.');
    } catch (resendError) {
      setError(
        resendError instanceof Error
          ? resendError.message
          : 'Unable to resend the code.'
      );
    } finally {
      setResending(false);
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
            Email address
            <input
              required
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="w-full rounded-lg border border-border bg-surface px-3 py-2.5 text-sm"
            />
          </label>
          <div className="flex items-center gap-2">
            <label className="flex-1 flex flex-col gap-1.5 text-sm font-medium">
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
            <button
              type="button"
              onClick={handleResendCode}
              disabled={resending || !email.trim()}
              className="mt-6 rounded-lg border border-[#cdd9d4] bg-white px-3 py-2.5 text-xs font-semibold text-[#1f3d36] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {resending ? 'Sending…' : 'Resend code'}
            </button>
          </div>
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
