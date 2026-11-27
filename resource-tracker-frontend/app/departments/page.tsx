"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useCurrentUser } from "@/lib/useCurrentUser";
import {
  createDepartment,
  getDepartment,
  getDepartments,
  updateDepartment,
  type DepartmentFilters,
  type DepartmentRecord,
} from "@/app/api/departmentsApi";
import {
  getTeam,
  getTeamMembers,
  getTeams,
  type TeamMember,
  type TeamRecord,
} from "@/app/api/teamsApi";
import { getUsers, type ManagedUser } from "@/lib/usersApi";

export default function DepartmentsPage() {
  const { user, loading: authLoading } = useCurrentUser();
  const isDirector = user?.role === "managing_director";
  const isAdmin = user?.role === "admin";
  const isDepartmentManager = user?.role === "department_manager";
  const [departments, setDepartments] = useState<DepartmentRecord[]>([]);
  const [filters, setFilters] = useState<DepartmentFilters>({ page: 0, size: 20, sort: "name", direction: "asc" });
  const [search, setSearch] = useState("");
  const [active, setActive] = useState("");
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [selected, setSelected] = useState<DepartmentRecord | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [managers, setManagers] = useState<ManagedUser[]>([]);
  const [editName, setEditName] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editActive, setEditActive] = useState(true);
  const [editManagerId, setEditManagerId] = useState("");
  const [updating, setUpdating] = useState(false);

  const [department, setDepartment] = useState<DepartmentRecord | null>(null);
  const [teams, setTeams] = useState<TeamRecord[]>([]);
  const [teamSearch, setTeamSearch] = useState("");
  const [teamQuery, setTeamQuery] = useState("");
  const [teamPage, setTeamPage] = useState(0);
  const [teamPages, setTeamPages] = useState(0);
  const [teamTotal, setTeamTotal] = useState(0);
  const [teamLoading, setTeamLoading] = useState(false);
  const [selectedTeam, setSelectedTeam] = useState<TeamRecord | null>(null);
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [memberSearch, setMemberSearch] = useState("");
  const [memberLoading, setMemberLoading] = useState(false);

  const loadDepartments = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const result = await getDepartments(filters);
      setDepartments(result.content); setTotal(result.totalElements); setPages(result.totalPages);
      setFilters(current => current.page === result.page && current.size === result.size
        ? current
        : { ...current, page: result.page, size: result.size });
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to load departments."); }
    finally { setLoading(false); }
  }, [filters]);

  useEffect(() => {
    if (!isDirector && !isAdmin) return;
    const timer = window.setTimeout(() => {
      void loadDepartments();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [isDirector, isAdmin, loadDepartments]);

  useEffect(() => {
    if (!isDirector) return;
    let cancelled = false;
    (async () => {
      try {
        const first = await getUsers({ page: 0, size: 100 });
        const remaining = first.totalPages > 1
          ? await Promise.all(Array.from({ length: first.totalPages - 1 }, (_, index) => getUsers({ page: index + 1, size: 100 })))
          : [];
        if (!cancelled) setManagers([...first.content, ...remaining.flatMap(page => page.content)].filter(user => user.role === "DEPARTMENT_MANAGER" && user.active !== false));
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Unable to load department manager options.");
      }
    })();
    return () => { cancelled = true; };
  }, [isDirector]);

  useEffect(() => {
    if (!isDepartmentManager || !user?.departmentId) return;
    let cancelled = false;
    const departmentId = user.departmentId;
    const timer = window.setTimeout(() => {
      if (cancelled) return;
      setLoading(true);
      setError("");
      getDepartment(departmentId).then(value => { if (!cancelled) setDepartment(value); })
        .catch(e => { if (!cancelled) setError(e instanceof Error ? e.message : "Unable to load your department."); })
        .finally(() => { if (!cancelled) setLoading(false); });
    }, 0);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [isDepartmentManager, user?.departmentId]);

  const departmentId = user?.departmentId;
  const loadTeams = useCallback(async () => {
    if (!isDepartmentManager || typeof departmentId !== "number") return;
    setTeamLoading(true); setError("");
    try {
      // The department filter comes only from the authenticated profile, never from a control or URL parameter.
      const result = await getTeams({ page: teamPage, size: 20, search: teamQuery || undefined, departmentId, sort: "name", direction: "asc" });
      setTeams(result.content); setTeamPage(result.page); setTeamPages(result.totalPages); setTeamTotal(result.totalElements);
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to load department teams."); }
    finally { setTeamLoading(false); }
  }, [isDepartmentManager, departmentId, teamPage, teamQuery]);
  useEffect(() => {
    if (!isDepartmentManager || typeof departmentId !== "number") return;
    const timer = window.setTimeout(() => {
      void loadTeams();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [departmentId, isDepartmentManager, loadTeams]);

  async function submitCreate(event: FormEvent) {
    event.preventDefault(); setSaving(true); setError(""); setNotice("");
    try {
      await createDepartment({ name, description }); setName(""); setDescription("");
      await loadDepartments(); setNotice("Department created.");
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to create department."); }
    finally { setSaving(false); }
  }

  async function showDetails(id: number) {
    setError(""); setNotice("");
    try {
      const value = await getDepartment(id);
      setSelected(value);
      setEditName(value.name);
      setEditDescription(value.description ?? "");
      setEditActive(value.status.toUpperCase() === "ACTIVE");
      setEditManagerId(value.manager ? String(value.manager.id) : "");
    }
    catch (e) { setError(e instanceof Error ? e.message : "Unable to load department details."); }
  }

  async function submitUpdate(event: FormEvent) {
    event.preventDefault();
    if (!selected) return;
    setUpdating(true); setError(""); setNotice("");
    try {
      const value = await updateDepartment(selected.id, {
        name: editName,
        description: editDescription,
        active: editActive,
        managerId: editManagerId ? Number(editManagerId) : null,
      });
      setSelected(value);
      await loadDepartments();
      setNotice("Department updated.");
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to update department."); }
    finally { setUpdating(false); }
  }

  async function showTeam(id: number) {
    setError(""); setMembers([]); setMemberSearch("");
    try {
      const value = await getTeam(id);
      // Defense in depth: never render an individual team outside the profile department.
      if (value.department?.id !== user?.departmentId) throw new Error("This team is outside your assigned department.");
      setSelectedTeam(value); await loadMembers(id);
    } catch (e) { setSelectedTeam(null); setError(e instanceof Error ? e.message : "Unable to load team details."); }
  }

  async function loadMembers(id: number) {
    setMemberLoading(true);
    try {
      setMembers(await getTeamMembers(id));
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to load team members."); }
    finally { setMemberLoading(false); }
  }

  if (authLoading) return <main className="p-6">Checking access…</main>;
  if (!isDirector && !isAdmin && !isDepartmentManager) return <main className="mx-auto max-w-3xl p-6"><h1 className="text-2xl font-semibold">Access restricted</h1><p className="mt-2">Your role cannot access departments.</p></main>;

  return <main className="mx-auto max-w-7xl space-y-6 p-6">
    <header><h1 className="text-2xl font-semibold">Departments</h1><p className="mt-1 text-sm text-muted-foreground">{isDirector ? "Browse and manage departments." : isAdmin ? "Browse department names." : "Your assigned department and its teams."}</p></header>
    {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
    {notice && <p role="status" className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm">{notice}</p>}

    {(isDirector || isAdmin) && <>
      {isDirector && <form onSubmit={submitCreate} className="grid gap-3 rounded-xl border border-border bg-surface p-5 md:grid-cols-3">
        <h2 className="text-lg font-semibold md:col-span-3">Create department</h2>
        <label className="grid gap-1 text-sm">Name<input required maxLength={120} value={name} onChange={e => setName(e.target.value)} className="rounded border p-2" /></label>
        <label className="grid gap-1 text-sm">Description<textarea value={description} onChange={e => setDescription(e.target.value)} className="rounded border p-2" /></label>
        <button disabled={saving} className="self-end rounded bg-accent px-4 py-2 text-accent-foreground disabled:opacity-50">{saving ? "Creating…" : "Create department"}</button>
      </form>}
      <section className="rounded-xl border border-border bg-surface">
        <form onSubmit={e => { e.preventDefault(); setFilters(f => ({ ...f, page: 0, search: search.trim() || undefined })); }} className="flex flex-wrap items-end gap-3 border-b p-4">
          <label className="grid gap-1 text-xs">Search departments<input value={search} onChange={e => setSearch(e.target.value)} className="rounded border px-3 py-2 text-sm" /></label>
          {!isAdmin && <label className="grid gap-1 text-xs">Status<select value={active} onChange={e => { setActive(e.target.value); setFilters(f => ({ ...f, page: 0, active: e.target.value === "" ? undefined : e.target.value === "true" })); }} className="rounded border px-3 py-2 text-sm"><option value="">All statuses</option><option value="true">Active</option><option value="false">Inactive</option></select></label>}
          {!isAdmin && <label className="grid gap-1 text-xs">Sort<select value={`${filters.sort}:${filters.direction}`} onChange={e => { const [sort, direction] = e.target.value.split(":") as ["id" | "name" | "status", "asc" | "desc"]; setFilters(f => ({ ...f, page: 0, sort, direction })); }} className="rounded border px-3 py-2 text-sm">{(["id", "name", "status"] as const).flatMap(s => (["asc", "desc"] as const).map(d => <option key={`${s}:${d}`} value={`${s}:${d}`}>{s} ({d})</option>))}</select></label>}
          <button className="rounded border px-3 py-2 text-sm">Search</button><span className="ml-auto text-sm">{total} departments</span>
        </form>
        {loading ? <p className="p-5">Loading departments…</p> : departments.length === 0 ? <p className="p-5">No departments found.</p> : <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr className="border-b"><th className="p-3">Name</th>{!isAdmin && <><th className="p-3">Description</th><th className="p-3">Manager</th><th className="p-3">Status</th></>}<th className="p-3">Details</th></tr></thead><tbody>{departments.map(d => <tr key={d.id} className="border-b"><td className="p-3">{d.name}</td>{!isAdmin && <><td className="p-3">{d.description || "—"}</td><td className="p-3">{d.manager?.name ?? "—"}</td><td className="p-3">{d.status}</td></>}<td className="p-3"><button onClick={() => void showDetails(d.id)} className="underline">{isAdmin ? "View" : "View / edit"}</button></td></tr>)}</tbody></table></div>}
        <footer className="flex items-center justify-between border-t p-3 text-sm"><span>Page {(filters.page ?? 0) + 1} of {Math.max(1, pages)}</span><div className="flex gap-2"><button disabled={loading || (filters.page ?? 0) <= 0} onClick={() => setFilters(f => ({ ...f, page: (f.page ?? 0) - 1 }))} className="rounded border px-3 py-1 disabled:opacity-40">Previous</button><button disabled={loading || (filters.page ?? 0) >= pages - 1} onClick={() => setFilters(f => ({ ...f, page: (f.page ?? 0) + 1 }))} className="rounded border px-3 py-1 disabled:opacity-40">Next</button></div></footer>
      </section>
      {selected && <section className="rounded-xl border border-border bg-surface p-5"><div className="flex justify-between"><h2 className="text-lg font-semibold">{selected.name}</h2><button onClick={() => setSelected(null)} aria-label="Close department details">Close</button></div>{isDirector && <form onSubmit={submitUpdate} className="mt-4 grid gap-3 md:grid-cols-2"><label className="grid gap-1 text-sm">Name<input required maxLength={120} value={editName} onChange={e => setEditName(e.target.value)} className="rounded border p-2" /></label><label className="grid gap-1 text-sm">Description<textarea value={editDescription} onChange={e => setEditDescription(e.target.value)} className="rounded border p-2" /></label><label className="grid gap-1 text-sm">Department Manager<select value={editManagerId} onChange={e => setEditManagerId(e.target.value)} className="rounded border p-2"><option value="">No manager</option>{managers.map(manager => <option key={manager.id} value={manager.id}>{manager.fullName}</option>)}</select></label><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={editActive} onChange={e => setEditActive(e.target.checked)} />Active</label><button disabled={updating} className="rounded bg-accent px-4 py-2 text-accent-foreground disabled:opacity-50">{updating ? "Saving…" : "Save department"}</button></form>}{isAdmin && <p className="mt-3 text-sm">Department details are read-only for your role.</p>}</section>}
    </>}

    {isDepartmentManager && <>
      {loading ? <p>Loading your department…</p> : department && <section className="rounded-xl border border-border bg-surface p-5"><h2 className="text-lg font-semibold">{department.name}</h2><dl className="mt-3 grid gap-2 text-sm"><div>Description: {department.description || "—"}</div><div>Status: {department.status}</div><div>Manager: {department.manager?.name ?? "—"}</div></dl></section>}
      {!user?.departmentId && <p role="alert" className="rounded border border-amber-200 bg-amber-50 p-3 text-sm">Your authenticated profile does not include a department ID.</p>}
      <section className="rounded-xl border border-border bg-surface">
        <form onSubmit={e => { e.preventDefault(); setTeamPage(0); setTeamQuery(teamSearch.trim()); }} className="flex flex-wrap items-end gap-3 border-b p-4"><label className="grid gap-1 text-xs">Search teams<input value={teamSearch} onChange={e => setTeamSearch(e.target.value)} className="rounded border p-2 text-sm" /></label><button className="rounded border px-3 py-2 text-sm">Search</button><span className="ml-auto text-sm">{teamTotal} teams</span></form>
        {teamLoading ? <p className="p-5">Loading teams…</p> : teams.length === 0 ? <p className="p-5">No teams found for your department.</p> : <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr className="border-b"><th className="p-3">Team</th><th className="p-3">Manager</th><th className="p-3">Projects</th><th className="p-3">Details</th></tr></thead><tbody>{teams.map(t => <tr key={t.id} className="border-b"><td className="p-3">{t.name}</td><td className="p-3">{t.manager?.name ?? "—"}</td><td className="p-3">{t.projects.map(p => p.name).join(", ") || "—"}</td><td className="p-3"><button onClick={() => void showTeam(t.id)} className="underline">View</button></td></tr>)}</tbody></table></div>}
        <footer className="flex items-center justify-between border-t p-3 text-sm"><span>Page {teamPage + 1} of {Math.max(1, teamPages)}</span><div className="flex gap-2"><button disabled={teamLoading || teamPage <= 0} onClick={() => setTeamPage(p => p - 1)} className="rounded border px-3 py-1 disabled:opacity-40">Previous</button><button disabled={teamLoading || teamPage >= teamPages - 1} onClick={() => setTeamPage(p => p + 1)} className="rounded border px-3 py-1 disabled:opacity-40">Next</button></div></footer>
      </section>
      {selectedTeam && <section className="space-y-4 rounded-xl border border-border bg-surface p-5"><div className="flex justify-between"><h2 className="text-lg font-semibold">{selectedTeam.name}</h2><button onClick={() => setSelectedTeam(null)}>Close</button></div><p className="text-sm">Department: {selectedTeam.department?.name ?? "—"} · Manager: {selectedTeam.manager?.name ?? "—"} · {selectedTeam.active ? "Active" : "Inactive"}</p><p className="text-sm">Description: {selectedTeam.description || "—"}</p><p className="text-sm">Projects: {selectedTeam.projects.map(p => p.name).join(", ") || "—"}</p><h3 className="font-medium">Team members</h3><label className="grid max-w-sm gap-1 text-xs">Search members<input value={memberSearch} onChange={e => setMemberSearch(e.target.value)} className="rounded border p-2 text-sm" /></label>{memberLoading ? <p>Loading members…</p> : members.filter(m => `${m.fullName} ${m.username} ${m.email}`.toLowerCase().includes(memberSearch.trim().toLowerCase())).length === 0 ? <p className="text-sm">No team members found.</p> : <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr className="border-b"><th className="p-2">Name</th><th className="p-2">Username</th><th className="p-2">Email</th><th className="p-2">Role</th><th className="p-2">Status</th></tr></thead><tbody>{members.filter(m => `${m.fullName} ${m.username} ${m.email}`.toLowerCase().includes(memberSearch.trim().toLowerCase())).map(m => <tr key={m.id} className="border-b"><td className="p-2">{m.fullName}</td><td className="p-2">{m.username}</td><td className="p-2">{m.email}</td><td className="p-2">{m.role}</td><td className="p-2">{m.active ? "Active" : "Inactive"}</td></tr>)}</tbody></table></div>}</section>}
    </>}
  </main>;
}
