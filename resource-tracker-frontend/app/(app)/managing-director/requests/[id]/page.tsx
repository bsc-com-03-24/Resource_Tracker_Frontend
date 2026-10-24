import RequestDetailPage from "@/components/requests/RequestDetailPage";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <RequestDetailPage id={id} role="managing-director" />;
}
