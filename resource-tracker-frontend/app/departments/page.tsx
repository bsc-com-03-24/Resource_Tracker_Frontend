"use client";

import { useState, type FormEvent } from "react";
import { useCurrentUser } from "../../lib/useCurrentUser";
import { assignUserToDepartment, createDepartment, deleteDepartment, getAssignableUsers, getDepartmentUsers, getDepartments, removeUserFromDepartment, updateDepartment } from "../../lib/departmentsApi";
import { getTeams } from "../../lib/teamsApi";
import { users } from "../../lib/mock-data";
import type { Department } from "../../lib/types";

export default function DepartmentsPage() {
  const { user } = useCurrentUser();
  const [departments, setDepartments] = useState<Department[]>(() => getDepartments());
  const [departmentId, setDepartmentId] = useState("");
  const [name, setName] = useState("");
  const [managerId, setManagerId] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selected, setSelected] = useState<Record<string, string>>({});
  const [confirm, setConfirm] = useState<{ kind: "delete" | "remove"; departmentId: string; userId?: string } | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const managers = users.filter((u) => u.role === "department_manager");

  function refresh() { setDepartments(getDepartments()); }
  function reset() { setDepartmentId(""); setName(""); setManagerId(""); setEditingId(null); }
  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setSuccess("");
    try {
      if (editingId) updateDepartment(editingId, { name, managerId });
      else createDepartment({ id: departmentId.trim(), name, managerId });
      setSuccess(editingId ? "Department updated." : "Department created.");
      reset(); refresh();
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to save department."); }
  }
  function edit(d: Department) { setEditingId(d.id); setDepartmentId(d.id); setName(d.name); setManagerId(d.managerId); }
  function runConfirm() {
    if (!confirm) return;
    try {
      if (confirm.kind === "delete") deleteDepartment(confirm.departmentId);
      else if (confirm.userId) removeUserFromDepartment(confirm.departmentId, confirm.userId);
      setSuccess(confirm.kind === "delete" ? "Department deleted." : "Person removed from department.");
      setError(""); setConfirm(null); refresh();
    } catch (e) { setError(e instanceof Error ? e.message : "Action failed."); setConfirm(null); }
  }
  function assign(departmentId: string) {
    try { const id = selected[departmentId]; if (!id) throw new Error("Select a person first."); const person = assignUserToDepartment(departmentId, id); setSuccess(`${person.name} assigned successfully.`); setSelected((old) => ({ ...old, [departmentId]: "" })); setError(""); refresh(); }
    catch (e) { setError(e instanceof Error ? e.message : "Unable to assign person."); }
  }

  if (!user) return <main className="p-6">Loading departments...</main>;

  return <main className="min-h-screen bg-gray-50 p-5 md:p-8"><div className="mx-auto max-w-7xl">
    <header className="mb-7"><p className="text-sm font-medium text-gray-700">RESOURCE TRACKER</p><h1 className="mt-2 text-3xl font-bold">Department Management</h1><p className="mt-2 text-gray-600">Create departments, manage managers, and assign people.</p></header>
    {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}{success && <p role="status" className="mb-4 rounded-lg bg-green-50 p-3 text-sm text-green-700">{success}</p>}
    <section className="mb-8 rounded-xl border bg-white p-6"><h2 className="mb-4 text-xl font-semibold">{editingId ? "Edit department" : "Create department"}</h2><form onSubmit={save} className="grid gap-4 md:grid-cols-4"><label className="text-sm font-medium">Department ID<input required disabled={!!editingId} maxLength={40} value={departmentId} onChange={(e) => setDepartmentId(e.target.value)} placeholder="e.g. DEPT-001" className="mt-1 w-full rounded-lg border p-2.5 disabled:bg-gray-100" /></label><label className="text-sm font-medium">Department name<input required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} className="mt-1 w-full rounded-lg border p-2.5" /></label><label className="text-sm font-medium">Department manager<select required value={managerId} onChange={(e) => setManagerId(e.target.value)} className="mt-1 w-full rounded-lg border bg-white p-2.5"><option value="">Select a manager</option>{managers.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select></label><div className="flex items-end gap-2"><button className="rounded-lg bg-gray-800 px-5 py-2.5 text-white hover:bg-gray-700">{editingId ? "Save changes" : "Create department"}</button>{editingId && <button type="button" onClick={reset} className="rounded-lg border px-4 py-2.5">Cancel</button>}</div></form></section>
    <section><h2 className="mb-4 text-xl font-semibold">All Departments ({departments.length})</h2><div className="grid gap-6 lg:grid-cols-2">{departments.map((d) => { const people = getDepartmentUsers(d.id); const available = getAssignableUsers(d.id); const manager = users.find((u) => u.id === d.managerId); const teamCount = getTeams(d.id).length; return <article key={d.id} className="rounded-xl border bg-white p-6 shadow-sm"><div className="flex flex-wrap justify-between gap-3"><div><h3 className="text-xl font-semibold">{d.name}</h3><p className="mt-1 text-sm text-gray-500">{d.id}</p></div><div className="flex gap-2"><button onClick={() => edit(d)} className="rounded-lg border px-3 py-2 text-sm">Edit</button><button onClick={() => setConfirm({ kind: "delete", departmentId: d.id })} className="rounded-lg border border-red-200 px-3 py-2 text-sm text-red-700">Delete</button></div></div><div className="mt-4 rounded-lg bg-gray-50 p-4"><p className="text-xs uppercase text-gray-500">Department manager</p><p className="mt-1 font-medium">{manager?.name ?? "No manager assigned"}</p><p className="text-sm text-gray-500">{manager?.email}</p></div><div className="mt-4 grid grid-cols-2 gap-3"><div className="rounded-lg border p-3"><p className="text-sm text-gray-500">People</p><p className="text-2xl font-bold">{people.length}</p></div><div className="rounded-lg border p-3"><p className="text-sm text-gray-500">Teams</p><p className="text-2xl font-bold">{teamCount}</p></div></div><div className="mt-5"><h4 className="font-semibold">Assign people</h4><div className="mt-2 flex gap-2"><select aria-label={`Select person for ${d.name}`} value={selected[d.id] ?? ""} onChange={(e) => setSelected((old) => ({ ...old, [d.id]: e.target.value }))} className="min-w-0 flex-1 rounded-lg border bg-white p-2.5"><option value="">Select a person</option>{available.map((p) => <option key={p.id} value={p.id}>{p.name} — {p.title}</option>)}</select><button disabled={!selected[d.id]} onClick={() => assign(d.id)} className="rounded-lg bg-gray-800 px-4 py-2 text-white hover:bg-gray-700 disabled:bg-gray-300">Assign</button></div>{available.length === 0 && <p className="mt-2 text-xs text-gray-500">No eligible people available.</p>}</div><div className="mt-5"><h4 className="font-semibold">Department members</h4>{people.length === 0 ? <p className="mt-2 text-sm text-gray-500">No people assigned.</p> : <ul className="mt-2 divide-y">{people.map((p) => <li key={p.id} className="flex items-center justify-between gap-3 py-3"><div><p className="font-medium">{p.name}</p><p className="text-sm text-gray-500">{p.title}</p></div>{d.managerId !== p.id && <button onClick={() => setConfirm({ kind: "remove", departmentId: d.id, userId: p.id })} className="text-sm text-red-700">Remove</button>}</li>)}</ul>}</div></article>; })}</div></section>
    {confirm && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true"><div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl"><h2 className="text-lg font-bold">Confirm action</h2><p className="mt-2 text-sm text-gray-600">{confirm.kind === "delete" ? "Delete this department? It must have no teams or assigned people." : `Remove ${users.find((u) => u.id === confirm.userId)?.name ?? "this person"} from this department?`}</p><div className="mt-5 flex justify-end gap-2"><button onClick={() => setConfirm(null)} className="rounded-lg border px-4 py-2">Cancel</button><button onClick={runConfirm} className="rounded-lg bg-red-700 px-4 py-2 text-white">Confirm</button></div></div></div>}
  </div></main>;
}
