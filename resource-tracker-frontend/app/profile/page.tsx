import { getProfile } from '@/lib/profile';
import { PersonalDetails } from '@/components/profile/personalDetails';

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
}

export default async function ProfilePage() {
  const profile = await getProfile();

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 p-6">
      <section className="flex items-center gap-6 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6">
        <div
          aria-hidden="true"
          className="flex h-24 w-24 items-center justify-center rounded-full border-2 border-[var(--color-accent)] bg-[var(--color-skeleton)] text-2xl font-semibold"
        >
          {initials(profile.name)}
        </div>
        <div>
          <h1 className="text-xl font-semibold">{profile.name}</h1>
          <p className="text-sm text-[var(--color-muted)]">{profile.position}</p>
        </div>
      </section>

      <section className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6">
        <h2 className="mb-4 text-lg font-semibold">Personal details</h2>
        <PersonalDetails profile={profile} />
      </section>
    </main>
  );
}