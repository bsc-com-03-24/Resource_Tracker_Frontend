import { Suspense } from 'react';
import LoginForm from './LoginForm';

export const metadata = { title: 'Log in | Resource Tracker' };

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-stone-100 px-4 py-10">
      <div className="w-full max-w-sm">
        <h1 className="text-2xl font-semibold tracking-tight text-stone-900">
          Log in to Resource Tracker
        </h1>
        <p className="mt-2 text-sm text-stone-600">
          Use the username and password for your account.
        </p>
        <Suspense fallback={null}>
          <LoginForm />
        </Suspense>
      </div>
    </main>
  );
}