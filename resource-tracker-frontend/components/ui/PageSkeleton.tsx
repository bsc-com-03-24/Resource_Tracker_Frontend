export default function PageSkeleton({
  contentOnly = false,
}: {
  contentOnly?: boolean;
}) {
  return (
    <div
      role="status"
      aria-label="Loading page"
      aria-busy="true"
      className="animate-pulse space-y-6 motion-reduce:animate-none"
    >
      {!contentOnly && (
        <div className="space-y-2">
          <div className="h-7 w-48 rounded bg-stone-200" />
          <div className="h-4 w-72 max-w-full rounded bg-stone-200" />
        </div>
      )}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div
            key={index}
            className="space-y-3 rounded-xl border border-stone-200 bg-white p-4"
          >
            <div className="h-3 w-24 rounded bg-stone-200" />
            <div className="h-7 w-16 rounded bg-stone-200" />
          </div>
        ))}
      </div>
      <div className="space-y-4 rounded-xl border border-stone-200 bg-white p-4 sm:p-5">
        <div className="h-5 w-40 rounded bg-stone-200" />
        <div className="h-10 w-full rounded bg-stone-100" />
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="h-10 w-full rounded bg-stone-100" />
        ))}
      </div>
      <span className="sr-only">Loading content</span>
    </div>
  );
}
