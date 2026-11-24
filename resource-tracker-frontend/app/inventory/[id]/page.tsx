
import { Suspense } from 'react';
import ResourceDetail from './ResourceDetail';

export const metadata = { title: 'Resource | Resource Tracker' };

export default async function ResourcePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <Suspense fallback={null}>
      <ResourceDetail id={id} />
    </Suspense>
  );
}
