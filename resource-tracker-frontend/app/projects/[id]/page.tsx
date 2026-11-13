'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useCurrentUser } from '../../../lib/useCurrentUser';
import { getProject, updateProject, type Project } from '../../../lib/projectsApi';

const inputClass = 'rounded-lg border border-[#d8d6ce] bg-white px-3 py-2 text-sm';

export default function ProjectDetailsPage() {
  const params = useParams<{ id: string }>();
  const projectId = params.id;
  const { user, loading: authLoading } = useCurrentUser();
  const canManage = user?.role === 'department_manager';
  const canView = user?.role === 'team_lead' || user?.role === 'department_manager' || user?.role === 'managing_director';
  const [project, setProject] = useState<Project | null>(null);
  const [name, setName] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [active, setActive] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    if (!projectId) return;
    setLoading(true);
    setError('');
    try {
      const current = await getProject(Number(projectId));
      setProject(current);
      setName(current.name);
      setStartDate(current.startDate);
      setEndDate(current.endDate ?? '');
      setActive(current.active);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load project details.');
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { if (user) void load(); }, [user, load]);

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!project) return;
    setError('');
    setNotice('');
    if (endDate && endDate < startDate) { setError('End date must be on or after the start date.'); return; }
    setSaving(true);
    try {
      const saved = await updateProject(project.id, {
        name: name.trim(), code: project.code,
        departmentId: project.department.id || user?.departmentId || 0,
        startDate, endDate: endDate || null, active,
      });
      setProject(saved);
      setNotice('Project changes saved.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to save project changes.');
    } finally {
      setSaving(false);
    }
  }

  if (authLoading || loading) return <main className="p-4">Loading project…</main>;
  if (!canView) return <main className="p-4">Project access is not available for this role.</main>;

  return <main className="w-full space-y-5 p-3 md:p-4">
    <header className="flex flex-wrap items-end justify-between gap-3">
      <div><Link href="/projects" className="text-sm underline">← Back to projects</Link><p className="mt-3 text-sm text-[#64716c]">{project?.department.name || user.department || 'Department'}</p><h1 className="text-3xl font-semibold">{project?.name ?? 'Project'}</h1><p className="mt-1 text-sm text-[#64716c]">Project code: {project?.code || '—'}</p></div>
      <span className={`rounded-full px-3 py-1 text-sm ${active ? 'bg-green-50 text-green-800' : 'bg-stone-100 text-stone-700'}`}>{active ? 'Active' : 'Inactive'}</span>
    </header>
    {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}
    {notice && <p role="status" className="rounded-lg bg-green-50 p-3 text-sm text-green-800">{notice}</p>}
    {project && <form onSubmit={save} className="grid gap-4 rounded-xl border bg-white p-5 md:grid-cols-3">
      <h2 className="text-lg font-semibold md:col-span-3">Project details</h2>
      <label className="grid gap-1 text-sm">Project name<input readOnly={!canManage} required maxLength={120} value={name} onChange={e => setName(e.target.value)} className={inputClass}/></label>
      <div className="grid gap-1 text-sm"><span>Project code</span><div className={`${inputClass} bg-[#f8f8f5] text-[#64716c]`} aria-label="Project code">{project.code || '—'}</div></div>
      <label className="grid gap-1 text-sm">Start date<input readOnly={!canManage} required type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className={inputClass}/></label>
      <label className="grid gap-1 text-sm">End date<input readOnly={!canManage} type="date" min={startDate || undefined} value={endDate} onChange={e => setEndDate(e.target.value)} className={inputClass}/></label>
      <label className="flex items-center gap-2 text-sm"><input disabled={!canManage} type="checkbox" checked={active} onChange={e => setActive(e.target.checked)}/>{active ? 'Active' : 'Inactive'}</label>
      {canManage && <button disabled={saving} className="w-fit rounded-lg bg-[#1f3d36] px-4 py-2 text-sm text-white disabled:opacity-50">{saving ? 'Saving…' : 'Save changes'}</button>}
    </form>}
  </main>;
}
