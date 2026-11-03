import type { ReactNode } from "react";

// Spacing for every request page. The app shell does not pad its content.
export default function RequestsLayout({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-10 sm:px-8 lg:px-12 lg:py-14">
      {children}
    </div>
  );
}
