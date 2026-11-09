import Link from 'next/link';
import { PasswordSetupForm } from '@/components/auth/PasswordSetupForm';

export const metadata = { title: 'Set or reset password | Resource Tracker' };

export default async function PasswordSetupPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string | string[] }>;
}) {
  const { code } = await searchParams;
  const initialCode = Array.isArray(code) ? code[0] ?? '' : code ?? '';

  return (
    <main className="flex min-h-screen items-center justify-center bg-stone-100 px-4 py-10">
      <section className="w-full max-w-md rounded-xl border border-border bg-surface p-6">
        <h1 className="text-xl font-semibold">Set or reset your password</h1>
        <p className="mb-5 mt-2 text-sm text-muted-foreground">
          Use an eight-digit setup or reset code to create a strong password.
        </p>
        <PasswordSetupForm initialCode={initialCode} />
        <Link href="/login" className="mt-5 block text-sm text-muted-foreground underline">
          Back to login
        </Link>
      </section>
    </main>
  );
}
