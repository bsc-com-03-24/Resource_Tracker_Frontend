'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import { getDepartments, type DepartmentRecord } from '@/app/api/departmentsApi';
import { useCurrentUser } from '@/lib/useCurrentUser';
import {
  createProject,
  getProject,
  getProjects,
  updateProject,
  type Project,
  type ProjectFilters,
  type ProjectInput,
} from '@/lib/projectsApi';

const fieldClass = 'mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm';
const buttonClass = 'rounded-lg bg-[#1f3d36] px-4 py-2 text-sm font-medium text-white disabled:opacity-50';

export default function ProjectsPage() {
  const { user, loading: authLoading } = useCurrentUser();
  const canManage = user?.role === 'department_manager';
  const [projects, setProjects] = useState<Project[]>([]);
  const [departments, setDepartments] = useState<DepartmentRecord[]>([]);
  const [page, setPage] = useState(0);
  const [pages, setPages] = useState(0);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [active, setActive] = useState('');
  const [startFrom, setStartFrom] = useState('');
  const [startTo, setStartTo] = useState('');
  const [sort, setSort] = useState<ProjectFilters['sort']>('name');
  const [direction, setDirection] = useState<'asc' | 'desc'>('asc');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<Project | null>(null);
  const [editing, setEditing] = useState<Project | null>(null);
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await getProjects({
        page, size: 20, search, sort, direction,
        departmentId: departmentId ? Number(departmentId) : undefined,
        active: active === '' ? undefined : active === 'true',
        startFrom: startFrom || undefined,
        startTo: startTo || undefined,
      });
      setProjects(result.content);
      setPages(result.totalPages);
      setTotal(result.totalElements);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load projects.');
    } finally {
      setLoading(false);
    }
  }, [page, search, sort, direction, departmentId, active, startFrom, startTo]);

  useEffect(() => {
    // Loading the authenticated project page is an external synchronization.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (!authLoading && user) void load();
  }, [authLoading, user, load]);

  useEffect(() => {
    if (!canManage) return;
    getDepartments({ page: 0, size: 100, sort: 'name', direction: 'asc', active: true })
      .then((result) => setDepartments(result.content))
      .catch((err) => setFormError(err instanceof Error ? err.message : 'Unable to load departments.'));
  }, [canManage]);

  async function viewProject(id: number) {
    setError('');
    try {
      setSelected(await getProject(id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load project details.');
    }
  }

  async function submitProject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setFormError('');
    const data = new FormData(event.currentTarget);
    const input: ProjectInput = {
      name: String(data.get('name') ?? '').trim(),
      code: String(data.get('code') ?? '').trim().toUpperCase(),
      departmentId: Number(data.get('departmentId')),
      startDate: String(data.get('startDate') ?? ''),
      endDate: String(data.get('endDate') ?? '') || null,
    };
    try {
      if (editing) {
        await updateProject(editing.id, { ...input, active: data.get('active') === 'on' });
      } else {
        await createProject(input);
      }
      setEditing(null);
      setCreating(false);
      await load();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save project.');
    } finally {
      setSaving(false);
    }
  }

  function openCreate() {
    setFormError('');
    setEditing(null);
    setCreating(true);
  }

  function openEdit(project: Project) {
    setFormError('');
    setSelected(null);
    setEditing(project);
    setCreating(false);
  }

  const formOpen = creating || editing !== null;

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 text-slate-900 sm:px-8">
      <div className="mx-auto max-w-7xl">
        <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mb-2 text-sm font-semibold uppercase tracking-wider text-[#1f3d36]">Resource Tracker</p>
            <h1 className="text-3xl font-bold">Projects</h1>
            <p className="mt-2 text-slate-600">Browse projects and their department assignments.</p>
          </div>
          {canManage && <button className={buttonClass} onClick={openCreate}>Create project</button>}
        </header>

        <section className="mb-5 grid gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-4">
          <label className="text-sm">Search name or code<input className={fieldClass} value={search} onChange={(e) => { setPage(0); setSearch(e.target.value); }} /></label>
          <label className="text-sm">Department ID<input className={fieldClass} type="number" min="1" value={departmentId} onChange={(e) => { setPage(0); setDepartmentId(e.target.value); }} /></label>
          <label className="text-sm">Active state<select className={fieldClass} value={active} onChange={(e) => { setPage(0); setActive(e.target.value); }}><option value="">All states</option><option value="true">Active</option><option value="false">Inactive</option></select></label>
          <label className="text-sm">Sort by<select className={fieldClass} value={sort} onChange={(e) => setSort(e.target.value as ProjectFilters['sort'])}><option value="name">Name</option><option value="code">Code</option><option value="startDate">Start date</option><option value="endDate">End date</option><option value="active">Active</option><option value="createdAt">Created</option></select></label>
          <label className="text-sm">Starts on or after<input className={fieldClass} type="date" value={startFrom} onChange={(e) => { setPage(0); setStartFrom(e.target.value); }} /></label>
          <label className="text-sm">Starts on or before<input className={fieldClass} type="date" value={startTo} onChange={(e) => { setPage(0); setStartTo(e.target.value); }} /></label>
          <label className="text-sm">Direction<select className={fieldClass} value={direction} onChange={(e) => setDirection(e.target.value as 'asc' | 'desc')}><option value="asc">Ascending</option><option value="desc">Descending</option></select></label>
          <p className="self-end pb-2 text-sm text-slate-500">{total} project{total === 1 ? '' : 's'}</p>
        </section>

        {error && <p className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700" role="alert">{error}</p>}
        <section className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          {loading ? <p className="p-10 text-center text-slate-500" role="status">Loading projects…</p> : projects.length === 0 ? <p className="p-10 text-center text-slate-500">No projects found.</p> : (
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead className="bg-slate-100 text-slate-600"><tr>{['Name', 'Code', 'Department', 'Start date', 'End date', 'Status', ''].map((label) => <th key={label} className="px-4 py-3 font-semibold">{label}</th>)}</tr></thead>
              <tbody className="divide-y divide-slate-100">{projects.map((project) => <tr key={project.id}>
                <td className="px-4 py-3 font-medium">{project.name}</td><td className="px-4 py-3">{project.code}</td><td className="px-4 py-3">{project.department.name}</td><td className="px-4 py-3">{project.startDate}</td><td className="px-4 py-3">{project.endDate ?? '—'}</td><td className="px-4 py-3">{project.active ? 'Active' : 'Inactive'}</td>
                <td className="px-4 py-3"><button className="font-medium text-[#1f3d36] underline" onClick={() => void viewProject(project.id)}>View</button></td>
              </tr>)}</tbody>
            </table>
          )}
          <footer className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-sm">
            <span>Page {pages === 0 ? 0 : page + 1} of {pages}</span>
            <div className="flex gap-2"><button className="rounded border px-3 py-1 disabled:opacity-40" disabled={page <= 0 || loading} onClick={() => setPage((current) => current - 1)}>Previous</button><button className="rounded border px-3 py-1 disabled:opacity-40" disabled={page + 1 >= pages || loading} onClick={() => setPage((current) => current + 1)}>Next</button></div>
          </footer>
        </section>
      </div>

      {(selected || formOpen) && <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) { setSelected(null); setCreating(false); setEditing(null); } }}>
        {selected && <section className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl"><div className="flex justify-between"><h2 className="text-xl font-bold">{selected.name}</h2><button aria-label="Close" onClick={() => setSelected(null)}>✕</button></div><dl className="mt-5 grid grid-cols-2 gap-4 text-sm"><dt>Project ID</dt><dd>{selected.id}</dd><dt>Code</dt><dd>{selected.code}</dd><dt>Department</dt><dd>{selected.department.name} (ID {selected.department.id})</dd><dt>Start date</dt><dd>{selected.startDate}</dd><dt>End date</dt><dd>{selected.endDate ?? 'Not set'}</dd><dt>Status</dt><dd>{selected.active ? 'Active' : 'Inactive'}</dd></dl>{canManage && <button className={`${buttonClass} mt-6`} onClick={() => openEdit(selected)}>Edit project</button>}</section>}
        {formOpen && <form onSubmit={submitProject} className="w-full max-w-xl rounded-xl bg-white p-6 shadow-xl"><div className="mb-5 flex justify-between"><h2 className="text-xl font-bold">{editing ? 'Edit project' : 'Create project'}</h2><button type="button" aria-label="Close" onClick={() => { setCreating(false); setEditing(null); }}>✕</button></div>
          {formError && <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700" role="alert">{formError}</p>}
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm">Project name<input required minLength={2} maxLength={100} name="name" defaultValue={editing?.name ?? ''} className={fieldClass} /></label>
            <label className="text-sm">Project code<input required pattern="[A-Za-z0-9]{2,20}" name="code" defaultValue={editing?.code ?? ''} className={fieldClass} /></label>
            <label className="text-sm">Department<select required name="departmentId" defaultValue={editing?.department.id ?? ''} className={fieldClass}><option value="">Select department</option>{departments.map((department) => <option key={department.id} value={department.id}>{department.name} (ID {department.id})</option>)}</select></label>
            <label className="text-sm">Start date<input required type="date" name="startDate" defaultValue={editing?.startDate ?? ''} className={fieldClass} /></label>
            <label className="text-sm">End date<input type="date" name="endDate" defaultValue={editing?.endDate ?? ''} className={fieldClass} /></label>
            {editing && <label className="flex items-center gap-2 self-end text-sm"><input type="checkbox" name="active" defaultChecked={editing.active} /> Project is active</label>}
          </div>
          <p className="mt-4 text-xs text-slate-500">Projects are assigned to a department by ID. The Projects API does not accept manager or team IDs.</p>
          <div className="mt-6 flex justify-end gap-3"><button type="button" className="rounded-lg border px-4 py-2 text-sm" onClick={() => { setCreating(false); setEditing(null); }}>Cancel</button><button className={buttonClass} disabled={saving || departments.length === 0}>{saving ? 'Saving…' : 'Save project'}</button></div>
        </form>}
      </div>}
    </main>
  );
}
