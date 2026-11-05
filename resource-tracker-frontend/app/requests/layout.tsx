import type { ReactNode } from "react";

// Spacing for every request page. The app shell does not pad its content.
export default function RequestsLayout({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-6xl px-6 py-12 sm:px-10 lg:px-14 lg:py-16">
      {children}
    </div>
  );
}
