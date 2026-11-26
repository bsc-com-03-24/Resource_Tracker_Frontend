"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { useCurrentUser } from "@/lib/useCurrentUser";
import {
  addTeamMembers,
  createTeam,
  getTeam,
  getTeamMemberHistory,
  getTeamMembers,
  getTeams,
  removeTeamMember,
  transferTeamMember,
  updateTeam,
  type TeamMember,
  type TeamRecord,
} from "../api/teamsApi";
import { getDepartmentUsers, type ManagedUser } from "@/lib/usersApi";
import { getProjects, type Project } from "@/lib/projectsApi";

const PROJECT_PAGE_SIZE = 100;

async function getDepartmentProjects(departmentId: number): Promise<Project[]> {
  const first = await getProjects({
    page: 0,
    size: PROJECT_PAGE_SIZE,
    departmentId,
    active: true,
    sort: "name",
    direction: "asc",
  });
  const remaining = first.totalPages > 1
    ? await Promise.all(
        Array.from({ length: first.totalPages - 1 }, (_, index) =>
          getProjects({
            page: index + 1,
            size: PROJECT_PAGE_SIZE,
            departmentId,
            active: true,
            sort: "name",
            direction: "asc",
          }),
        ),
      )
    : [];
  return [...first.content, ...remaining.flatMap((page) => page.content)]
    .filter((project) => project.department.id === departmentId && project.active);
}

export default function TeamsPage() {
  const { user, loading: authLoading } = useCurrentUser();
  const [items, setItems] = useState<TeamRecord[]>([]);
  const [page, setPage] = useState(0);
  const [pages, setPages] = useState(0);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState("");
  const [sort, setSort] = useState<"name" | "isActive" | "createdAt">("name");
  const [direction, setDirection] = useState<"asc" | "desc">("asc");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [selected, setSelected] = useState<TeamRecord | null>(null);
  const [teamDetailsLoading, setTeamDetailsLoading] = useState(false);
  const openTeamRequest = useRef(0);
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [allMembers, setAllMembers] = useState<TeamMember[]>([]);
  const [memberPages, setMemberPages] = useState(0);
  const [memberPage, setMemberPage] = useState(0);
  const [memberSearch, setMemberSearch] = useState("");
  const [memberActive, setMemberActive] = useState("");
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [userOptionsLoading, setUserOptionsLoading] = useState(false);
  const [formName, setFormName] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [selectedMembers, setSelectedMembers] = useState<ManagedUser[]>([]);
  const [memberSearchInput, setMemberSearchInput] = useState("");
  const [showMemberDropdown, setShowMemberDropdown] = useState(false);
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProjects, setSelectedProjects] = useState<Project[]>([]);
  const [projectSearchInput, setProjectSearchInput] = useState("");
  const [showProjectDropdown, setShowProjectDropdown] = useState(false);
  const [projectOptionsLoading, setProjectOptionsLoading] = useState(false);
  const [projectOptionsError, setProjectOptionsError] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [editName, setEditName] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editSelectedMembers, setEditSelectedMembers] = useState<ManagedUser[]>([]);
  const [editMemberSearch, setEditMemberSearch] = useState("");
  const [showEditMemberDropdown, setShowEditMemberDropdown] = useState(false);
  const [savingCreate, setSavingCreate] = useState(false);
  const [savingTeam, setSavingTeam] = useState(false);
  const [addingMembers, setAddingMembers] = useState(false);
  const [performingAction, setPerformingAction] = useState(false);
  const [toTeamId, setToTeamId] = useState("");
  const [addUsername, setAddUsername] = useState("");
  const [memberPickerSearch, setMemberPickerSearch] = useState("");
  const isManager = user?.role === "department_manager";
  const isAdmin = user?.role === "admin";
  const isTeamLead = user?.role === "team_lead";
  const canSeeMembers = [
    "admin",
    "team_lead",
    "department_manager",
    "managing_director",
  ].includes(user?.role ?? "");
  const canSeeHistory = isAdmin;
  const effectiveDepartment = isManager ? user?.departmentId : undefined;
  const departmentId = isManager ? user?.departmentId : undefined;
  const availableCreateMembers = users.filter(
    (member) =>
      member.active === true &&
      typeof departmentId === "number" &&
      member.department?.id === departmentId &&
      !selectedMembers.some((selectedMember) => selectedMember.id === member.id) &&
      `${member.fullName} ${member.username}`
        .toLowerCase()
        .includes(memberSearchInput.trim().toLowerCase()),
  );
  const availableCreateProjects = projects.filter(
    (project) =>
      !selectedProjects.some((selectedProject) => selectedProject.id === project.id) &&
      `${project.name} ${project.code}`
        .toLowerCase()
        .includes(projectSearchInput.trim().toLowerCase()),
  );
  const availableEditMembers = users.filter(
    (member) =>
      member.active === true &&
      typeof departmentId === "number" &&
      member.department?.id === departmentId &&
      !allMembers.some((currentMember) => currentMember.username === member.username) &&
      !editSelectedMembers.some((selectedMember) => selectedMember.id === member.id) &&
      `${member.fullName} ${member.username}`
        .toLowerCase()
        .includes(editMemberSearch.trim().toLowerCase()),
  );
  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError("");
    try {
      const filters = {
        search: query || undefined,
        departmentId: effectiveDepartment,
        isActive: activeFilter === "" ? undefined : activeFilter === "true",
        sort,
        direction,
      };
      if (user.role === "team_lead") {
        const teamIds = new Set(user.teamIds ?? []);
        if (teamIds.size === 0) {
          setItems([]);
          setPage(0);
          setTotal(0);
          setPages(0);
          return;
        }

        const firstPage = await getTeams({ ...filters, page: 0, size: 100 });
        const remainingPages = firstPage.totalPages > 1
          ? await Promise.all(
              Array.from({ length: firstPage.totalPages - 1 }, (_, index) =>
                getTeams({ ...filters, page: index + 1, size: 100 }),
              ),
            )
          : [];
        const visibleTeams = [firstPage, ...remainingPages]
          .flatMap((teamPage) => teamPage.content)
          .filter((team) => teamIds.has(team.id));
        const visiblePages = Math.ceil(visibleTeams.length / 20);
        const visiblePage = visiblePages === 0 ? 0 : Math.min(page, visiblePages - 1);
        setItems(visibleTeams.slice(visiblePage * 20, visiblePage * 20 + 20));
        setPage(visiblePage);
        setTotal(visibleTeams.length);
        setPages(visiblePages);
      } else {
        const response = await getTeams({ ...filters, page, size: 20 });
        setItems(response.content);
        setPage(response.page);
        setTotal(response.totalElements);
        setPages(response.totalPages);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load teams.");
    } finally {
      setLoading(false);
    }
  }, [
    user,
    page,
    query,
    effectiveDepartment,
    activeFilter,
    sort,
    direction,
  ]);
  useEffect(() => {
    if (user) void Promise.resolve().then(load);
  }, [user, load]);
  useEffect(() => {
    if (
      !isManager &&
      selected &&
      items.length > 0 &&
      !items.some((team) => team.id === selected.id)
    )
      void openTeam(items[0].id);
    // A changed backend page can move the selected team out of the current result set.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, page]);

 
  useEffect(() => {
    const managerDepartmentId = user?.departmentId;
    if (!isManager || typeof managerDepartmentId !== "number") return;
    let cancelled = false;
    void Promise.resolve().then(async () => {
      if (cancelled) return;
      setUserOptionsLoading(true);
      try {
        const departmentUsers = await getDepartmentUsers(managerDepartmentId);
        if (!cancelled) setUsers(departmentUsers);
      } catch (e) {
        if (!cancelled) {
          setError(
            e instanceof Error
              ? e.message
              : "Unable to load department users.",
          );
        }
      } finally {
        if (!cancelled) setUserOptionsLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [isManager, user?.departmentId]);

  useEffect(() => {
    const managerDepartmentId = user?.departmentId;
    if (!isManager || !showCreate || typeof managerDepartmentId !== "number") return;
    let cancelled = false;
    void Promise.resolve().then(async () => {
      if (cancelled) return;
      setProjectOptionsLoading(true);
      setProjectOptionsError("");
      try {
        const departmentProjects = await getDepartmentProjects(managerDepartmentId);
        if (!cancelled) setProjects(departmentProjects);
      } catch (e) {
        if (!cancelled) {
          setProjects([]);
          setProjectOptionsError(
            e instanceof Error ? e.message : "Unable to load department projects.",
          );
        }
      } finally {
        if (!cancelled) setProjectOptionsLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [isManager, showCreate, user?.departmentId]);

  async function loadMembers(id: number, p = 0) {
    const result = await getTeamMembers(id);
    setAllMembers(result);
    const normalized = result.filter((member) => {
      const haystack = `${member.fullName} ${member.username} ${member.email}`.toLowerCase();
      const matchesSearch = !memberSearch || haystack.includes(memberSearch.trim().toLowerCase());
      const matchesStatus = memberActive === '' || String(member.active) === memberActive;
      return matchesSearch && matchesStatus;
    });
    const pageCount = Math.max(1, Math.ceil(normalized.length / 20));
    const currentPage = Math.min(p, pageCount - 1);
    setMembers(normalized.slice(currentPage * 20, currentPage * 20 + 20));
    setMemberPages(pageCount);
    setMemberPage(currentPage);
  }
  async function openTeam(id: number) {
    const requestId = ++openTeamRequest.current;
    setError("");
    setTeamDetailsLoading(true);
    setSelected(null);
    setMembers([]);
    setAllMembers([]);
    try {
      const team = await getTeam(id);
      if (requestId !== openTeamRequest.current) return;
      setSelected(team);
      setEditName(team.name);
      setEditDescription(team.description);
      setEditSelectedMembers([]);
      setEditMemberSearch("");
      if (canSeeMembers) await loadMembers(id, 0); else setMembers([]);
    } catch (e) {
      if (requestId === openTeamRequest.current) {
        setError(e instanceof Error ? e.message : 'Unable to load team.');
      }
    } finally {
      if (requestId === openTeamRequest.current) setTeamDetailsLoading(false);
    }
  }
  function closeTeamEditor() {
    openTeamRequest.current += 1;
    setTeamDetailsLoading(false);
    setSelected(null);
  }
  async function create(e: FormEvent) {
    e.preventDefault();
    if (savingCreate) return;
    setError("");
    setNotice("");
    if (!formName.trim()) {
      setError("Enter a team name.");
      return;
    }
    if (
      !user ||
      !Number.isSafeInteger(user.id) ||
      user.id <= 0 ||
      typeof user.departmentId !== "number" ||
      !Number.isSafeInteger(user.departmentId) ||
      user.departmentId <= 0
    ) {
      setError("Your authenticated profile is missing a valid manager or department ID.");
      return;
    }
    setSavingCreate(true);
    try {
      await createTeam({
        name: formName.trim(),
        departmentId: user.departmentId,
        managerId: user.id,
        projectIds: selectedProjects.map((project) => project.id),
        ...(formDescription.trim() ? { description: formDescription.trim() } : {}),
        memberUsernames:
          selectedMembers.length > 0
            ? selectedMembers.map((member) => member.username)
            : undefined,
      });
      setShowCreate(false);
      setFormName("");
      setFormDescription("");
      setSelectedMembers([]);
      setMemberSearchInput("");
      setShowMemberDropdown(false);
      setSelectedProjects([]);
      setProjectSearchInput("");
      setShowProjectDropdown(false);
      setPage(0);
      await load();
      setNotice("Team created.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to create team.");
    } finally {
      setSavingCreate(false);
    }
  }
  async function saveTeam(e: FormEvent) {
    e.preventDefault(); if (!selected || savingTeam) return; setError(''); setNotice(''); setSavingTeam(true);
    try { await updateTeam(selected.id, { name: editName.trim(), description: editDescription.trim() }); await openTeam(selected.id); await load(); setNotice('Team updated.'); }
    catch (e) { setError(e instanceof Error ? e.message : 'Unable to update team.'); }
    finally { setSavingTeam(false); }
  }
  async function addSelectedMembers() {
    if (!selected || !editSelectedMembers.length || addingMembers) return;
    setError("");
    setNotice("");
    setAddingMembers(true);
    try {
      await addTeamMembers(
        selected.id,
        editSelectedMembers.map((member) => member.username),
      );
      await loadMembers(selected.id, 0);
      setEditSelectedMembers([]);
      setEditMemberSearch("");
      setShowEditMemberDropdown(false);
      setNotice("Members added.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to add team members.");
    } finally {
      setAddingMembers(false);
    }
  }
  async function perform(action: () => Promise<unknown>, success: string) {
    if (performingAction) return;
    setError('');
    setNotice('');
    setPerformingAction(true);
    try {
      await action();
      setNotice(success);
      if (selected) await loadMembers(selected.id, memberPage);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Team action failed.');
    } finally {
      setPerformingAction(false);
    }
  }
  if (authLoading) return <main className="p-6">Checking access…</main>;
  return (
    <main className="mx-auto max-w-7xl space-y-6 p-6">
      {isManager && (selected || teamDetailsLoading) ? (
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold">Edit team</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {selected?.name ?? "Loading team details…"}
            </p>
          </div>
          <button
            type="button"
            onClick={closeTeamEditor}
            className="rounded bg-accent px-3 py-1.5 text-sm text-accent-foreground"
          >
            Cancel
          </button>
        </header>
      ) : (
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold">Teams</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Teams available to your account.
            </p>
          </div>
          {isManager && (
            <button
              onClick={() => setShowCreate((v) => !v)}
              className="rounded bg-accent px-3 py-1.5 text-sm text-accent-foreground"
            >
              {showCreate ? "Cancel" : "Create team"}
            </button>
          )}
        </header>
      )}
      {error && (
        <p
          role="alert"
          className="rounded border border-red-200 bg-red-50 p-3 text-sm text-red-800"
        >
          {error}
        </p>
      )}
      {notice && (
        <p
          role="status"
          className="rounded border border-green-200 bg-green-50 p-3 text-sm"
        >
          {notice}
        </p>
      )}
      {isManager && teamDetailsLoading && !selected && (
        <p>Loading team details…</p>
      )}
      {!(isManager && (selected || teamDetailsLoading)) && (
        <>
      {isManager && showCreate && (
        <form
          onSubmit={create}
          className="grid gap-3 rounded border bg-surface p-4 md:grid-cols-2"
        >
          <h2 className="font-semibold md:col-span-2">Create team</h2>
          <label className="grid gap-1 text-sm">
            Name
            <input
              required
              value={formName}
              onChange={(e) => setFormName(e.target.value)}
              className="box-border h-10 w-full rounded border p-2 text-sm"
            />
          </label>
          <label className="grid gap-1 text-sm">
            Description
            <textarea
              value={formDescription}
              onChange={(e) => setFormDescription(e.target.value)}
              className="box-border h-10 w-full resize-none rounded border p-2 text-sm"
            />
          </label>
          <div className="relative grid gap-1 text-sm">
            <span>Add projects (optional)</span>
            <div className="box-border flex h-10 w-full items-center gap-2 rounded border bg-white px-2 focus-within:ring-2 focus-within:ring-accent/30">
              <div className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto">
                {selectedProjects.map((project) => (
                  <span key={project.id} className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded bg-muted px-1.5 py-0.5 text-sm">
                    {project.name}
                    <button
                      type="button"
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={(event) => {
                        event.preventDefault();
                        event.stopPropagation();
                        setSelectedProjects((current) => current.filter((item) => item.id !== project.id));
                      }}
                      aria-label={`Remove ${project.name}`}
                    >
                      ×
                    </button>
                  </span>
                ))}
                <input
                  aria-label="Search department projects"
                  value={projectSearchInput}
                  onChange={(e) => {
                    setProjectSearchInput(e.target.value);
                    setShowProjectDropdown(true);
                  }}
                  onFocus={() => setShowProjectDropdown(true)}
                  placeholder={selectedProjects.length > 0 ? "Add another..." : "Search projects..."}
                  className="box-border h-full min-w-20 flex-1 border-0 bg-transparent p-0 text-sm outline-none focus:ring-0"
                />
              </div>
              <button
                type="button"
                aria-label={showProjectDropdown ? "Hide project suggestions" : "Show project suggestions"}
                aria-expanded={showProjectDropdown}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => setShowProjectDropdown((open) => !open)}
                className="flex size-7 shrink-0 items-center justify-center rounded text-muted-foreground hover:bg-muted"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 20 20"
                  fill="none"
                  className={`size-4 transition-transform ${showProjectDropdown ? "rotate-180" : ""}`}
                >
                  <path d="m5 7.5 5 5 5-5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </div>
            {showProjectDropdown && (
              <div className="absolute top-full z-20 mt-1 max-h-48 w-full overflow-y-auto rounded border bg-surface shadow">
                {projectOptionsLoading ? (
                  <p className="p-3 text-sm text-muted-foreground">Loading department projects…</p>
                ) : projectOptionsError ? (
                  <p role="alert" className="p-3 text-sm text-red-700">{projectOptionsError}</p>
                ) : availableCreateProjects.map((project) => (
                  <button
                    key={project.id}
                    type="button"
                    onClick={() => {
                      setSelectedProjects((current) => [...current, project]);
                      setProjectSearchInput("");
                      setShowProjectDropdown(false);
                    }}
                    className="block w-full px-3 py-2 text-left text-sm hover:bg-muted"
                  >
                    {project.name}
                  </button>
                ))}
                {!projectOptionsLoading && !projectOptionsError && availableCreateProjects.length === 0 && (
                  <p className="p-3 text-sm text-muted-foreground">
                    No matching active projects in your department.
                  </p>
                )}
              </div>
            )}
          </div>
          <div className="relative grid gap-1 text-sm">
            <span>Add members (optional)</span>
            <div className="box-border flex h-10 w-full items-center gap-2 rounded border bg-white px-2 focus-within:ring-2 focus-within:ring-accent/30">
              <div className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto">
                {selectedMembers.map((member) => (
                  <span key={member.id} className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded bg-muted px-1.5 py-0.5 text-sm">
                    {member.fullName}
                    <button
                      type="button"
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={(event) => {
                        event.preventDefault();
                        event.stopPropagation();
                        setSelectedMembers((current) => current.filter((item) => item.id !== member.id));
                      }}
                      aria-label={`Remove ${member.fullName}`}
                    >
                      ×
                    </button>
                  </span>
                ))}
                <input
                  aria-label="Search department users"
                  value={memberSearchInput}
                  onChange={(e) => {
                    setMemberSearchInput(e.target.value);
                    setShowMemberDropdown(true);
                  }}
                  onFocus={() => setShowMemberDropdown(true)}
                  placeholder={selectedMembers.length > 0 ? "Add another..." : "Search members..."}
                  className="box-border h-full min-w-20 flex-1 border-0 bg-transparent p-0 text-sm outline-none focus:ring-0"
                />
              </div>
              <button
                type="button"
                aria-label={showMemberDropdown ? "Hide member suggestions" : "Show member suggestions"}
                aria-expanded={showMemberDropdown}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => setShowMemberDropdown((open) => !open)}
                className="flex size-7 shrink-0 items-center justify-center rounded text-muted-foreground hover:bg-muted"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 20 20"
                  fill="none"
                  className={`size-4 transition-transform ${showMemberDropdown ? "rotate-180" : ""}`}
                >
                  <path d="m5 7.5 5 5 5-5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </div>

            {showMemberDropdown && (
              <div className="absolute top-full z-20 mt-1 max-h-48 w-full overflow-y-auto rounded border bg-surface shadow">
                {userOptionsLoading ? (
                  <p className="p-3 text-sm text-muted-foreground">Loading department users…</p>
                ) : availableCreateMembers.map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => {
                        setSelectedMembers((current) => [...current, u]);
                        setMemberSearchInput("");
                        setShowMemberDropdown(false);
                      }}
                      className="block w-full px-3 py-2 text-left text-sm hover:bg-muted"
                    >
                      {u.fullName}
                    </button>
                  ))}

                {!userOptionsLoading && availableCreateMembers.length === 0 && (
                  <p className="p-3 text-sm text-muted-foreground">
                    No matching members.
                  </p>
                )}
              </div>
            )}

          </div>
          <button
            disabled={savingCreate}
            className="h-10 w-full self-end rounded bg-accent px-3 text-sm text-accent-foreground disabled:opacity-50 md:col-start-2"
          >
            {savingCreate ? "Creating…" : "Create"}
          </button>
        </form>
      )}
      <section className="overflow-hidden rounded-xl border bg-surface">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(0);
            setQuery(search.trim());
          }}
          className="flex flex-wrap items-end gap-3 border-b p-4"
        >
          <label className="grid gap-1 text-xs">
            Search
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="rounded border p-2 text-sm"
            />
          </label>
          <label className="grid gap-1 text-xs">
            Status
            <select
              value={activeFilter}
              onChange={(e) => {
                setActiveFilter(e.target.value);
                setPage(0);
              }}
              className="rounded border p-2 text-sm"
            >
              <option value="">All</option>
              <option value="true">Active</option>
              <option value="false">Inactive</option>
            </select>
          </label>
          <div className="grid gap-1 text-xs">
            Sort
            <select
              aria-label="Sort"
              value={`${sort}:${direction}`}
              onChange={(e) => {
                const [s, d] = e.target.value.split(":") as [
                  typeof sort,
                  typeof direction,
                ];
                setSort(s);
                setDirection(d);
                setPage(0);
              }}
              className="rounded border p-2 text-sm"
            >
              {(["name", "isActive", "createdAt"] as const).flatMap((s) =>
                (["asc", "desc"] as const).map((d) => (
                  <option key={`${s}:${d}`} value={`${s}:${d}`}>
                    {s} ({d})
                  </option>
                )),
              )}
            </select>
          </div>
          <button className="rounded border px-3 py-2 text-sm">Search</button>
          <span className="ml-auto text-sm">{total} teams</span>
        </form>
        {loading ? (
          <p className="p-5">Loading teams…</p>
        ) : items.length === 0 ? (
          <p className="p-5">No teams found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b">
                  <th className="p-3">Team</th>
                  <th className="p-3">Department</th>
                  <th className="p-3">Manager</th>
                  <th className="p-3">Projects</th>
                  <th className="p-3">Status</th>
                  {!isTeamLead && <th className="p-3">Details</th>}
                </tr>
              </thead>
              <tbody>
                {items.map((t) => (
                  <tr key={t.id} className="border-b">
                    <td className="p-3">{t.name}</td>
                    <td className="p-3">{t.department?.name ?? "—"}</td>
                    <td className="p-3">{t.manager?.name ?? "—"}</td>
                    <td className="p-3">
                      {t.projects.map((p) => p.name).join(", ") || "—"}
                    </td>
                    <td className="p-3">{t.active ? "Active" : "Inactive"}</td>
                    {!isTeamLead && (
                      <td className="p-3">
                        <button
                          className="underline"
                          onClick={() => void openTeam(t.id)}
                        >
                          Edit
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <footer className="flex justify-between border-t p-3 text-sm">
          <span>
            Page {page + 1} of {Math.max(1, pages)}
          </span>
          <div className="flex gap-2">
            <button
              disabled={loading || page <= 0}
              onClick={() => setPage((p) => p - 1)}
              className="rounded border px-3 py-1 disabled:opacity-40"
            >
              Previous
            </button>
            <button
              disabled={loading || page >= pages - 1}
              onClick={() => setPage((p) => p + 1)}
              className="rounded border px-3 py-1 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </footer>
      </section>
        </>
      )}
      {selected && (
        <section className="space-y-4 rounded-xl border bg-surface p-5">
          {!isManager && (
            <div className="flex justify-between">
              <h2 className="text-lg font-semibold">{selected.name}</h2>
              <button onClick={closeTeamEditor}>Close</button>
            </div>
          )}
          {!isManager && <p className="text-sm">
            Department: {selected.department?.name ?? "—"} · Manager:{" "}
            {selected.manager?.name ?? "—"} ·{" "}
            {selected.active ? "Active" : "Inactive"}
          </p>}
          {isManager && (
            <form
              onSubmit={saveTeam}
              className="grid gap-3 border-b pb-4 md:grid-cols-2"
            >
              <label className="grid gap-1 text-xs">
                Team name
                <input
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="box-border h-10 w-full rounded border p-2 text-sm"
                />
              </label>
              <label className="grid gap-1 text-xs">
                Description
                <textarea
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="box-border h-10 w-full resize-none rounded border p-2 text-sm"
                />
              </label>
              <button
                disabled={savingTeam}
                className="rounded bg-accent px-3 py-1.5 text-sm text-accent-foreground disabled:cursor-wait disabled:opacity-60"
              >
                {savingTeam ? "Saving…" : "Save team changes"}
              </button>
            </form>
          )}
          {isManager && (
            <div className="grid gap-3 md:grid-cols-2">
              <div className="relative grid gap-1 text-xs">
                <span>Add members</span>
                <div className="box-border flex h-10 w-full items-center gap-2 rounded border bg-white px-2 focus-within:ring-2 focus-within:ring-accent/30">
                  <div className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto">
                    {editSelectedMembers.map((member) => (
                      <span key={member.id} className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded bg-muted px-1.5 py-0.5 text-sm">
                        {member.fullName}
                        <button
                          type="button"
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={(event) => {
                            event.preventDefault();
                            event.stopPropagation();
                            setEditSelectedMembers((current) => current.filter((item) => item.id !== member.id));
                          }}
                          aria-label={`Remove ${member.fullName} from selection`}
                        >
                          ×
                        </button>
                      </span>
                    ))}
                    <input
                      aria-label="Search department users"
                      value={editMemberSearch}
                      onChange={(e) => {
                        setEditMemberSearch(e.target.value);
                        setShowEditMemberDropdown(true);
                      }}
                      onFocus={() => setShowEditMemberDropdown(true)}
                      placeholder={editSelectedMembers.length > 0 ? "Add another..." : "Search department users..."}
                      className="box-border h-full min-w-20 flex-1 border-0 bg-transparent p-0 text-sm outline-none focus:ring-0"
                    />
                  </div>
                  <button
                    type="button"
                    aria-label={showEditMemberDropdown ? "Hide member suggestions" : "Show member suggestions"}
                    aria-expanded={showEditMemberDropdown}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => setShowEditMemberDropdown((open) => !open)}
                    className="flex size-7 shrink-0 items-center justify-center rounded text-muted-foreground hover:bg-muted"
                  >
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 20 20"
                      fill="none"
                      className={`size-4 transition-transform ${showEditMemberDropdown ? "rotate-180" : ""}`}
                    >
                      <path d="m5 7.5 5 5 5-5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>
                </div>
                {showEditMemberDropdown && (
                  <div className="absolute top-full z-20 mt-1 max-h-48 w-full overflow-y-auto rounded border bg-surface shadow">
                    {userOptionsLoading ? (
                      <p className="p-3 text-sm text-muted-foreground">Loading department users…</p>
                    ) : (
                      availableEditMembers.map((member) => (
                        <button
                          key={member.id}
                          type="button"
                          onClick={() => {
                            setEditSelectedMembers((current) => [...current, member]);
                            setEditMemberSearch("");
                            setShowEditMemberDropdown(false);
                          }}
                          className="block w-full px-3 py-2 text-left text-sm hover:bg-muted"
                        >
                          {member.fullName}
                        </button>
                      ))
                    )}
                    {!userOptionsLoading && availableEditMembers.length === 0 && (
                      <p className="p-3 text-sm text-muted-foreground">
                        No matching department users.
                      </p>
                    )}
                  </div>
                )}
              </div>
              <button
                type="button"
                disabled={!editSelectedMembers.length || addingMembers}
                onClick={() => void addSelectedMembers()}
                className="justify-self-start self-end rounded bg-accent px-3 py-1.5 text-sm text-accent-foreground disabled:cursor-wait disabled:opacity-60"
              >
                {addingMembers ? "Adding…" : "Add selected"}
              </button>
            </div>
          )}
          {isAdmin && (
            <div className="flex flex-wrap items-end gap-2">
              <label className="grid gap-1 text-xs">
                Search members
                <input
                  aria-label="Search available members"
                  value={memberPickerSearch}
                  onChange={(e) => setMemberPickerSearch(e.target.value)}
                  placeholder="Name or username"
                  className="rounded border p-2 text-sm"
                />
              </label>
              <label className="grid gap-1 text-xs">
                Select member
                <select
                  aria-label="Select member to add"
                  value={addUsername}
                  onChange={(e) => setAddUsername(e.target.value)}
                  className="rounded border p-2 text-sm"
                >
                  <option value="">Select member</option>
                  {users
                    .filter(
                      (u) =>
                        u.active !== false &&
                        !u.teamIds.includes(selected.id) &&
                        `${u.fullName} ${u.username}`
                          .toLowerCase()
                          .includes(memberPickerSearch.trim().toLowerCase()),
                    )
                    .map((u) => (
                      <option key={u.id} value={u.username}>
                        {u.fullName} ({u.username})
                      </option>
                    ))}
                </select>
              </label>
              <button
                disabled={!addUsername}
                onClick={() =>
                  void perform(
                    () => addTeamMembers(selected.id, [addUsername]),
                    "Member added.",
                  ).then(() => {
                    setAddUsername("");
                    setMemberPickerSearch("");
                  })
                }
                className="rounded border px-3 py-2 disabled:opacity-50"
              >
                Add member
              </button>
            </div>
          )}
          {isManager && (
            <div className="grid gap-3 md:grid-cols-2">
              <label className="grid gap-1 text-xs">
                Transfer destination
                <select
                  aria-label="Destination team"
                  value={toTeamId}
                  onChange={(e) => setToTeamId(e.target.value)}
                  className="box-border h-10 w-full rounded border p-2 text-sm"
                >
                  <option value="" disabled hidden>Select team</option>
                  {items
                    .filter((t) => t.id !== selected.id)
                    .map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                </select>
              </label>
            </div>
          )}
          {canSeeMembers ? (
            <>
              <h3 className="font-medium">Members</h3>
              {!isManager && <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void loadMembers(selected.id, 0).catch((err) =>
                    setError(
                      err instanceof Error
                        ? err.message
                        : "Unable to load members.",
                    ),
                  );
                }}
                className="flex flex-wrap gap-2"
              >
                <label className="grid w-full gap-1 text-xs sm:w-64">
                  Search members
                  <input
                    aria-label="Search team members"
                    value={memberSearch}
                    onChange={(e) => setMemberSearch(e.target.value)}
                    placeholder="Name or username"
                    className="box-border h-10 w-full rounded border p-2 text-sm"
                  />
                </label>
                <label className="grid w-full gap-1 text-xs sm:w-64">
                  Member status
                  <select
                    aria-label="Member status"
                    value={memberActive}
                    onChange={(e) => setMemberActive(e.target.value)}
                    className="box-border h-10 w-full rounded border p-2 text-sm"
                  >
                    <option value="">All statuses</option>
                    <option value="true">Active</option>
                    <option value="false">Inactive</option>
                  </select>
                </label>
                <button className="h-10 rounded border px-3 text-sm sm:w-64">
                  Filter members
                </button>
              </form>}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b">
                      <th className="p-2">Name</th>
                      {!isManager && <th className="p-2">Username</th>}
                      {!isManager && <th className="p-2">Email</th>}
                      <th className="p-2">Role</th>
                      <th className="p-2">Status</th>
                      {isManager && <th className="p-2">Actions</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {members.length === 0 ? (
                      <tr>
                        <td colSpan={isManager ? 4 : 5} className="p-3 text-sm text-muted-foreground">
                          No team members.
                        </td>
                      </tr>
                    ) : members.map((m) => (
                      <tr key={m.id} className="border-b">
                        <td className="p-2">{m.fullName}</td>
                        {!isManager && <td className="p-2">{m.username}</td>}
                        {!isManager && <td className="p-2">{m.email}</td>}
                        <td className="p-2">{m.role}</td>
                        <td className="p-2">
                          {m.active ? "Active" : "Inactive"}
                        </td>
                        {isManager && (
                          <td className="p-2">
                            <button
                              onClick={() => {
                                if (
                                  window.confirm(
                                    `Remove ${m.fullName} from this team?`,
                                  )
                                )
                                  void perform(
                                    () => removeTeamMember(selected.id, m.username),
                                    "Member removed from team.",
                                  );
                              }}
                              className="underline"
                            >
                              Remove
                            </button>
                            {toTeamId && (
                              <button
                                onClick={() =>
                                  void perform(
                                    () =>
                                      transferTeamMember(
                                        selected.id,
                                        m.username,
                                        Number(toTeamId),
                                      ),
                                    "Member transferred.",
                                  )
                                }
                                className="ml-3 underline"
                              >
                                Transfer
                              </button>
                            )}
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  disabled={memberPage <= 0}
                  onClick={() =>
                    void loadMembers(selected.id, memberPage - 1).catch((e) =>
                      setError(e.message),
                    )
                  }
                  className="rounded border px-3 py-1 disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  disabled={memberPage >= memberPages - 1}
                  onClick={() =>
                    void loadMembers(selected.id, memberPage + 1).catch((e) =>
                      setError(e.message),
                    )
                  }
                  className="rounded border px-3 py-1 disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </>
          ) : (
            <p className="text-sm">Your role cannot view team membership.</p>
          )}
          {canSeeHistory && (
            <div>
              <button
                onClick={() =>
                  void getTeamMemberHistory(selected.id)
                    .then((value) => setNotice(JSON.stringify(value)))
                    .catch((e) =>
                      setError(
                        e instanceof Error
                          ? e.message
                          : "Unable to load membership history.",
                      ),
                    )
                }
                className="underline"
              >
                Load membership history
              </button>
            </div>
          )}
        </section>
      )}
    </main>
  );
}
