import { notFound, redirect } from 'next/navigation';
import ComingSoon from '@/components/layout/ComingSoon';
import { findPage, firstVisiblePath, isRole } from '@/lib/nav';

// Catch-all placeholder: every route in lib/nav.ts shows "Coming soon" until a real page exists.
//
// To build a real page, add a folder with its own page.tsx, e.g.
//   app/(app)/team-lead/requests/new/page.tsx
// Static folders win over this catch-all, and the shared layout still wraps them.

interface Props {
  params: Promise<{ role: string; slug?: string[] }>;
}

export default async function PlaceholderPage({ params }: Props) {
  const { role, slug = [] } = await params;

  if (!isRole(role)) notFound();
  if (slug.length === 0) redirect(`/${role}/${firstVisiblePath(role)}`);

  const page = findPage(role, slug);
  if (!page) notFound();

  return <ComingSoon title={page.label} />;
}
