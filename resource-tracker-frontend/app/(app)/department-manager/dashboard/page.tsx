import RequestHistory from "@/components/requests/RequestHistory";
import { DEPARTMENT_MANAGER_DEPARTMENT } from "@/lib/demoUser";

export default function DepartmentActivityPage() {
  return (
    <RequestHistory
      title="Department Activity"
      description={`Requests from the ${DEPARTMENT_MANAGER_DEPARTMENT} department.`}
      basePath="/department-manager/requests"
      department={DEPARTMENT_MANAGER_DEPARTMENT}
      compact
      showPriority
    />
  );
}
