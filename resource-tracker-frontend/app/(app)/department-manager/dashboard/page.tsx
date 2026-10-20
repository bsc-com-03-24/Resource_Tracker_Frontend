import RequestsOverview from "@/components/requests/RequestsOverview";
import { DEPARTMENT_MANAGER_DEPARTMENT } from "@/lib/demoUser";

export default function DepartmentActivityPage() {
  return <RequestsOverview title="Department Activity" department={DEPARTMENT_MANAGER_DEPARTMENT} />;
}
