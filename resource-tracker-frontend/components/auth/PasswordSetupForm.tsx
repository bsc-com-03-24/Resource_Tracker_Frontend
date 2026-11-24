'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { requestPasswordCode, setPassword } from '@/lib/usersApi';

function isStrongPassword(password: string): boolean {
  return (
    password.length >= 12 &&
    /[a-z]/.test(password) &&
    /[A-Z]/.test(password) &&
    /\d/.test(password) &&
    /[^A-Za-z0-9]/.test(password)
  );
}

function VisibilityIcon({ visible }: { visible: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
      {visible ? (
        <>
          <path d="M3 3l18 18" />
          <path d="M10.6 10.6a2 2 0 002.8 2.8" />
          <path d="M9.9 5.2A10.9 10.9 0 0112 5c6.4 0 10 7 10 7a14.8 14.8 0 01-3.1 3.8" />
          <path d="M6.6 6.6C3.6 8.4 2 12 2 12s3.6 7 10 7a10 10 0 004-.8" />
        </>
      ) : (
        <>
          <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
          <circle cx="12" cy="12" r="3" />
        </>
      )}
    </svg>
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
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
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
            <span className="relative block">
              <input
                required
                minLength={12}
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={password}
                onChange={(event) => setNewPassword(event.target.value)}
                className="w-full rounded-lg border border-border bg-surface px-3 py-2.5 pr-11 text-sm"
              />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? 'Hide new password' : 'Show new password'}
                aria-pressed={showPassword}
                className="absolute inset-y-0 right-0 flex items-center px-3 text-muted-foreground hover:text-foreground"
              >
                <VisibilityIcon visible={showPassword} />
              </button>
            </span>
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Confirm new password
            <span className="relative block">
              <input
                required
                minLength={12}
                type={showConfirm ? 'text' : 'password'}
                autoComplete="new-password"
                value={confirm}
                onChange={(event) => setConfirm(event.target.value)}
                className="w-full rounded-lg border border-border bg-surface px-3 py-2.5 pr-11 text-sm"
              />
              <button
                type="button"
                onClick={() => setShowConfirm((visible) => !visible)}
                aria-label={showConfirm ? 'Hide confirmation password' : 'Show confirmation password'}
                aria-pressed={showConfirm}
                className="absolute inset-y-0 right-0 flex items-center px-3 text-muted-foreground hover:text-foreground"
              >
                <VisibilityIcon visible={showConfirm} />
              </button>
            </span>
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
