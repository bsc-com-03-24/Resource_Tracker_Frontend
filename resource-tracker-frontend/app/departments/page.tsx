'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useCurrentUser } from '@/lib/useCurrentUser';
import { createDepartment, getDepartment, getDepartments, type DepartmentRecord, type DepartmentFilters } from '@/lib/departmentsApi';

export default function DepartmentsPage() {
  const { user, l oading: authLoading } = useCurrentUser();
  const [items, setItems] = useState<DepartmentRecord[]>([]);
  const [filters, setFilters] = useState<DepartmentFilters>({ page: 0, size: 20, sort: 'name', direction: 'asc' });
  const [search, setSearch] = useState('');
  const [active, setActive] = useState('');
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<DepartmentRecord | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const admin = user?.role === 'admin';
  const load = useCallback(async () => {
    setLoading(true); setError('');
    try { const page = await getDepartments(filters); setItems(page.content); setTotal(page.totalElements); setPages(page.totalPages); }
    catch (e) { setError(e instanceof Error ? e.message : 'Unable to load departments.'); }
    finally { setLoading(false); }
  }, [filters]);
  // Fetch when the authenticated role or listing filters change.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { if (admin) void load(); }, [admin, load]);
  async function submit(e: FormEvent) {
    e.preventDefault(); setSaving(true); setError('');
    try { await createDepartment({ name, description }); setName(''); setDescription(''); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : 'Unable to create department.'); }
    finally { setSaving(false); }
  }
  async function showDetails(id: number) {
    setError('');
    try { setSelected(await getDepartment(id)); }
    catch (e) { setError(e instanceof Error ? e.message : 'Unable to load department details.'); }
  }
  if (authLoading) return <main className="p-6">Checking access…</main>;
  if (!admin) return <main className="mx-auto max-w-3xl p-6"><h1 className="text-2xl font-semibold">Access restricted</h1><p className="mt-2">Only ADMIN users can access departments.</p></main>;
  return <main className="mx-auto max-w-7xl space-y-6 p-6">
    <header><h1 className="text-2xl font-semibold">Departments</h1><p className="mt-1 text-sm text-muted-foreground">Browse departments and create new departments.</p></header>
    {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
    <form onSubmit={submit} className="grid gap-3 rounded-xl border border-border bg-surface p-4 md:grid-cols-3">
      <h2 className="text-lg font-semibold md:col-span-3">Create department</h2>
      <label className="grid gap-1 text-sm">Name<input required maxLength={120} value={name} onChange={e => setName(e.target.value)} className="rounded border p-2" /></label>
      <label className="grid gap-1 text-sm">Description<textarea value={description} onChange={e => setDescription(e.target.value)} className="rounded border p-2" /></label>
      <button disabled={saving} className="self-end rounded bg-accent px-4 py-2 text-accent-foreground disabled:opacity-50">{saving ? 'Creating…' : 'Create department'}</button>
    </form>
    <section className="rounded-xl border border-border bg-surface">
      <div className="flex flex-wrap items-end gap-3 border-b p-4">
        <label className="grid gap-1 text-xs">Search<input value={search} onChange={e => setSearch(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); setFilters(f => ({ ...f, page: 0, search: search.trim() || undefined })); } }} className="rounded border px-3 py-2 text-sm" /></label>
        <button onClick={() => setFilters(f => ({ ...f, page: 0, search: search.trim() || undefined }))} className="rounded border px-3 py-2 text-sm">Search</button>
        <label className="grid gap-1 text-xs">Status<select value={active} onChange={e => { setActive(e.target.value); setFilters(f => ({ ...f, page: 0, active: e.target.value === '' ? undefined : e.target.value === 'true' })); }} className="rounded border px-3 py-2 text-sm"><option value="">All statuses</option><option value="true">Active</option><option value="false">Inactive</option></select></label>
        <label className="grid gap-1 text-xs">Sort<select value={`${filters.sort}:${filters.direction}`} onChange={e => { const [sort, direction] = e.target.value.split(':') as ['id'|'name'|'status','asc'|'desc']; setFilters(f => ({ ...f, page: 0, sort, direction })); }} className="rounded border px-3 py-2 text-sm">{(['name','id','status'] as const).flatMap(s => ['asc','desc'].map(d => <option key={`${s}:${d}`} value={`${s}:${d}`}>{s} ({d})</option>))}</select></label>
        <span className="ml-auto text-sm">{total} departments</span>
      </div>
      {loading ? <p className="p-5">Loading departments…</p> : items.length === 0 ? <p className="p-5">No departments found.</p> : <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr className="border-b"><th className="p-3">Name</th><th className="p-3">Description</th><th className="p-3">Manager</th><th className="p-3">Status</th><th className="p-3">Details</th></tr></thead><tbody>{items.map(d => <tr key={d.id} className="border-b"><td className="p-3">{d.name}</td><td className="p-3">{d.description || '—'}</td><td className="p-3">{d.manager?.name ?? '—'}</td><td className="p-3">{d.status}</td><td className="p-3"><button onClick={() => void showDetails(d.id)} className="underline">View</button></td></tr>)}</tbody></table></div>}
      <footer className="flex items-center justify-between border-t p-3 text-sm"><span>Page {(filters.page ?? 0) + 1} of {Math.max(1, pages)}</span><div className="flex gap-2"><button disabled={loading || (filters.page ?? 0) <= 0} onClick={() => setFilters(f => ({ ...f, page: (f.page ?? 0) - 1 }))} className="rounded border px-3 py-1 disabled:opacity-40">Previous</button><button disabled={loading || (filters.page ?? 0) >= pages - 1} onClick={() => setFilters(f => ({ ...f, page: (f.page ?? 0) + 1 }))} className="rounded border px-3 py-1 disabled:opacity-40">Next</button></div></footer>
    </section>
    {selected && <section className="rounded-xl border border-border bg-surface p-4"><div className="flex justify-between"><h2 className="text-lg font-semibold">{selected.name}</h2><button onClick={() => setSelected(null)} aria-label="Close details">Close</button></div><dl className="mt-3 grid gap-2 text-sm"><div>ID: {selected.id}</div><div>Description: {selected.description || '—'}</div><div>Status: {selected.status}</div><div>Manager: {selected.manager?.name ?? '—'}</div></dl></section>}
  </main>;
}
