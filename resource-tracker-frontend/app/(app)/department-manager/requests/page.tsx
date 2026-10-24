import RequestHistory from "@/components/requests/RequestHistory";
import { DEPARTMENT_MANAGER_DEPARTMENT } from "@/lib/demoUser";

export default function DepartmentRequestsPage() {
  return (
    <RequestHistory
      title="Department Requests"
      description={`Request history for the ${DEPARTMENT_MANAGER_DEPARTMENT} department.`}
      basePath="/department-manager/requests"
      department={DEPARTMENT_MANAGER_DEPARTMENT}
      showPriority
    />
  );
}
