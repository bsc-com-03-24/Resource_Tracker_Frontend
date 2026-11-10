'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { requestPasswordCode, setPassword } from '@/lib/usersApi';
import { PasswordInput } from '@/components/ui/PasswordInput';

type Step = 'email' | 'password' | 'complete';

function isStrongPassword(password: string): boolean {
  return (
    password.length >= 8 &&
    /[a-z]/.test(password) &&
    /[A-Z]/.test(password) &&
    /\d/.test(password) &&
    /[^A-Za-z0-9]/.test(password)
  );
}

export function PasswordSetupForm({ initialCode = '' }: { initialCode?: string }) {
  const [step, setStep] = useState<Step>(initialCode ? 'password' : 'email');
  const [email, setEmail] = useState(initialEmail);
  const [code, setCode] = useState(initialCode);
  const [password, setNewPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function handleRequestCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setNotice('');
    setBusy(true);
    try {
      await requestPasswordCode(email.trim());
      setStep('password');
      setNotice(
        'If an account exists for this email, a password setup code has been sent.'
      );
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'Unable to send a verification code.'
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleResendCode() {
    setError('');
    setNotice('');
    setBusy(true);
    try {
      await requestPasswordCode(email.trim());
      setNotice(
        'If an account exists for this email, a verification code has been sent.'
      );
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'Unable to resend the verification code.'
      );
    } finally {
      setBusy(false);
    }
  }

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
      setStep('complete');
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

      {step === 'email' && (
        <form onSubmit={handleRequestCode} className="flex flex-col gap-4">
          <p className="text-sm text-muted-foreground">
            Enter your account email to receive a verification code.
          </p>
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Email
            <input
              required
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="w-full rounded-lg border border-border bg-surface px-3 py-2.5 text-sm"
            />
          </label>
          <button
            type="submit"
            disabled={busy}
            className="rounded-lg bg-accent px-4 py-2.5 text-sm font-medium text-accent-foreground disabled:opacity-60"
          >
            {busy ? 'Sending…' : 'Send verification code'}
          </button>
        </form>
      )}

      {step === 'password' && (
        <form onSubmit={handleSetPassword} className="flex flex-col gap-4">
          <p className="text-sm text-muted-foreground">
            {email ? (
              <>
                Enter the eight-digit code sent to{' '}
                <span className="font-medium">{email}</span>, then choose a new
                password.
              </>
            ) : (
              'Enter the eight-digit code from your setup email, then choose a new password.'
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
          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={busy}
              className="rounded-lg bg-accent px-4 py-2.5 text-sm font-medium text-accent-foreground disabled:opacity-60"
            >
              {busy ? 'Updating…' : 'Set password'}
            </button>
            {email ? (
              <button
                type="button"
                disabled={busy}
                onClick={handleResendCode}
                className="rounded-lg border border-border px-4 py-2.5 text-sm font-medium disabled:opacity-60"
              >
                {busy ? 'Sending…' : 'Resend verification code'}
              </button>
            ) : (
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setStep('email');
                  setCode('');
                  setNotice('');
                  setError('');
                }}
                className="rounded-lg border border-border px-4 py-2.5 text-sm font-medium"
              >
                Use another email
              </button>
            )}
          </div>
        </form>
      )}

      {step === 'complete' && (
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
