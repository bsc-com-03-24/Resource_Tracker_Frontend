import Link from "next/link";

export default function RequestSubmittedPage() {
  return (
    <section className="mx-auto max-w-xl rounded-xl border border-stone-200 bg-white p-8 text-center shadow-sm sm:p-10">
      <div
        className="mx-auto flex size-12 items-center justify-center rounded-full bg-green-100 text-2xl text-green-700"
        aria-hidden="true"
      >
        ✓
      </div>
      <h1 className="mt-5 text-2xl font-semibold text-stone-900">Request submitted successfully</h1>
      <p className="mt-3 text-sm text-stone-600">
        Your request has been submitted and is awaiting review.
      </p>
      <Link
        href="/requests"
        className="mt-6 inline-flex rounded-lg bg-teal-950 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-900"
      >
        Back to my requests
      </Link>
    </section>
  );
}
