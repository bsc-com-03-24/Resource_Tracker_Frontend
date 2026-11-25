export type TeamRecord = {
  id: number;
  name: string;
  description: string;
  department: { id: number; name: string } | null;
  manager: { id: number; name: string } | null;
  projects: Array<{ id: number; name: string; code: string | null }>;
  active: boolean;
};
export type TeamFilters = {
  search?: string;
  page?: number;
  size?: number;
  sort?: "name" | "isActive" | "createdAt";
  direction?: "asc" | "desc";
  departmentId?: number;
  managerId?: number;
  projectId?: number;
  isActive?: boolean;
};
export type TeamPage = {
  content: TeamRecord[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
};
export type TeamMember = {
  id: number;
  username: string;
  email: string;
  fullName: string;
  role: string;
  active: boolean;
  teamIds: number[];
};
export type MemberFilters = {
  search?: string;
  page?: number;
  size?: number;
  sort?: "username" | "email" | "fullName" | "role" | "active";
  direction?: "asc" | "desc";
  role?: string;
  active?: boolean;
};
export type Paged<T> = {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
};

export class TeamApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "TeamApiError";
  }
}
const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null;
function relation(v: unknown): { id: number; name: string } | null {
  return isRecord(v) && typeof v.id === "number" && typeof v.name === "string"
    ? { id: v.id, name: v.name }
    : null;
}
function parseTeam(v: unknown): TeamRecord {
  if (!isRecord(v) || typeof v.id !== "number" || typeof v.name !== "string")
    throw new Error("The API returned an invalid team record.");
  return {
    id: v.id,
    name: v.name,
    description: typeof v.description === "string" ? v.description : "",
    department: relation(v.department),
    manager: relation(v.manager),
    projects: Array.isArray(v.projects)
      ? v.projects.flatMap((p) =>
          isRecord(p) && typeof p.id === "number" && typeof p.name === "string"
            ? [
                {
                  id: p.id,
                  name: p.name,
                  code: typeof p.code === "string" ? p.code : null,
                },
              ]
            : [],
        )
      : [],
    active: typeof v.active === "boolean" ? v.active : v.isActive === true,
  };
}
function parseMember(v: unknown): TeamMember {
  if (
    !isRecord(v) ||
    typeof v.id !== "number" ||
    typeof v.username !== "string" ||
    typeof v.email !== "string" ||
    typeof v.role !== "string"
  )
    throw new Error("The API returned an invalid team member record.");
  return {
    id: v.id,
    username: v.username,
    email: v.email,
    fullName: typeof v.fullName === "string" ? v.fullName : v.username,
    role: v.role,
    active: typeof v.active === "boolean" ? v.active : v.isActive === true,
    teamIds: Array.isArray(v.teams)
      ? v.teams.flatMap((team) =>
          isRecord(team) && typeof team.id === "number" ? [team.id] : [],
        )
      : Array.isArray(v.teamIds)
        ? v.teamIds.filter((id): id is number => typeof id === "number")
        : [],
  };
}
async function request(path: string, init?: RequestInit): Promise<unknown> {
  const endpoint = `/api/v1${path}`;
  let response: Response;
  try {
    response = await fetch(endpoint, {
      ...init,
      credentials: "same-origin",
      cache: "no-store",
      headers: {
        ...(init?.body ? { "Content-Type": "application/json" } : {}),
        ...init?.headers,
      },
    });
  } catch (error) {
    throw new Error(
      `${endpoint}: network error${error instanceof Error ? ` (${error.message})` : ""}`,
    );
  }
  const text = await response.text();
  let body: unknown;
  try {
    body = text ? JSON.parse(text) : undefined;
  } catch {
    body = undefined;
  }
  if (!response.ok) {
    const fallback: Record<number, string> = {
      400: "The team or membership request is invalid.",
      401: "Authentication is required. Sign in again.",
      403: "Your account is not permitted to perform this team action.",
      404: "The team or user was not found.",
      409: "This team action conflicts with the current team or membership.",
    };
    const details =
      isRecord(body) && Array.isArray(body.details)
        ? body.details.filter(
            (detail): detail is string => typeof detail === "string",
          )
        : [];
    const message =
      isRecord(body) && typeof body.message === "string"
        ? body.message
        : isRecord(body) && typeof body.error === "string"
          ? body.error
          : (fallback[response.status] ?? "Request failed.");
    throw new TeamApiError(
      `${endpoint} returned ${response.status}: ${message}${details.length ? ` ${details.join(" ")}` : ""}`,
      response.status,
    );
  }
  return body;
}
function pageQuery(
  filters: Record<string, unknown>,
  defaults: Record<string, string>,
) {
  const query = new URLSearchParams({
    page: String(Math.max(0, Math.floor(Number(filters.page ?? 0)))),
    size: String(
      Math.min(100, Math.max(1, Math.floor(Number(filters.size ?? 20)))),
    ),
    ...defaults,
  });
  for (const key of [
    "search",
    "departmentId",
    "managerId",
    "projectId",
    "isActive",
    "role",
    "active",
  ]) {
    const value = filters[key];
    if (value !== undefined && value !== "") query.set(key, String(value));
  }
  return query;
}
function parsePage<T>(v: unknown, parse: (item: unknown) => T): Paged<T> {
  if (
    !isRecord(v) ||
    !Array.isArray(v.content) ||
    typeof v.page !== "number" ||
    typeof v.size !== "number" ||
    typeof v.totalElements !== "number" ||
    typeof v.totalPages !== "number"
  )
    throw new Error("The API returned an invalid paginated response.");
  return {
    content: v.content.map(parse),
    page: v.page,
    size: v.size,
    totalElements: v.totalElements,
    totalPages: v.totalPages,
  };
}
function parseTeamsPage(v: unknown): TeamPage {
  if (
    !isRecord(v) ||
    !Array.isArray(v.content) ||
    typeof v.page !== 'number' ||
    typeof v.size !== 'number' ||
    typeof v.totalElements !== 'number' ||
    typeof v.totalPages !== 'number'
  ) {
    throw new Error('The API returned an invalid paginated response.');
  }

  return {
    content: v.content.map(parseTeam),
    page: v.page,
    size: v.size,
    totalElements: v.totalElements,
    totalPages: v.totalPages
  };
}
export async function getTeams(filters: TeamFilters = {}): Promise<TeamPage> {
  const query = pageQuery(filters as Record<string, unknown>, {
    sort: filters.sort ?? "name",
    direction: filters.direction ?? "asc",
  });
  const endpoint = `/api/v1/teams?${query}`;
  try {
    return parseTeamsPage(await request(`/teams?${query}`));
  } catch (error) {
    if (error instanceof Error && !error.message.startsWith(endpoint))
      throw new Error(`${endpoint}: ${error.message}`);
    throw error;
  }
}
export async function getTeam(id: number): Promise<TeamRecord> {
  return parseTeam(await request(`/teams/${id}`));
}
export async function createTeam(input: {
  name: string;
  departmentId: number;
  managerId: number;
  projectIds: number[];
  description?: string;
  memberUsernames?: string[];
}): Promise<TeamRecord> {
  return parseTeam(
    await request("/teams", { method: "POST", body: JSON.stringify(input) }),
  );
}
export async function updateTeam(
  id: number,
  input: {
    name: string;
    description: string;
  },
): Promise<TeamRecord> {
  return parseTeam(
    await request(`/teams/${id}`, {
      method: "PUT",
      body: JSON.stringify(input),
    }),
  );
}
export async function getTeamMembers(
  id: number,
): Promise<TeamMember[]> {
  const value = await request(
    `/teams/${id}/members?page=0&size=100&sort=username&direction=asc`,
  );
  if (Array.isArray(value)) return value.map(parseMember);
  return parsePage(value, parseMember).content;
}
export async function addTeamMembers(
  id: number,
  usernames: string[],
): Promise<unknown> {
  return request(`/teams/${id}/members`, {
    method: "POST",
    body: JSON.stringify({ usernames }),
  });
}
export async function removeTeamMember(
  id: number,
  username: string,
): Promise<unknown> {
  return request(`/teams/${id}/members/${encodeURIComponent(username)}`, { method: "DELETE" });
}
export async function transferTeamMember(
  id: number,
  username: string,
  toTeamId: number,
): Promise<unknown> {
  return request(`/teams/${id}/members/${encodeURIComponent(username)}`, {
    method: "PUT",
    body: JSON.stringify({ toTeamId }),
  });
}
export async function getTeamMemberHistory(id: number): Promise<unknown> {
  const value = await request(`/teams/${id}/members/history`);
  const forbidden = /password|credential|auth|token|secret|security|account/i;
  const safe = (v: unknown): unknown => {
    if (Array.isArray(v)) return v.map(safe);
    if (typeof v === "string" && /^[\[{]/.test(v.trim())) {
      try {
        return safe(JSON.parse(v) as unknown);
      } catch {
        return v;
      }
    }
    if (!isRecord(v)) return v;
    return Object.fromEntries(
      Object.entries(v)
        .filter(([key]) => !forbidden.test(key))
        .map(([key, item]) => [key, safe(item)]),
    );
  };
  return safe(value);
}
