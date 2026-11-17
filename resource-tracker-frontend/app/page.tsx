import Link from 'next/link';

export default function Home() {
  return (
    <main className="min-h-screen bg-[#f5f3ee] text-[#1f3d36]">
      <section className="mx-auto flex min-h-screen max-w-6xl flex-col px-6 py-10 lg:px-10">
        <header className="flex flex-col gap-4 border-b border-[#dfe5e1] pb-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#5f6b66]">
              Resource Tracker
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
              Plan resources with clarity.
            </h1>
          </div>
          <Link
            href="/login"
            className="inline-flex items-center justify-center rounded-full bg-[#1f3d36] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#274942]"
          >
            Sign in
          </Link>
        </header>

        <div className="grid flex-1 items-center gap-8 py-10 lg:grid-cols-[1.2fr_0.8fr]">
          <div>
            <p className="inline-flex rounded-full border border-[#d7e2dc] bg-white px-3 py-1 text-xs font-medium uppercase tracking-[0.16em] text-[#355a53]">
              Built for teams, departments and leaders
            </p>
            <h2 className="mt-6 max-w-xl text-4xl font-bold leading-tight sm:text-5xl">
              Keep demand, inventory and approvals in one place.
            </h2>
            <p className="mt-5 max-w-xl text-lg text-[#5f6b66]">
              Resource Tracker helps teams request equipment, track project needs,
              and give managers a clear view of priority work across departments.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
            </div>
          </div>

          <div className="rounded-3xl border border-[#dfe5e1] bg-white p-6 shadow-sm">
            <div className="space-y-5">
              {[
                'Track requests from request to approval',
                'Monitor resource availability per team and department',
                'Give leaders a simple overview of department health',
                'Keep communication moving with status notifications',
              ].map((feature) => (
                <div key={feature} className="flex items-start gap-3 rounded-2xl bg-[#f5f7f6] p-3">
                  <span className="mt-1 flex h-6 w-6 items-center justify-center rounded-full bg-[#d7eae3] text-sm font-bold text-[#1f3d36]">
                    ✓
                  </span>
                  <p className="text-sm font-medium text-[#1f3d36]">{feature}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}