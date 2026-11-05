// PLACEHOLDER DATA. The project does not have vendors or projects yet.
// When the backend provides them (for example GET /api/projects and GET /api/vendors),
// replace the bodies of getProjects and getVendors. The form will not need to change.

export interface ProjectOption {
  id: string;
  name: string;
  department: string;
}

export interface VendorOption {
  id: string;
  name: string;
}

const PROJECTS: ProjectOption[] = [
  { id: "prj-001", name: "Data Pipeline", department: "Engineering" },
  { id: "prj-002", name: "ML Training Cluster", department: "Engineering" },
  { id: "prj-003", name: "Office Network Upgrade", department: "Infrastructure" },
  { id: "prj-004", name: "Server Room Refresh", department: "Infrastructure" },
  { id: "prj-005", name: "Brand Refresh", department: "Marketing" },
  { id: "prj-006", name: "Office Refresh", department: "Marketing" },
  { id: "prj-007", name: "Site Safety Week", department: "Operations" },
  { id: "prj-008", name: "Records Digitisation", department: "Administration" },
];

const VENDORS: VendorOption[] = [
  { id: "ven-001", name: "TechSupply Ltd" },
  { id: "ven-002", name: "CloudHardware Inc" },
  { id: "ven-003", name: "NetWorks Ltd" },
  { id: "ven-004", name: "OfficeWorld" },
  { id: "ven-005", name: "Computer Mart Ltd" },
  { id: "ven-006", name: "Safety First Supplies" },
];

const wait = () => new Promise((resolve) => setTimeout(resolve, 200));

export async function getProjects(department?: string): Promise<ProjectOption[]> {
  await wait();
  return PROJECTS.filter((p) => !department || p.department === department);
}

export async function getVendors(): Promise<VendorOption[]> {
  await wait();
  return [...VENDORS];
}
