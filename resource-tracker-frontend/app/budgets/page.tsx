'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getAllDepartments, type DepartmentRecord } from '@/app/api/departmentsApi';
import { getTeams, type TeamRecord } from '@/app/api/teamsApi';
import { getProjects, type Project } from '@/lib/projectsApi';
import { getBudgets, type BudgetRecord } from '@/app/api/budgetsApi';
import { useCurrentUser } from '@/lib/useCurrentUser';

const PAGE_SIZE = 100;

function formatMoney(value: number) {
  return `MWK ${value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

async function getAllTeams(departmentId: number): Promise<TeamRecord[]> {
  const first = await getTeams({ page: 0, size: PAGE_SIZE, departmentId });
  const rest = first.totalPages > 1
    ? await Promise.all(Array.from({ length: first.totalPages - 1 }, (_, index) =>
        getTeams({ page: index + 1, size: PAGE_SIZE, departmentId }),
      ))
    : [];
  return [...first.content, ...rest.flatMap((page) => page.content)];
}

async function getAllProjects(departmentId: number): Promise<Project[]> {
  const first = await getProjects({ page: 0, size: PAGE_SIZE, departmentId });
  const rest = first.totalPages > 1
    ? await Promise.all(Array.from({ length: first.totalPages - 1 }, (_, index) =>
        getProjects({ page: index + 1, size: PAGE_SIZE, departmentId }),
      ))
    : [];
  return [...first.content, ...rest.flatMap((page) => page.content)];
}

export default function BudgetsPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useCurrentUser();
  const [budgets, setBudgets] = useState<BudgetRecord[]>([]);
  const [departments, setDepartments] = useState<DepartmentRecord[]>([]);
  const [teams, setTeams] = useState<TeamRecord[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(false);
  const [teamProjectsLoading, setTeamProjectsLoading] = useState(false);
  const [error, setError] = useState('');
  const [teamProjectsError, setTeamProjectsError] = useState('');
  const [notice, setNotice] = useState('');
  const isDirector = user?.role === 'managing_director';
  const isDepartmentManager = user?.role === 'department_manager';
  const canView = isDirector || isDepartmentManager;

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('created') === '1') {
      setNotice('Budget created successfully.');
    }
  }, []);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => {
    if (!user || !canView) return;
    let cancelled = false;

    const loadBudgets = async () => {
      setLoading(true);
      setError('');
      try {
        if (isDepartmentManager && !user.departmentId) {
          throw new Error('Your authenticated profile does not include a department ID.');
        }
        const [result, departmentList] = await Promise.all([
          getBudgets(isDepartmentManager ? user.departmentId : undefined),
          isDirector ? getAllDepartments() : Promise.resolve([]),
        ]);
        if (cancelled) return;
        setBudgets(result);
        setDepartments(departmentList);
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Unable to load budgets.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void loadBudgets();
    return () => { cancelled = true; };
  }, [user, canView, isDirector, isDepartmentManager]);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => {
    if (!isDepartmentManager || !user?.departmentId) return;
    let cancelled = false;
    const departmentId = user.departmentId;

    const loadTeamProjects = async () => {
      setTeamProjectsLoading(true);
      setTeamProjectsError('');
      try {
        const [teamList, projectList] = await Promise.all([
          getAllTeams(departmentId),
          getAllProjects(departmentId),
        ]);
        if (cancelled) return;
        setTeams(teamList);
        setProjects(projectList);
      } catch (e) {
        if (!cancelled) {
          setTeamProjectsError(e instanceof Error ? e.message : 'Unable to load department teams and projects.');
        }
      } finally {
        if (!cancelled) setTeamProjectsLoading(false);
      }
    };

    void loadTeamProjects();
    return () => { cancelled = true; };
  }, [isDepartmentManager, user?.departmentId]);

  const departmentNames = useMemo(
    () => new Map(departments.map((department) => [department.id, department.name])),
    [departments],
  );
  const currentBudgets = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    return budgets.filter((budget) =>
      budget.active && budget.periodStart <= today && budget.periodEnd >= today,
    );
  }, [budgets]);
  const currentTotals = useMemo(() => currentBudgets.reduce(
    (totals, budget) => ({
      amount: totals.amount + budget.amount,
      committed: totals.committed + budget.committedAmount,
      remaining: totals.remaining + budget.remaining,
    }),
    { amount: 0, committed: 0, remaining: 0 },
  ), [currentBudgets]);
  const projectTeamRows = projects.map((project) => {
    const assignedTeams = teams.filter((team) =>
      team.projects.some((teamProject) => teamProject.id === project.id),
    );
    return {
      id: `project-${project.id}`,
      projectName: project.name,
      teamNames: assignedTeams.map((team) => team.name).join(', ') || 'Unassigned',
      managers: assignedTeams.map((team) => team.manager?.name).filter(Boolean).join(', ') || '—',
    };
  });
  projectTeamRows.push(...teams
    .filter((team) => team.projects.length === 0)
    .map((team) => ({
      id: `team-${team.id}`,
      projectName: 'No projects assigned',
      teamNames: team.name,
      managers: team.manager?.name ?? '—',
    })));

  if (authLoading) return <main className="p-4">Checking access…</main>;
  if (!canView) return <main className="p-4"><h1 className="text-2xl font-semibold">Access restricted</h1><p className="mt-3">Budget access is available only to managing directors and department managers.</p></main>;

  return <main className="w-full space-y-4 p-3 md:space-y-5 md:p-4">
    <header className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <p className="text-sm text-[#64716c]">{isDepartmentManager ? user?.department ?? 'Department' : 'Organization'}</p>
        <h1 className="text-3xl font-semibold">Budgets</h1>
        <p className="mt-1 text-sm text-[#64716c]">{isDirector ? 'Manage department budgets and review expenditure.' : 'Your department’s budget, commitments, and project teams.'}</p>
      </div>
      {isDirector && <button type="button" onClick={() => router.push('/budgets/create')} className="rounded-lg bg-[#1f3d36] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#17312b]">Create budget</button>}
    </header>

    {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
    {notice && <p role="status" className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800">{notice}</p>}

    {!loading && !error && <section aria-label="Current budget summary" className="grid gap-3 sm:grid-cols-3">
      <article className="rounded-xl border bg-white p-4"><p className="text-sm text-[#64716c]">Current budget</p><p className="mt-1 text-xl font-semibold">{formatMoney(currentTotals.amount)}</p></article>
      <article className="rounded-xl border bg-white p-4"><p className="text-sm text-[#64716c]">Expenditure / committed</p><p className="mt-1 text-xl font-semibold">{formatMoney(currentTotals.committed)}</p></article>
      <article className="rounded-xl border bg-white p-4"><p className="text-sm text-[#64716c]">Remaining cash</p><p className="mt-1 text-xl font-semibold">{formatMoney(currentTotals.remaining)}</p></article>
    </section>}

    <section className="overflow-hidden rounded-xl border bg-white">
      <div className="border-b p-4"><h2 className="font-semibold">{isDirector ? 'Department budget summary' : 'Your department budgets'}</h2><p className="mt-1 text-xs text-[#64716c]">Expenditure reflects the committed amount reported by the budget service.</p></div>
      {loading ? <p className="p-5">Loading budgets…</p> : budgets.length === 0 ? <p className="p-5 text-sm text-[#64716c]">No budgets found.</p> : <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead><tr className="border-b bg-[#f8f8f5] text-[#64716c]"><th className="p-3">Department</th><th className="p-3">Period</th><th className="p-3">Allocated</th><th className="p-3">Expenditure / committed</th><th className="p-3">Remaining</th><th className="p-3">Status</th></tr></thead>
          <tbody>{budgets.map((budget) => <tr key={budget.id} className="border-b last:border-0">
            <td className="p-3 font-medium">{isDepartmentManager ? user?.department ?? 'Your department' : departmentNames.get(budget.departmentId) ?? `Department #${budget.departmentId}`}</td>
            <td className="p-3">{budget.periodType} · {budget.periodStart} – {budget.periodEnd}</td>
            <td className="p-3">{formatMoney(budget.amount)}</td>
            <td className="p-3">{formatMoney(budget.committedAmount)}</td>
            <td className="p-3">{formatMoney(budget.remaining)}</td>
            <td className="p-3"><span className={budget.active ? 'text-green-700' : 'text-[#64716c]'}>{budget.active ? 'Active' : 'Inactive'}</span></td>
          </tr>)}</tbody>
        </table>
      </div>}
    </section>

    {isDepartmentManager && <section className="overflow-hidden rounded-xl border bg-white">
      <div className="border-b p-4">
        <h2 className="font-semibold">Project and team summary</h2>
        <p className="mt-1 text-xs text-[#64716c]">Project-level cash allocations are not provided by the current budget API; amounts below remain department-wide.</p>
      </div>
      {teamProjectsError && <p role="alert" className="m-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{teamProjectsError}</p>}
      {teamProjectsLoading ? <p className="p-5">Loading department teams and projects…</p> : teamProjectsError ? null : teams.length === 0 && projects.length === 0 ? <p className="p-5 text-sm text-[#64716c]">No teams or projects found for your department.</p> : <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead><tr className="border-b bg-[#f8f8f5] text-[#64716c]"><th className="p-3">Project</th><th className="p-3">Team(s)</th><th className="p-3">Team manager(s)</th><th className="p-3">Project allocation</th><th className="p-3">Expenditure</th></tr></thead>
          <tbody>{projectTeamRows.map((row) => <tr key={row.id} className="border-b last:border-0">
            <td className="p-3 font-medium">{row.projectName}</td>
            <td className="p-3">{row.teamNames}</td>
            <td className="p-3">{row.managers}</td>
            <td className="p-3 text-[#64716c]">Not reported</td>
            <td className="p-3 text-[#64716c]">Included in department total</td>
          </tr>)}</tbody>
        </table>
      </div>}
    </section>}
  </main>;
}
