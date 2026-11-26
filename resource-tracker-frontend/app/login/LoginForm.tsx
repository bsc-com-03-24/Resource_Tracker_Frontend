'use client';

import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { login, dashboardFor } from '../../lib/auth';

const inputBase =
  'mt-1 block w-full rounded-md border bg-white px-3 py-2 text-base text-stone-900 ' +
  'placeholder:text-stone-400 focus-visible:outline-2 focus-visible:outline-offset-1 ' +
  'focus-visible:outline-teal-700';

export default function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [touched, setTouched] = useState({ username: false, password: false });
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const usernameError =
    touched.username && !username.trim() ? 'Enter your username' : '';
  const passwordError =
    touched.password && !password ? 'Enter your password' : '';

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError('');
    setTouched({ username: true, password: true });

    if (!username.trim() || !password) return;

    setSubmitting(true);
    const result = await login(username.trim(), password);
    setSubmitting(false);

    if (!result.ok) {
      setFormError(result.message);
      setPassword('');
      setTouched((t) => ({ ...t, password: false }));
      return;
    }

    const next = params.get('next');
    const safeNext =
      next && next.startsWith('/') && !next.startsWith('//') ? next : null;
    router.replace(safeNext ?? dashboardFor(result.user.role));
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="mt-6 rounded-xl border border-stone-200 bg-white p-6"
    >
      {formError && (
        <p
          role="alert"
          className="mb-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800"
        >
          {formError}
        </p>
      )}

      <div>
        <label htmlFor="username" className="text-sm font-medium text-stone-800">
          Username
        </label>
        <input
          id="username"
          name="username"
          type="text"
          autoComplete="username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          onBlur={() => setTouched((t) => ({ ...t, username: true }))}
          aria-invalid={!!usernameError}
          aria-describedby={usernameError ? 'username-error' : undefined}
          className={`${inputBase} ${usernameError ? 'border-red-500' : 'border-stone-300'}`}
        />
        {usernameError && (
          <p id="username-error" className="mt-1 text-sm text-red-700">
            {usernameError}
          </p>
        )}
      </div>
      <div className="mt-4">
        <label htmlFor="password" className="text-sm font-medium text-stone-800">
          Password
        </label>
        <div className="relative">
          <input
            id="password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onBlur={() => setTouched((t) => ({ ...t, password: true }))}
            aria-invalid={!!passwordError}
            aria-describedby={passwordError ? 'password-error' : undefined}
            className={`${inputBase} pr-16 ${passwordError ? 'border-red-500' : 'border-stone-300'}`}
          />
          <button
            type="button"
            onClick={() => setShowPassword((s) => !s)}
            aria-pressed={showPassword}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            title={showPassword ? 'Hide password' : 'Show password'}
            className="absolute right-2 top-1/2 mt-0.5 -translate-y-1/2 rounded p-2 text-teal-800 hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-teal-700"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
              {showPassword ? (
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
          </button>
        </div>
        {passwordError && (
          <p id="password-error" className="mt-1 text-sm text-red-700">
            {passwordError}
          </p>
        )}
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="mt-6 w-full rounded-md bg-teal-800 px-4 py-2.5 text-base font-medium text-white hover:bg-teal-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {submitting ? 'Logging in...' : 'Log in'}
      </button>

      <Link href="/password-setup" className="mt-4 block text-center text-sm text-teal-800 underline">
        Forgot Password / Set Up Password
      </Link>
    </form>
  );
}
