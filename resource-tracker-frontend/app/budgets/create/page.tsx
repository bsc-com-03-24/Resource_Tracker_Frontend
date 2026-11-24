'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { getAllDepartments, type DepartmentRecord } from '@/app/api/departmentsApi';
import { createBudget, type BudgetPeriodType } from '@/app/api/budgetsApi';
import { useCurrentUser } from '@/lib/useCurrentUser';

const inputClass = 'rounded-lg border border-[#d8d6ce] bg-white px-3 py-2 text-sm';

export default function CreateBudgetPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useCurrentUser();
  const [departments, setDepartments] = useState<DepartmentRecord[]>([]);
  const [departmentId, setDepartmentId] = useState('');
  const [periodType, setPeriodType] = useState<BudgetPeriodType>('MONTHLY');
  const [periodStart, setPeriodStart] = useState('');
  const [periodEnd, setPeriodEnd] = useState('');
  const [amount, setAmount] = useState('');
  const [active, setActive] = useState(true);
  const [loadingDepartments, setLoadingDepartments] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const redirectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isDirector = user?.role === 'managing_director';

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => {
    if (!isDirector) return;
    let cancelled = false;
    setLoadingDepartments(true);
    getAllDepartments()
      .then((result) => {
        if (!cancelled) setDepartments(result.filter((department) => department.status.toUpperCase() === 'ACTIVE'));
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Unable to load departments.');
      })
      .finally(() => {
        if (!cancelled) setLoadingDepartments(false);
      });
    return () => { cancelled = true; };
  }, [isDirector]);

  useEffect(() => () => {
    if (redirectTimer.current) clearTimeout(redirectTimer.current);
  }, []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError('');
    setSuccess('');
    if (!departmentId) {
      setError('Select a department before creating the budget.');
      return;
    }
    if (!periodStart || !periodEnd || periodEnd < periodStart) {
      setError('Enter a valid period end date on or after the start date.');
      return;
    }
    const budgetAmount = Number(amount);
    if (!Number.isFinite(budgetAmount) || budgetAmount <= 0) {
      setError('Enter a budget amount greater than zero.');
      return;
    }

    setSaving(true);
    try {
      await createBudget({
        departmentId: Number(departmentId),
        periodType,
        periodStart,
        periodEnd,
        amount: budgetAmount,
        active,
      });
      setSuccess('Budget created successfully. Returning to the budget summary…');
      redirectTimer.current = setTimeout(() => router.replace('/budgets?created=1'), 1000);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to create the budget.');
      setSaving(false);
    }
  }

  if (authLoading) return <main className="p-4">Checking access…</main>;
  if (!isDirector) return <main className="p-4"><h1 className="text-2xl font-semibold">Access restricted</h1><p className="mt-3">Only managing directors can create budgets.</p></main>;

  return <main className="w-full space-y-4 p-3 md:space-y-5 md:p-4">
    <header><p className="text-sm text-[#64716c]">Budgets</p><h1 className="text-3xl font-semibold">Create budget</h1><p className="mt-1 text-sm text-[#64716c]">Assign a department budget for a monthly, quarterly, or annual period.</p></header>
    {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
    {success && <p role="status" className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800">{success}</p>}
    <form onSubmit={submit} className="grid gap-4 rounded-xl border bg-white p-5 md:grid-cols-2">
      <label className="grid gap-1 text-sm">Department
        <select required value={departmentId} onChange={(event) => setDepartmentId(event.target.value)} className={inputClass} disabled={loadingDepartments || saving}>
          <option value="">{loadingDepartments ? 'Loading departments…' : 'Select a department'}</option>
          {departments.map((department) => <option key={department.id} value={department.id}>{department.name}</option>)}
        </select>
      </label>
      <label className="grid gap-1 text-sm">Period type
        <select value={periodType} onChange={(event) => setPeriodType(event.target.value as BudgetPeriodType)} className={inputClass} disabled={saving}>
          <option value="MONTHLY">Monthly</option><option value="QUARTERLY">Quarterly</option><option value="ANNUAL">Annual</option>
        </select>
      </label>
      <label className="grid gap-1 text-sm">Period start
        <input required type="date" value={periodStart} onChange={(event) => setPeriodStart(event.target.value)} className={inputClass} disabled={saving} />
      </label>
      <label className="grid gap-1 text-sm">Period end
        <input required type="date" min={periodStart || undefined} value={periodEnd} onChange={(event) => setPeriodEnd(event.target.value)} className={inputClass} disabled={saving} />
      </label>
      <label className="grid gap-1 text-sm">Budget amount (MWK)
        <input required type="number" min="0.01" step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} className={inputClass} disabled={saving} />
      </label>
      <label className="flex items-center gap-2 self-end pb-2 text-sm">
        <input type="checkbox" checked={active} onChange={(event) => setActive(event.target.checked)} disabled={saving} />
        Budget is active
      </label>
      <div className="flex flex-wrap gap-2 md:col-span-2">
        <button type="submit" disabled={saving || loadingDepartments || departments.length === 0} className="rounded-lg bg-[#1f3d36] px-4 py-2.5 text-sm font-medium text-white disabled:opacity-50">{saving ? 'Creating…' : 'Create budget'}</button>
        <button type="button" onClick={() => router.push('/budgets')} disabled={saving} className="rounded-lg border px-4 py-2.5 text-sm disabled:opacity-50">Cancel</button>
      </div>
    </form>
  </main>;
}
