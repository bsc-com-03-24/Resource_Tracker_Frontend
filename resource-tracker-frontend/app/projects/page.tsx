'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { useCurrentUser } from '../../lib/useCurrentUser';
import { getTeams } from '../api/teamsApi';
import {
  createProject,
  generateProjectCode,
  getProject,
  getProjects,
  type Project,
  type ProjectFilters,
  type ProjectPage,
} from '../../lib/projectsApi';

const inputClass = 'rounded-lg border border-black bg-white px-3 py-2 text-sm';
const PAGE_SIZE = 20;
const API_PAGE_SIZE = 100;

function formatProjectDate(value: string | null): string {
  if (!value) return '—';
  const datePart = /^\d{4}-\d{2}-\d{2}/.exec(value)?.[0];
  return datePart ?? value;
}

async function getTeamProjectPage(
  teamIds: number[],
  filters: ProjectFilters,
  currentPage: number,
): Promise<ProjectPage> {
  if (teamIds.length === 0) {
    return { content: [], page: 0, size: PAGE_SIZE, totalElements: 0, totalPages: 0 };
  }

  const firstTeams = await getTeams({ page: 0, size: API_PAGE_SIZE });
  const otherTeamPages = firstTeams.totalPages > 1
    ? await Promise.all(
        Array.from({ length: firstTeams.totalPages - 1 }, (_, index) =>
          getTeams({ page: index + 1, size: API_PAGE_SIZE }),
        ),
      )
    : [];
  const memberTeamIds = new Set(teamIds);
  const projectIds = new Set(
    [firstTeams, ...otherTeamPages]
      .flatMap((teamPage) => teamPage.content)
      .filter((team) => memberTeamIds.has(team.id))
      .flatMap((team) => team.projects.map((project) => project.id)),
  );
  if (projectIds.size === 0) {
    return { content: [], page: 0, size: PAGE_SIZE, totalElements: 0, totalPages: 0 };
  }

  const teamProjects = await Promise.all(
    [...projectIds].map((projectId) => getProject(projectId)),
  );
  const matchingProjects = teamProjects
    .filter((project) =>
      (!filters.search ||
        `${project.name} ${project.code}`
          .toLowerCase()
          .includes(filters.search.toLowerCase())) &&
      (filters.departmentId === undefined ||
        project.department.id === filters.departmentId) &&
      (filters.active === undefined || project.active === filters.active) &&
      (!filters.startFrom || project.startDate >= filters.startFrom) &&
      (!filters.startTo || project.startDate <= filters.startTo),
    )
    .sort((left, right) => left.name.localeCompare(right.name));
  const totalPages = Math.ceil(matchingProjects.length / PAGE_SIZE);
  const page = totalPages === 0 ? 0 : Math.min(currentPage, totalPages - 1);

  return {
    content: matchingProjects.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE),
    page,
    size: PAGE_SIZE,
    totalElements: matchingProjects.length,
    totalPages,
  };
}

export default function ProjectsPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useCurrentUser();
  const [items, setItems] = useState<Project[]>([]);
  const [page, setPage] = useState(0);
  const [pages, setPages] = useState(0);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [active, setActive] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState('');
  const [projectCode, setProjectCode] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const canManage = user?.role === 'department_manager';
  const canView = user?.role === 'team_lead' || user?.role === 'department_manager' || user?.role === 'managing_director';

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      if (user?.role === 'department_manager' && typeof user.departmentId !== 'number') {
        setItems([]);
        setTotal(0);
        setPages(0);
        throw new Error('Your profile does not include a department ID.');
      }
      const filters: ProjectFilters = {
        search: query || undefined,
        departmentId: user?.role === 'department_manager' ? user.departmentId : undefined,
        active: active === '' ? undefined : active === 'true',
      };
      const result = user?.role === 'team_lead'
        ? await getTeamProjectPage(user.teamIds ?? [], filters, page)
        : await getProjects({ ...filters, page, size: PAGE_SIZE });
      if (user?.role === 'team_lead' && result.page !== page) setPage(result.page);
      setItems(result.content);
      setTotal(result.totalElements);
      setPages(result.totalPages);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load projects.');
    } finally {
      setLoading(false);
    }
  }, [page, query, active, user]);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { if (user) void load(); }, [user, load]);

  async function submitCreate(e: FormEvent) {
    e.preventDefault();
    setError('');
    setNotice('');
    if (!user?.departmentId) { setError('Your profile does not include a department ID.'); return; }
    if (endDate && endDate < startDate) { setError('End date must be on or after the start date.'); return; }
    if (!projectCode) { setError('Project code is unavailable. Close and reopen the form to generate one.'); return; }
    try {
      await createProject({ name: name.trim(), code: projectCode, departmentId: user.departmentId, startDate, endDate: endDate || null });
      setCreateOpen(false);
      setName(''); setProjectCode(''); setStartDate(''); setEndDate('');
      setNotice('Project created.');
      setPage(0);
      if (page === 0) await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to create project.');
    }
  }

  if (authLoading) return <main className="p-4">Loading…</main>;
  if (!canView) return <main className="p-4"><h1 className="text-2xl font-semibold">Projects</h1><p className="mt-3">Project access is not available for this role.</p></main>;

  return <main className="w-full space-y-4 p-3 md:space-y-5 md:p-4">
    <header className="flex flex-wrap items-end justify-between gap-3">
      <div><p className="text-sm text-[#64716c]">{user?.department ?? 'Department'}</p><h1 className="text-3xl font-semibold">Projects</h1><p className="mt-1 text-sm text-[#64716c]">{user?.role === 'team_lead' ? 'Projects assigned to your team.' : 'Create and manage department projects.'}</p></div>
      {canManage && <button onClick={() => { const opening = !createOpen; setCreateOpen(opening); setError(''); setProjectCode(opening ? generateProjectCode() : ''); }} className="rounded-lg bg-[#1f3d36] px-4 py-2.5 text-sm font-medium text-white">{createOpen ? 'Cancel' : 'Create project'}</button>}
    </header>
    {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}
    {notice && <p role="status" className="rounded-lg bg-green-50 p-3 text-sm text-green-800">{notice}</p>}
    {createOpen && <form onSubmit={submitCreate} className="grid gap-3 rounded-xl border bg-white p-5 md:grid-cols-3">
      <h2 className="text-lg font-semibold md:col-span-3">New project</h2>
      <label className="grid gap-1 text-sm">Project name<input required maxLength={120} value={name} onChange={e => setName(e.target.value)} className={inputClass} /></label>
      <label className="grid gap-1 text-sm">Project code<input value={projectCode} readOnly className={inputClass} /></label>
      <p className="self-end pb-2 text-sm">Department: {user?.department ?? `#${user?.departmentId ?? '—'}`}</p>
      <label className="grid gap-1 text-sm">Start date<input required type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className={inputClass}/></label>
      <label className="grid gap-1 text-sm">End date (optional)<input type="date" min={startDate || undefined} value={endDate} onChange={e => setEndDate(e.target.value)} className={inputClass}/></label>
      <div className="flex items-end"><button className="rounded-lg bg-[#1f3d36] px-4 py-2 text-sm text-white">Save project</button></div>
    </form>}
    <section className="overflow-hidden rounded-xl border bg-white">
      <form onSubmit={e => { e.preventDefault(); setPage(0); setQuery(search.trim()); }} className="flex flex-wrap items-end gap-3 border-b p-4">
        <label className="grid gap-1 text-xs">Search name or code<input value={search} onChange={e => setSearch(e.target.value)} className={inputClass} placeholder="Search projects" /></label>
        <label className="grid gap-1 text-xs">Active status<select value={active} onChange={e => { setActive(e.target.value); setPage(0); }} className={inputClass}><option value="">All</option><option value="true">Active</option><option value="false">Inactive</option></select></label>
        <span className="ml-auto text-sm text-[#64716c]">{total} projects</span>
      </form>
      {loading ? <p className="p-5">Loading projects…</p> : items.length === 0 ? <p className="p-5">No projects found.</p> : <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr className="border-b bg-[#f8f8f5] text-[#64716c]"><th className="p-3">Project</th><th className="p-3">Code</th><th className="p-3">Department</th>{user?.role === 'team_lead' ? <><th className="p-3">Start Date</th><th className="p-3">End Date</th></> : <th className="p-3">Dates</th>}<th className="p-3">Status</th>{user?.role !== 'team_lead' && <th className="p-3">Actions</th>}</tr></thead><tbody>{items.map(p => <tr key={p.id} className="border-b last:border-0"><td className="p-3 font-medium">{p.name}</td><td className="p-3">{p.code || '—'}</td><td className="p-3">{p.department.name || '—'}</td>{user?.role === 'team_lead' ? <><td className="p-3">{formatProjectDate(p.startDate)}</td><td className="p-3">{formatProjectDate(p.endDate)}</td></> : <td className="p-3">{formatProjectDate(p.startDate)} – {formatProjectDate(p.endDate)}</td>}<td className="p-3"><span className={p.active ? 'text-green-700' : 'text-[#64716c]'}>{p.active ? 'Active' : 'Inactive'}</span></td>{user?.role !== 'team_lead' && <td className="p-3"><button type="button" onClick={() => router.push(`/projects/${encodeURIComponent(p.id)}`)} className="rounded-md bg-[#1f3d36] px-2 py-1 text-xs font-medium text-white hover:bg-[#17312b]">View / edit</button></td>}</tr>)}</tbody></table></div>}
      <footer className="flex justify-between border-t p-3 text-sm"><span>Page {page + 1} of {Math.max(1, pages)}</span><div className="flex gap-2"><button disabled={loading || page <= 0} onClick={() => setPage(v => v - 1)} className="rounded border px-3 py-1 disabled:opacity-40">Previous</button><button disabled={loading || page >= pages - 1} onClick={() => setPage(v => v + 1)} className="rounded border px-3 py-1 disabled:opacity-40">Next</button></div></footer>
    </section>
  </main>;
}
