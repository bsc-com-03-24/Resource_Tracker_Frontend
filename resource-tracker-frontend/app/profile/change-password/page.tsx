import Link from 'next/link';
import { ChangePasswordForm } from '../../components/profile/change-password';

export default function ChangePasswordPage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-6 p-6">
      <Link href="/profile" className="text-sm text-muted-foreground">
        ← Back to profile
      </Link>
      <section className="rounded-xl border border-border bg-surface p-6">
        <h1 className="mb-4 text-lg font-semibold">Change password</h1>
        <ChangePasswordForm />
        <Link href="/password-setup" className="mt-5 block text-sm text-muted-foreground underline">
          Forgot your current password? Reset it here.
        </Link>
      </section>
    </main>
  );
}
