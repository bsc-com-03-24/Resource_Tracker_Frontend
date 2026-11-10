import Link from 'next/link';
import { PasswordSetupForm } from '../../components/auth/PasswordSetupForm';

export const metadata = { title: 'Set or reset password | Resource Tracker' };

export default async function PasswordSetupPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string | string[]; email?: string | string[] }>;
}) {
  const { code, email } = await searchParams;
  const initialCode = Array.isArray(code) ? code[0] ?? '' : code ?? '';
  const initialEmail = Array.isArray(email) ? email[0] ?? '' : email ?? '';

  return (
    <main className="flex min-h-screen items-center justify-center bg-stone-100 px-4 py-10">
      <section className="w-full max-w-md rounded-xl border border-border bg-surface p-6">
        <h1 className="text-xl font-semibold">
          {initialEmail ? 'Verify your email' : 'Set or reset your password'}
        </h1>
        <p className="mb-5 mt-2 text-sm text-muted-foreground">
          {initialEmail
            ? 'Enter the setup code sent to your email, then create your password.'
            : 'Use an eight-digit setup or reset code to create your password.'}
        </p>
        <PasswordSetupForm initialCode={initialCode} initialEmail={initialEmail} />
        <Link href="/login" className="mt-5 block text-sm text-muted-foreground underline">
          Back to login
        </Link>
      </section>
    </main>
  );
}
