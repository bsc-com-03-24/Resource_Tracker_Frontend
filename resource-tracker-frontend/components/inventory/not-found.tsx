import Link from 'next/link';

// Shown for any route that has not been built yet, such as My Profile or Settings.
export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#f1f0ec] px-4 text-center text-[#1f3d36]">
      <h1 className="text-2xl font-semibold">Page not available</h1>
      <p className="text-sm text-[#5f6b66]">This page has not been built yet.</p>
      <Link href="/inventory" className="text-sm text-[#9a4a2f] underline">
        Back to inventory
      </Link>
    </main>
  );
}
