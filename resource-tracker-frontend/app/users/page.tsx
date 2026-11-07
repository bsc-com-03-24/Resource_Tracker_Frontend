'use client';

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { useCurrentUser } from '@/lib/useCurrentUser';
import {
  createUser,
  getDepartments,
  getTeams,
  getUsers,
  resendUserSetup,
  setUserActive,
  updateUserRole,
  type CreateUserInput,
  type DepartmentOption,
  type ManagedRole,
  type ManagedUser,
  type TeamOption,
} from '@/lib/usersApi';

const ROLE_OPTIONS: Array<{ value: ManagedRole; label: string }> = [
  { value: 'MEMBER', label: 'Member' },
  { value: 'TEAM_LEAD', label: 'Team Lead' },
  { value: 'DEPARTMENT_MANAGER', label: 'Department Manager' },
  { value: 'MANAGING_DIRECTOR', label: 'Managing Director' },
];

const INITIAL_FORM: CreateUserInput = {
  name: '',
  email: '',
  role: 'MEMBER',
  teamIds: [],
};

function isManagedRole(value: string): value is ManagedRole {
  return ROLE_OPTIONS.some((role) => role.value === value);
}

function roleLabel(role: string): string {
  return (
    ROLE_OPTIONS.find((option) => option.value === role.toUpperCase())?.label ??
    role.replaceAll('_', ' ')
  );
}

export default function UsersPage() {
  const { user, loading: userLoading } = useCurrentUser();
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [departments, setDepartments] = useState<DepartmentOption[]>([]);
  const [teams, setTeams] = useState<TeamOption[]>([]);
  const [form, setForm] = useState<CreateUserInput>(INITIAL_FORM);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [departmentsLoading, setDepartmentsLoading] = useState(true);
  const [teamsLoading, setTeamsLoading] = useState(true);
  const [departmentsError, setDepartmentsError] = useState('');
  const [teamsError, setTeamsError] = useState('');
  const [saving, setSaving] = useState(false);
  const [busyUsers, setBusyUsers] = useState<number[]>([]);
  const [usersLoadError, setUsersLoadError] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const director = user?.role === 'managing_director';
  const currentUserId = user?.id;
  const departmentTeams = useMemo(
    () =>
      form.departmentId === undefined
        ? teams
        : teams.filter((team) => team.departmentId === form.departmentId),
    [form.departmentId, teams]
  );
  const requiresTeam = form.role === 'MEMBER' || form.role === 'TEAM_LEAD';

  const loadData = useCallback(async () => {
    setLoading(true);
    setDepartmentsLoading(true);
    setError('');
    setUsersLoadError('');
    setDepartmentsError('');
    setTeamsError('');
    setTeamsLoading(true);

    const usersRequest = getUsers()
      .then(setUsers)
      .catch((loadError: unknown) => {
        const message =
          loadError instanceof Error
            ? loadError.message
            : 'Unable to load users from the database.';
        setUsersLoadError(message);
      })
      .finally(() => setLoading(false));

    const departmentsRequest = getDepartments()
      .then(setDepartments)
      .catch((loadError: unknown) => {
        setDepartmentsError(
          loadError instanceof Error
            ? loadError.message
            : 'Unable to load departments.'
        );
      })
      .finally(() => setDepartmentsLoading(false));

    const teamsRequest = getTeams()
      .then(setTeams)
      .catch((loadError: unknown) => {
        setTeamsError(
          loadError instanceof Error
            ? loadError.message
            : 'Unable to load teams.'
        );
      });
    const trackedTeamsRequest = teamsRequest.finally(() => setTeamsLoading(false));

    await Promise.all([usersRequest, departmentsRequest, trackedTeamsRequest]);
  }, []);

  useEffect(() => {
    // Load remote user data when the current user's role is known.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (director) void loadData();
    else if (!userLoading && user && !director) setLoading(false);
  }, [director, loadData, user, userLoading]);

  function setBusy(id: number, busy: boolean) {
    setBusyUsers((current) =>
      busy
        ? current.includes(id)
          ? current
          : [...current, id]
        : current.filter((value) => value !== id)
    );
  }

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setNotice('');
    if (requiresTeam && form.teamIds.length === 0) {
      setError('Select at least one team for a Member or Team Lead account.');
      return;
    }
    setSaving(true);
    try {
      const created = await createUser(form);
      setUsers((current) => [...current, created]);
      setForm(INITIAL_FORM);
      setShowForm(false);
      setNotice(
        `Created ${created.fullName}. The API has sent password setup instructions to ${created.email}.`
      );
    } catch (createError) {
      setError(
        createError instanceof Error
          ? createError.message
          : 'Unable to create the user.'
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleRoleChange(id: number, role: ManagedRole) {
    setError('');
    setNotice('');
    setBusy(id, true);
    try {
      const updated = await updateUserRole(id, role);
      setUsers((current) =>
        current.map((item) => (item.id === id ? updated : item))
      );
      setNotice(`Updated ${updated.fullName}'s role.`);
    } catch (updateError) {
      setError(
        updateError instanceof Error
          ? updateError.message
          : 'Unable to update the user role.'
      );
    } finally {
      setBusy(id, false);
    }
  }

  async function handleActiveChange(person: ManagedUser) {
    const active = !person.active;
    const action = active ? 'reactivate' : 'deactivate';
    if (
      !window.confirm(
        `Are you sure you want to ${action} ${person.fullName}?`
      )
    ) {
      return;
    }

    setError('');
    setNotice('');
    setBusy(person.id, true);
    try {
      const updated = await setUserActive(person.id, active);
      setUsers((current) =>
        current.map((item) => (item.id === person.id ? updated : item))
      );
      setNotice(`${updated.fullName} was ${active ? 'reactivated' : 'deactivated'}.`);
    } catch (updateError) {
      setError(
        updateError instanceof Error
          ? updateError.message
          : 'Unable to update the user.'
      );
    } finally {
      setBusy(person.id, false);
    }
  }

  async function handleResendSetup(person: ManagedUser) {
    setError('');
    setNotice('');
    setBusy(person.id, true);
    try {
      await resendUserSetup(person.id);
      setNotice(`Password setup instructions were sent to ${person.email}.`);
    } catch (resendError) {
      setError(
        resendError instanceof Error
          ? resendError.message
          : 'Unable to resend the setup email.'
      );
    } finally {
      setBusy(person.id, false);
    }
  }

  if (userLoading) {
    return <main className="p-6 text-sm text-muted-foreground">Loading account…</main>;
  }
  if (!director) {
    return (
      <main className="mx-auto max-w-3xl p-6">
        <h1 className="text-2xl font-semibold">Access restricted</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Only the Managing Director can manage user accounts.
        </p>
      </main>
    );
  }

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">User management</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Create accounts, change roles, and manage access.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setError('');
            setNotice('');
            setShowForm((open) => !open);
          }}
          className="rounded-lg bg-accent px-4 py-2.5 text-sm font-medium text-accent-foreground"
        >
          {showForm ? 'Cancel' : 'Create user'}
        </button>
      </header>

      {error && (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
          {notice}
        </p>
      )}

      {showForm && (
        <section className="rounded-xl border border-border bg-surface p-5">
          <h2 className="mb-1 text-lg font-semibold">Create a user</h2>
          <p className="mb-5 text-sm text-muted-foreground">
            The API creates the account without a password and emails a single-use setup link. Passwords are never displayed here.
          </p>
          <form onSubmit={handleCreate} className="grid gap-4 md:grid-cols-2">
            <label className="flex flex-col gap-1.5 text-sm font-medium">
              Name
              <input
                required
                maxLength={120}
                value={form.name}
                onChange={(event) =>
                  setForm((current) => ({ ...current, name: event.target.value }))
                }
                className="rounded-lg border border-border bg-surface px-3 py-2.5 font-normal"
              />
            </label>
            <label className="flex flex-col gap-1.5 text-sm font-medium">
              Email
              <input
                required
                type="email"
                autoComplete="email"
                value={form.email}
                onChange={(event) =>
                  setForm((current) => ({ ...current, email: event.target.value }))
                }
                className="rounded-lg border border-border bg-surface px-3 py-2.5 font-normal"
              />
            </label>
            <label className="flex flex-col gap-1.5 text-sm font-medium">
              Role
              <select
                value={form.role}
                onChange={(event) => {
                  const role = event.target.value;
                  if (isManagedRole(role)) {
                    setForm((current) => ({
                      ...current,
                      role,
                    }));
                  }
                }}
                className="rounded-lg border border-border bg-surface px-3 py-2.5 font-normal"
              >
                {ROLE_OPTIONS.map((role) => (
                  <option key={role.value} value={role.value}>
                    {role.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1.5 text-sm font-medium">
              Department
              <select
                value={form.departmentId ?? ''}
                disabled={departmentsLoading || Boolean(departmentsError)}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    departmentId: event.target.value
                      ? Number(event.target.value)
                      : undefined,
                    teamIds: [],
                  }))
                }
                className="rounded-lg border border-border bg-surface px-3 py-2.5 font-normal"
              >
                <option value="">
                  {departmentsLoading
                    ? 'Loading departments…'
                    : departmentsError
                      ? 'Departments unavailable'
                      : 'No department'}
                </option>
                {departments.map((department) => (
                  <option key={department.id} value={department.id}>
                    {department.name}
                  </option>
                ))}
              </select>
            </label>
            {departmentsError && (
              <p role="alert" className="text-sm text-danger md:col-span-2">
                Could not load departments: {departmentsError}
              </p>
            )}
            <fieldset className="md:col-span-2">
              <legend className="mb-2 text-sm font-medium">
                Teams{requiresTeam ? ' (required for this role)' : ' (optional)'}
              </legend>
              {teamsLoading ? (
                <p className="text-sm text-muted-foreground">Loading teams…</p>
              ) : teamsError ? (
                <p className="text-sm text-danger" role="alert">
                  Teams are unavailable, so team assignments cannot be selected.
                </p>
              ) : departmentTeams.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  {form.departmentId === undefined
                    ? 'No active teams are available.'
                    : 'No active teams are available in this department.'}
                </p>
              ) : (
                <div className="flex flex-wrap gap-3">
                  {departmentTeams.map((team) => (
                    <label key={team.id} className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={form.teamIds.includes(team.id)}
                        onChange={(event) =>
                          setForm((current) => ({
                            ...current,
                            teamIds: event.target.checked
                              ? [...current.teamIds, team.id]
                              : current.teamIds.filter((id) => id !== team.id),
                          }))
                        }
                      />
                      {team.name}
                    </label>
                  ))}
                </div>
              )}
            </fieldset>
            <div className="md:col-span-2">
              {teamsError && (
                <p role="alert" className="mb-3 text-sm text-danger">
                  Could not load teams: {teamsError}
                </p>
              )}
              <button
                type="submit"
                disabled={
                  saving ||
                  departmentsLoading ||
                  Boolean(departmentsError) ||
                  teamsLoading ||
                  (requiresTeam &&
                    (Boolean(teamsError) || departmentTeams.length === 0))
                }
                className="rounded-lg bg-accent px-4 py-2.5 text-sm font-medium text-accent-foreground disabled:opacity-60"
              >
                {saving ? 'Creating…' : 'Create account'}
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="overflow-hidden rounded-xl border border-border bg-surface">
        <div className="border-b border-border px-5 py-4">
          <h2 className="font-semibold">All users</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Account identifiers, role, assignments, and password setup status.
          </p>
        </div>
        {loading ? (
          <p className="p-5 text-sm text-muted-foreground">Loading users…</p>
        ) : usersLoadError ? (
          <p role="alert" className="p-5 text-sm text-danger">
            Could not load users: {usersLoadError}
          </p>
        ) : users.length === 0 ? (
          <p className="p-5 text-sm text-muted-foreground">No users found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1100px] text-left text-sm">
              <thead className="bg-surface-variant text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">ID / Name</th>
                  <th className="px-4 py-3">Username</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Department</th>
                  <th className="px-4 py-3">Teams / projects</th>
                  <th className="px-4 py-3">Account / setup</th>
                  <th className="px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {users.map((person) => {
                  const personTeams = teams.filter(
                    (team) =>
                      person.teamIds.includes(team.id) ||
                      person.teamNames.some(
                        (name) => name.toLowerCase() === team.name.toLowerCase()
                      )
                  );
                  const projectNames = Array.from(
                    new Set(personTeams.flatMap((team) => team.projects))
                  );
                  const busy = busyUsers.includes(person.id);
                  const isSelf = person.id === currentUserId;
                  return (
                    <tr key={person.id} className="align-top">
                      <td className="px-4 py-3">
                        <span className="block text-xs text-muted-foreground">#{person.id}</span>
                        <span className="font-medium">{person.fullName}</span>
                      </td>
                      <td className="px-4 py-3">{person.username}</td>
                      <td className="px-4 py-3">{person.email}</td>
                      <td className="px-4 py-3">
                        <label className="sr-only" htmlFor={`role-${person.id}`}>
                          Role for {person.fullName}
                        </label>
                        <select
                          id={`role-${person.id}`}
                          value={person.role.toUpperCase()}
                          disabled={busy || isSelf}
                          onChange={(event) => {
                            const role = event.target.value;
                            if (isManagedRole(role)) {
                              void handleRoleChange(person.id, role);
                            }
                          }}
                          className="max-w-52 rounded-md border border-border bg-surface px-2 py-1.5"
                        >
                          {!ROLE_OPTIONS.some(
                            (option) => option.value === person.role.toUpperCase()
                          ) && (
                            <option value={person.role.toUpperCase()}>
                              {roleLabel(person.role)} (not assignable)
                            </option>
                          )}
                          {ROLE_OPTIONS.map((role) => (
                            <option key={role.value} value={role.value}>
                              {role.label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-3">{person.department?.name ?? '—'}</td>
                      <td className="px-4 py-3">
                        <span className="block">
                          {person.teamNames.length
                            ? person.teamNames.join(', ')
                            : personTeams.map((team) => team.name).join(', ') || '—'}
                        </span>
                        <span className="mt-1 block text-xs text-muted-foreground">
                          Projects: {projectNames.join(', ') || '—'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span>{person.active ? 'Active' : 'Inactive'}</span>
                        <span className="mt-1 block text-xs text-muted-foreground">
                          {person.passwordSet ? 'Password set' : 'Setup pending'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-col items-start gap-2">
                          {!person.passwordSet && person.active && (
                            <button
                              type="button"
                              disabled={busy || isSelf}
                              onClick={() => handleResendSetup(person)}
                              className="text-left text-xs font-medium text-accent underline disabled:opacity-50"
                            >
                              Resend setup email
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleActiveChange(person)}
                            className="text-left text-xs font-medium text-danger underline disabled:opacity-50"
                          >
                            {person.active ? 'Deactivate user' : 'Reactivate user'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
