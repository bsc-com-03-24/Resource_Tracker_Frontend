'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useCurrentUser } from '@/lib/useCurrentUser';
import { addTeamMembers, createTeam, getTeam, getTeamMemberHistory, getTeamMembers, getTeams, removeTeamMember, transferTeamMember, updateTeam, type TeamMember, type TeamRecord } from '@/app/api/teamsApi';
import { getAllDepartments, type DepartmentRecord } from '@/app/api/departmentsApi';

type Option = { id: number; name: string };
type ProjectOption = Option & { departmentId?: number };
function isRecord(value: unknown): value is Record<string, unknown> { return typeof value === 'object' && value !== null; }

async function getProjectOptions(): Promise<ProjectOption[]> {
  const projects: ProjectOption[] = [];
  let page = 0;
  let totalPages = 1;
  while (page < totalPages) {
    const response = await fetch(`/api/v1/projects?page=${page}&size=100&sort=name&direction=asc`, { credentials: 'same-origin', cache: 'no-store' });
    const body: unknown = await response.json().catch(() => null);
    if (!response.ok) throw new Error(`Unable to load projects (${response.status}).`);
    if (!isRecord(body) || !Array.isArray(body.content) || typeof body.page !== 'number' || typeof body.totalPages !== 'number') {
      throw new Error('The API returned an invalid paginated project list.');
    }
    totalPages = body.totalPages;
    projects.push(...body.content.flatMap((value): ProjectOption[] => isRecord(value) && typeof value.id === 'number' && typeof value.name === 'string'
      ? [{ id: value.id, name: value.name, departmentId: isRecord(value.department) && typeof value.department.id === 'number' ? value.department.id : undefined }]
      : []));
    page += 1;
  }
  return projects;
}

export default function TeamsPage() {
  const { user, loading: authLoading } = useCurrentUser();
  const [items, setItems] = useState<TeamRecord[]>([]); const [page, setPage] = useState(0); const [pages, setPages] = useState(0); const [total, setTotal] = useState(0);
  const [search, setSearch] = useState(''); const [query, setQuery] = useState(''); const [departmentId, setDepartmentId] = useState(''); const [managerId, setManagerId] = useState(''); const [projectId, setProjectId] = useState(''); const [activeFilter, setActiveFilter] = useState(''); const [sort, setSort] = useState<'name'|'isActive'|'createdAt'>('name'); const [direction, setDirection] = useState<'asc'|'desc'>('asc');
  const [loading, setLoading] = useState(false); const [error, setError] = useState(''); const [notice, setNotice] = useState('');
  const [selected, setSelected] = useState<TeamRecord | null>(null); const [members, setMembers] = useState<TeamMember[]>([]);
  const [memberSearch, setMemberSearch] = useState('');
  const [departments, setDepartments] = useState<DepartmentRecord[]>([]); const [projects, setProjects] = useState<ProjectOption[]>([]);
  const [managers, setManagers] = useState<Option[]>([]);
  const [formName, setFormName] = useState(''); const [formDescription, setFormDescription] = useState(''); const [formMemberUsernames, setFormMemberUsernames] = useState(''); const [formProjects, setFormProjects] = useState<number[]>([]); const [showCreate, setShowCreate] = useState(false);
  const [editName, setEditName] = useState(''); const [editDescription, setEditDescription] = useState(''); const [editDepartment, setEditDepartment] = useState(''); const [editManager, setEditManager] = useState(''); const [editProjects, setEditProjects] = useState<number[]>([]); const [editActive, setEditActive] = useState(true);
  const [editMemberUsernames, setEditMemberUsernames] = useState('');
  const [savingTeam, setSavingTeam] = useState(false);
  const [toTeamId, setToTeamId] = useState(''); const [addUsername, setAddUsername] = useState('');
  const isManager = user?.role === 'department_manager'; const isAdmin = user?.role === 'admin';
  const canSeeMembers = ['admin', 'team_lead', 'department_manager', 'managing_director'].includes(user?.role ?? '');
  const canSeeHistory = canSeeMembers;
  const effectiveDepartment = isManager ? user?.departmentId : (departmentId ? Number(departmentId) : undefined);
  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true); setError('');
    try { const response = await getTeams({ page, size: 20, search: query || undefined, departmentId: effectiveDepartment, managerId: managerId ? Number(managerId) : undefined, projectId: projectId ? Number(projectId) : undefined, isActive: activeFilter === '' ? undefined : activeFilter === 'true', sort, direction }); setItems(response.content); setPage(response.page); setTotal(response.totalElements); setPages(response.totalPages); }
    catch (e) { setError(e instanceof Error ? e.message : 'Unable to load teams.'); }
    finally { setLoading(false); }
  }, [user, page, query, effectiveDepartment, managerId, projectId, activeFilter, sort, direction]);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { if (user) void load(); }, [user, load]);
  useEffect(() => {
    if (selected && items.length > 0 && !items.some(team => team.id === selected.id)) void openTeam(items[0].id);
  // A changed backend page can move the selected team out of the current result set.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, page]);
  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    (async () => {
      try {
        const [departmentList, projectOptions, firstTeams] = await Promise.all([
          getAllDepartments(),
          getProjectOptions(),
          getTeams({ page: 0, size: 100, departmentId: user.role === 'department_manager' ? user.departmentId : undefined }),
        ]);
        const moreTeams = firstTeams.totalPages > 1
          ? await Promise.all(Array.from({ length: firstTeams.totalPages - 1 }, (_, index) => getTeams({ page: index + 1, size: 100, departmentId: user.role === 'department_manager' ? user.departmentId : undefined })))
          : [];
        const allTeams = [...firstTeams.content, ...moreTeams.flatMap(result => result.content)];
        const managerOptions = Array.from(new Map(allTeams.flatMap(team => team.manager ? [[team.manager.id, team.manager.name] as const] : [])).entries()).map(([id, name]) => ({ id, name }));
        if (!cancelled) { setDepartments(departmentList); setProjects(projectOptions); setManagers(managerOptions); }
      } catch (e) { if (!cancelled) setError(e instanceof Error ? e.message : 'Unable to load team options.'); }
    })();
    return () => { cancelled = true; };
  }, [user]);
  async function loadMembers(id: number) {
    setMembers(await getTeamMembers(id));
  }
  async function openTeam(id: number) {
    setError('');
    try {
      const team = await getTeam(id); setSelected(team); setEditName(team.name); setEditDescription(team.description); setEditDepartment(String(team.department?.id ?? '')); setEditManager(String(team.manager?.id ?? '')); setEditProjects(team.projects.map(p => p.id)); setEditActive(team.active); setEditMemberUsernames('');
      if (canSeeMembers) await loadMembers(id); else setMembers([]);
    } catch (e) { setError(e instanceof Error ? e.message : 'Unable to load team.'); }
  }
  async function create(e: FormEvent) {
    e.preventDefault(); setError(''); setNotice('');
    const dep = user?.departmentId;
    if (!dep || !user?.id) { setError('Your profile must include a department to create a team.'); return; }
    const memberUsernames = formMemberUsernames.split(/[,\n]/).map(value => value.trim()).filter(Boolean);
    try { await createTeam({ name: formName.trim(), description: formDescription.trim() || undefined, departmentId: dep, managerId: user.id, projectIds: formProjects, memberUsernames }); setShowCreate(false); setFormName(''); setFormDescription(''); setFormMemberUsernames(''); setFormProjects([]); setPage(0); await load(); setNotice('Team created.'); }
    catch (e) { setError(e instanceof Error ? e.message : 'Unable to create team.'); }
  }
  async function saveTeam(e: FormEvent) {
    e.preventDefault(); if (!selected || savingTeam) return; setError(''); setNotice(''); setSavingTeam(true);
    const memberUsernames = editMemberUsernames.split(/[,\n]/).map(value => value.trim()).filter(Boolean);
    try { await updateTeam(selected.id, { name: editName.trim(), description: editDescription.trim(), departmentId: Number(editDepartment), managerId: editManager ? Number(editManager) : undefined, projectIds: editProjects, memberUsernames: memberUsernames.length ? memberUsernames : undefined, isActive: editActive }); await openTeam(selected.id); await load(); setNotice('Team updated.'); }
    catch (e) { setError(e instanceof Error ? e.message : 'Unable to update team.'); }
    finally { setSavingTeam(false); }
  }
  async function perform(action: () => Promise<unknown>, success: string) {
    setError(''); setNotice(''); try { await action(); setNotice(success); if (selected) await loadMembers(selected.id); }
    catch (e) { setError(e instanceof Error ? e.message : 'Team action failed.'); }
  }
  if (authLoading) return <main className="p-6">Checking access…</main>;
  if (isAdmin) return <main className="mx-auto max-w-3xl p-6"><h1 className="text-2xl font-semibold">Access restricted</h1><p className="mt-2">Your role cannot access teams.</p></main>;
  return <main className="mx-auto max-w-7xl space-y-6 p-6">
    <header className="flex flex-wrap items-end justify-between gap-4"><div><h1 className="text-2xl font-semibold">Teams</h1><p className="mt-1 text-sm text-muted-foreground">Teams available to your account.</p></div>{isManager && <button onClick={() => setShowCreate(v => !v)} className="rounded bg-accent px-4 py-2 text-accent-foreground">{showCreate ? 'Cancel' : 'Create team'}</button>}</header>
    {error && <p role="alert" className="rounded border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}{notice && <p role="status" className="rounded border border-green-200 bg-green-50 p-3 text-sm">{notice}</p>}
    {isManager && showCreate && <form onSubmit={create} className="grid gap-3 rounded border bg-surface p-4 md:grid-cols-2"><h2 className="font-semibold md:col-span-2">Create team</h2><label className="grid gap-1 text-sm">Name<input required value={formName} onChange={e => setFormName(e.target.value)} className="rounded border p-2" /></label><label className="grid gap-1 text-sm">Department<select required disabled value={user?.departmentId ? String(user.departmentId) : ''} className="rounded border p-2"><option value="">Your assigned department</option>{departments.filter(d => d.id === user?.departmentId).map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</select></label><label className="grid gap-1 text-sm md:col-span-2">Description<textarea value={formDescription} onChange={e => setFormDescription(e.target.value)} className="rounded border p-2" /></label><label className="grid gap-1 text-sm md:col-span-2">Projects<select multiple value={formProjects.map(String)} onChange={e => setFormProjects(Array.from(e.target.selectedOptions, o => Number(o.value)))} className="rounded border p-2">{projects.filter(p => !p.departmentId || p.departmentId === user?.departmentId).map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label><label className="grid gap-1 text-sm md:col-span-2">Initial member usernames (optional)<textarea value={formMemberUsernames} onChange={e => setFormMemberUsernames(e.target.value)} placeholder="Separate usernames with commas or new lines" className="rounded border p-2" /></label><button className="rounded bg-accent px-4 py-2 text-accent-foreground">Create</button></form>}
    <section className="overflow-hidden rounded-xl border bg-surface"><form onSubmit={e => { e.preventDefault(); setPage(0); setQuery(search.trim()); }} className="flex flex-wrap items-end gap-3 border-b p-4"><label className="grid gap-1 text-xs">Search<input value={search} onChange={e => setSearch(e.target.value)} className="rounded border p-2 text-sm" /></label>{!isManager && <label className="grid gap-1 text-xs">Department<select value={departmentId} onChange={e => { setDepartmentId(e.target.value); setPage(0); }} className="rounded border p-2 text-sm"><option value="">All departments</option>{departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</select></label>}<label className="grid gap-1 text-xs">Manager<select value={managerId} onChange={e => { setManagerId(e.target.value); setPage(0); }} className="rounded border p-2 text-sm"><option value="">All managers</option>{managers.map(manager => <option key={manager.id} value={manager.id}>{manager.name}</option>)}</select></label><label className="grid gap-1 text-xs">Project<select value={projectId} onChange={e => { setProjectId(e.target.value); setPage(0); }} className="rounded border p-2 text-sm"><option value="">All projects</option>{projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label><label className="grid gap-1 text-xs">Status<select value={activeFilter} onChange={e => { setActiveFilter(e.target.value); setPage(0); }} className="rounded border p-2 text-sm"><option value="">All</option><option value="true">Active</option><option value="false">Inactive</option></select></label><label className="grid gap-1 text-xs">Sort<select value={`${sort}:${direction}`} onChange={e => { const [s,d] = e.target.value.split(':') as [typeof sort, typeof direction]; setSort(s); setDirection(d); setPage(0); }} className="rounded border p-2 text-sm">{(['name','isActive','createdAt'] as const).flatMap(s => (['asc','desc'] as const).map(d => <option key={`${s}:${d}`} value={`${s}:${d}`}>{s} ({d})</option>))}</select></label><button className="rounded border px-3 py-2 text-sm">Search</button><span className="ml-auto text-sm">{total} teams</span></form>
      {loading ? <p className="p-5">Loading teams…</p> : items.length === 0 ? <p className="p-5">No teams found.</p> : <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr className="border-b"><th className="p-3">Team</th><th className="p-3">Department</th><th className="p-3">Manager</th><th className="p-3">Projects</th><th className="p-3">Status</th><th className="p-3">Details</th></tr></thead><tbody>{items.map(t => <tr key={t.id} className="border-b"><td className="p-3">{t.name}</td><td className="p-3">{t.department?.name ?? '—'}</td><td className="p-3">{t.manager?.name ?? '—'}</td><td className="p-3">{t.projects.map(p => p.name).join(', ') || '—'}</td><td className="p-3">{t.active ? 'Active' : 'Inactive'}</td><td className="p-3"><button className="underline" onClick={() => void openTeam(t.id)}>View</button></td></tr>)}</tbody></table></div>}
    <footer className="flex justify-between border-t p-3 text-sm"><span>Page {page + 1} of {Math.max(1, pages)}</span><div className="flex gap-2"><button disabled={loading || page <= 0} onClick={() => setPage(p => p - 1)} className="rounded border px-3 py-1 disabled:opacity-40">Previous</button><button disabled={loading || page >= pages - 1} onClick={() => setPage(p => p + 1)} className="rounded border px-3 py-1 disabled:opacity-40">Next</button></div></footer>
    </section>
    {selected && <section className="space-y-4 rounded-xl border bg-surface p-5"><div className="flex justify-between"><h2 className="text-lg font-semibold">{selected.name}</h2><button onClick={() => setSelected(null)}>Close</button></div><p className="text-sm">Department: {selected.department?.name ?? '—'} · Manager: {selected.manager?.name ?? '—'} · {selected.active ? 'Active' : 'Inactive'}</p><p className="text-sm">Description: {selected.description || '—'}</p>
      {isManager && <form onSubmit={saveTeam} className="grid gap-3 border-b pb-4 md:grid-cols-2"><label className="grid gap-1 text-xs">Team name<input required value={editName} onChange={e => setEditName(e.target.value)} className="rounded border p-2 text-sm" /></label><label className="grid gap-1 text-xs">Department<select value={editDepartment} onChange={e => setEditDepartment(e.target.value)} className="rounded border p-2 text-sm">{departments.filter(d => d.id === user?.departmentId).map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</select></label><label className="grid gap-1 text-xs md:col-span-2">Description<textarea value={editDescription} onChange={e => setEditDescription(e.target.value)} className="rounded border p-2 text-sm" /></label><label className="grid gap-1 text-xs">Team manager<select value={editManager} onChange={e => setEditManager(e.target.value)} className="rounded border p-2 text-sm"><option value="">Keep current manager</option>{selected.manager && !managers.some(manager => manager.id === selected.manager?.id) && <option value={selected.manager.id}>{selected.manager.name}</option>}{managers.map(manager => <option key={manager.id} value={manager.id}>{manager.name}</option>)}</select></label><label className="grid gap-1 text-xs">Projects<select multiple value={editProjects.map(String)} onChange={e => setEditProjects(Array.from(e.target.selectedOptions, o => Number(o.value)))} className="rounded border p-2 text-sm">{projects.filter(p => !p.departmentId || p.departmentId === Number(editDepartment)).map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label><label className="grid gap-1 text-xs md:col-span-2">Add member usernames (optional)<textarea value={editMemberUsernames} onChange={e => setEditMemberUsernames(e.target.value)} placeholder="Separate usernames with commas or new lines" className="rounded border p-2 text-sm" /></label><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={editActive} onChange={e => setEditActive(e.target.checked)} />Active</label><button disabled={savingTeam} className="rounded border px-3 py-2 text-sm disabled:cursor-wait disabled:opacity-60">{savingTeam ? 'Saving…' : 'Save team changes'}</button></form>}
      {isManager && <div className="flex flex-wrap items-end gap-2"><label className="grid gap-1 text-xs">Member username<input aria-label="Member username to add" value={addUsername} onChange={e => setAddUsername(e.target.value)} placeholder="Enter username" className="rounded border p-2 text-sm" /></label><button disabled={!addUsername.trim()} onClick={() => void perform(() => addTeamMembers(selected.id, [addUsername.trim()]), 'Member added.').then(() => setAddUsername(''))} className="rounded border px-3 py-2 disabled:opacity-50">Add member</button></div>}
      {isManager && <label className="flex gap-2 text-sm">Transfer destination<select aria-label="Destination team" value={toTeamId} onChange={e => setToTeamId(e.target.value)} className="rounded border p-2"><option value="">Select team</option>{items.filter(t => t.id !== selected.id).map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select></label>}
      {canSeeMembers ? <><h3 className="font-medium">Members</h3><label className="grid max-w-sm gap-1 text-xs">Search members<input value={memberSearch} onChange={e => setMemberSearch(e.target.value)} className="rounded border p-2 text-sm" /></label><div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr className="border-b"><th className="p-2">Name</th><th className="p-2">Username</th><th className="p-2">Email</th><th className="p-2">Role</th><th className="p-2">Status</th>{isManager && <th className="p-2">Actions</th>}</tr></thead><tbody>{members.filter(m => `${m.fullName} ${m.username} ${m.email}`.toLowerCase().includes(memberSearch.trim().toLowerCase())).map(m => <tr key={m.id} className="border-b"><td className="p-2">{m.fullName}</td><td className="p-2">{m.username}</td><td className="p-2">{m.email}</td><td className="p-2">{m.role}</td><td className="p-2">{m.active ? 'Active' : 'Inactive'}</td>{isManager && <td className="p-2"><button onClick={() => { if (window.confirm(`Remove ${m.fullName} from this team?`)) void perform(() => removeTeamMember(selected.id, m.username), 'Member removed from team.'); }} className="underline">Remove</button>{toTeamId && <button onClick={() => void perform(() => transferTeamMember(selected.id, m.username, Number(toTeamId)), 'Member transferred.')} className="ml-3 underline">Transfer</button>}</td>}</tr>)}</tbody></table></div></> : <p className="text-sm">Your role cannot view team membership.</p>}
      {canSeeHistory && <div><button onClick={() => void getTeamMemberHistory(selected.id).then(value => setNotice(JSON.stringify(value))).catch(e => setError(e instanceof Error ? e.message : 'Unable to load membership history.'))} className="underline">Load membership history</button></div>}
    </section>}
  </main>;
}
