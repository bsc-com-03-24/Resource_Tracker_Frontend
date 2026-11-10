import type { ReactNode } from "react";

// The app shell provides the page gutter for request pages.
export default function RequestsLayout({ children }: { children: ReactNode }) {
  return (
    <div className="w-full">{children}</div>
  );
}
