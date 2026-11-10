'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useCurrentUser } from '@/lib/useCurrentUser';
import { getProject, updateProject, type Project } from '@/lib/projectsApi';
import { getTeams, type TeamRecord } from '@/lib/teamsApi';

const inputClass = 'rounded-lg border border-[#d8d6ce] bg-white px-3 py-2 text-sm';

export default function ProjectDetailsPage() {
  const params = useParams<{ id: string }>();
  const projectId = params.id;
  const { user, loading: authLoading } = useCurrentUser();
  const [project, setProject] = useState<Project | null>(null);
  const [teams, setTeams] = useState<TeamRecord[]>([]);
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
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
      const [current, teamPage] = await Promise.all([
        getProject(projectId),
        getTeams({ projectId, page: 0, size: 100 }),
      ]);
      setProject(current);
      setName(current.name);
      setCode(current.code);
      setStartDate(current.startDate);
      setEndDate(current.endDate);
      setActive(current.active);
      setTeams(teamPage.content);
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
    if (endDate < startDate) { setError('End date must be on or after the start date.'); return; }
    setSaving(true);
    try {
      const saved = await updateProject(project.id, {
        name: name.trim(), code: code.trim().toUpperCase(),
        departmentId: project.departmentId || user?.departmentId || 0,
        startDate, endDate, active,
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
  if (user?.role !== 'department_manager') return <main className="p-4">Project management is available to department managers.</main>;

  return <main className="w-full space-y-5 p-3 md:p-4">
    <header className="flex flex-wrap items-end justify-between gap-3">
      <div><Link href="/projects" className="text-sm underline">← Back to projects</Link><p className="mt-3 text-sm text-[#64716c]">{project?.departmentName || user.department || 'Department'}</p><h1 className="text-3xl font-semibold">{project?.name ?? 'Project'}</h1><p className="mt-1 text-sm text-[#64716c]">Project code: {project?.code || '—'}</p></div>
      <span className={`rounded-full px-3 py-1 text-sm ${active ? 'bg-green-50 text-green-800' : 'bg-stone-100 text-stone-700'}`}>{active ? 'Active' : 'Inactive'}</span>
    </header>
    {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}
    {notice && <p role="status" className="rounded-lg bg-green-50 p-3 text-sm text-green-800">{notice}</p>}
    {project && <form onSubmit={save} className="grid gap-4 rounded-xl border bg-white p-5 md:grid-cols-3">
      <h2 className="text-lg font-semibold md:col-span-3">Project details</h2>
      <label className="grid gap-1 text-sm">Project name<input required maxLength={120} value={name} onChange={e => setName(e.target.value)} className={inputClass}/></label>
      <label className="grid gap-1 text-sm">Project code<input required minLength={5} maxLength={5} pattern="[A-Za-z0-9]{5}" value={code} onChange={e => setCode(e.target.value.toUpperCase())} className={inputClass}/></label>
      <label className="grid gap-1 text-sm">Start date<input required type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className={inputClass}/></label>
      <label className="grid gap-1 text-sm">End date<input required type="date" min={startDate || undefined} value={endDate} onChange={e => setEndDate(e.target.value)} className={inputClass}/></label>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={active} onChange={e => setActive(e.target.checked)}/>{active ? 'Active' : 'Inactive'}</label>
      <button disabled={saving} className="w-fit rounded-lg bg-[#1f3d36] px-4 py-2 text-sm text-white disabled:opacity-50">{saving ? 'Saving…' : 'Save changes'}</button>
    </form>}
    <section className="overflow-hidden rounded-xl border bg-white">
      <div className="border-b p-5"><h2 className="text-lg font-semibold">Teams assigned to this project</h2><p className="mt-1 text-sm text-[#64716c]">{teams.length} {teams.length === 1 ? 'team' : 'teams'}</p></div>
      {teams.length === 0 ? <p className="p-5 text-sm text-[#64716c]">No teams are currently assigned to this project.</p> : <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr className="border-b bg-[#f8f8f5] text-[#64716c]"><th className="p-3">Team</th><th className="p-3">Department</th><th className="p-3">Manager</th><th className="p-3">Status</th></tr></thead><tbody>{teams.map(team => <tr key={team.id} className="border-b last:border-0"><td className="p-3 font-medium">{team.name}</td><td className="p-3">{team.department?.name ?? '—'}</td><td className="p-3">{team.manager?.name ?? '—'}</td><td className="p-3">{team.active ? 'Active' : 'Inactive'}</td></tr>)}</tbody></table></div>}
    </section>
  </main>;
}
