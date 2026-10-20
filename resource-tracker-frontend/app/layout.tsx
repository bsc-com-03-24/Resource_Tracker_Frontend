import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import GlobalAppShell from "./components/GlobalAppShell";
import "./globals.css";
import { TeamAllocationProvider } from '@/lib/store/team-allocation-context';





const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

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
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <TeamAllocationProvider>
          <GlobalAppShell>{children}</GlobalAppShell>
        </TeamAllocationProvider>
      </body>
    </html>
  );
}