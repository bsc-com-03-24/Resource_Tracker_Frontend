import type { Metadata } from "next";
import Script from "next/script";
import GlobalAppShell from "./components/GlobalAppShell";
import "./globals.css";
import { TeamAllocationProvider } from '@/lib/store/team-allocation-context';

export const metadata: Metadata = {
  title: "Resource Tracker",
  description: "Manage resource requests across your organization.",
};
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className="h-full antialiased"
    >
      <body className="min-h-full flex flex-col">
        <Script id="resource-tracker-theme-init" strategy="beforeInteractive">{`try { var t = localStorage.getItem('resource-tracker:theme'); var d = t === 'dark' || (t === 'system' && matchMedia('(prefers-color-scheme: dark)').matches); document.documentElement.classList.toggle('dark', !!d); document.documentElement.style.colorScheme = d ? 'dark' : 'light'; } catch (_) {}`}</Script>
        <TeamAllocationProvider>
          <GlobalAppShell>{children}</GlobalAppShell>
        </TeamAllocationProvider>
      </body>
    </html>
  );
}
