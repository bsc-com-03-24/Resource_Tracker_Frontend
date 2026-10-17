import RequestsOverview from "@/components/requests/RequestsOverview";
import { DEPARTMENT_MANAGER_DEPARTMENT } from "@/lib/demoUser";

export default function DepartmentRequestsPage() {
  return <RequestsOverview title="Department Requests" department={DEPARTMENT_MANAGER_DEPARTMENT} />;
}
