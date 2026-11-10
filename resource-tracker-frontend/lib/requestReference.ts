export interface ProjectOption {
  id: string;
  name: string;
  department: string;
}

export interface VendorOption {
  id: string;
  name: string;
}

export interface TeamOption {
  id: string;
  name: string;
  projects: ProjectOption[];
}

type Page<T> = { content: T[] };

async function getPage<T>(path: string, query = ""): Promise<T[]> {
  const response = await fetch(`/api/v1/${path}?page=0&size=100${query}`, {
    credentials: "include",
    cache: "no-store",
  });
  if (!response.ok) throw new Error("Unable to load request references.");
  const page = (await response.json()) as Page<T>;
  return page.content;
}

type ApiTeam = {
  id: number;
  name: string;
  projects: Array<{ id: number; name: string; code: string }>;
};

type ApiVendor = { id: number; name: string; status?: string };

export async function getTeams(): Promise<TeamOption[]> {
  const teams = await getPage<ApiTeam>("teams");
  return teams.map((team) => ({
    id: String(team.id),
    name: team.name,
    projects: team.projects.map((project) => ({
      id: String(project.id),
      name: project.name,
      department: "",
    })),
  }));
}

export async function getProjects(teamIds: number[]): Promise<ProjectOption[]> {
  const teams = await getTeams();
  const projects = teams
    .filter((team) => teamIds.includes(Number(team.id)))
    .flatMap((team) => team.projects);
  return Array.from(new Map(projects.map((project) => [project.id, project])).values());
}

export async function getVendors(): Promise<VendorOption[]> {
  const vendors = await getPage<ApiVendor>("vendors");
  return vendors.map((vendor) => ({ id: String(vendor.id), name: vendor.name }));
}
