import RequestDetailPage from "@/components/requests/RequestDetailPage";
import { DEPARTMENT_MANAGER_DEPARTMENT } from "@/lib/demoUser";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <RequestDetailPage id={id} role="department-manager" department={DEPARTMENT_MANAGER_DEPARTMENT} />;
}
