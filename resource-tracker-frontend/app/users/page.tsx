'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useCurrentUser } from '@/lib/useCurrentUser';
import {
  createUser,
  getDepartments,
  getTeams,
  getUsers,
  resendUserSetup,
  setUserActive,
  updateUser,
  updateUserRole,
  type CreatableRole,
  type CreateUserInput,
  type DepartmentOption,
  type ManagedRole,
  type ManagedUser,
  type TeamOption,
  UserApiError,
} from '../../lib/usersApi';
import type { UsersFilters } from '../../types/users';
import PageSkeleton from '@/components/ui/PageSkeleton';

const ROLE_OPTIONS: Array<{ value: ManagedRole; label: string }> = [
  { value: 'TEAM_LEAD', label: 'Team Lead' },
  { value: 'DEPARTMENT_MANAGER', label: 'Department Manager' },
  { value: 'MANAGING_DIRECTOR', label: 'Managing Director' },
];

const CREATE_ROLE_OPTIONS: Array<{ value: CreatableRole; label: string }> = [
  { value: 'MEMBER', label: 'Member' },
  ...ROLE_OPTIONS,
];

const INITIAL_FORM: CreateUserInput = {
  username: '',
  email: '',
  firstName: '',
  middleName: '',
  lastName: '',
  position: '',
  phone: '',
  address: '',
  title: '',
  role: 'TEAM_LEAD',
  teamIds: [],
};

const USER_SORT_OPTIONS: Array<{ value: NonNullable<UsersFilters['sort']>; label: string }> = [
  { value: 'username', label: 'Username' },
  { value: 'email', label: 'Email' },
  { value: 'fullName', label: 'Full name' },
  { value: 'role', label: 'Role' },
  { value: 'department', label: 'Department' },
  { value: 'active', label: 'Account status' },
];

function userActionError(error: unknown, action: string): string {
  if (!(error instanceof UserApiError)) {
    return error instanceof Error ? error.message : `Unable to ${action}.`;
  }

  const genericMessage = `The API request failed (${error.status}).`;
  const genericHttpMessages = ['bad request', 'unauthorized', 'forbidden', 'not found', 'conflict'];
  if (
    error.message !== genericMessage &&
    !genericHttpMessages.includes(error.message.trim().toLowerCase())
  ) return error.message;

  switch (error.status) {
    case 400:
      return 'Check the user details and selected role or assignments, then try again.';
    case 401:
      return 'Your session has expired. Sign in again to continue.';
    case 403:
      return 'Your account is not permitted to perform this action.';
    case 404:
      return 'This user no longer exists. Refresh the list and try again.';
    case 409:
      if (action === 'create this account') {
        return 'That username or email is already in use.';
      }
      if (action === 'resend password setup instructions') {
        return 'A setup link cannot be resent for an inactive account or an account whose password is already set.';
      }
      if (action === 'deactivate this account') {
        return 'This account cannot be deactivated because doing so would violate an account rule, such as keeping an active ADMIN.';
      }
      return 'This change conflicts with an account rule, such as keeping an active ADMIN.';
    default:
      return error.message;
  }
}

function isManagedRole(value: string): value is ManagedRole {
  return ROLE_OPTIONS.some((role) => role.value === value);
}

function isCreatableRole(value: string): value is CreatableRole {
  return CREATE_ROLE_OPTIONS.some((role) => role.value === value);
}

function roleLabel(role: string): string {
  if (role.toUpperCase() === 'ADMIN') return 'Administrator';
  return (
    CREATE_ROLE_OPTIONS.find((option) => option.value === role.toUpperCase())?.label ??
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
  const [departmentsError, setDepartmentsError] = useState('');
  const [teamsLoading, setTeamsLoading] = useState(true);
  const [teamsError, setTeamsError] = useState('');
  const [saving, setSaving] = useState(false);
  const [busyUsers, setBusyUsers] = useState<number[]>([]);
  const [usersLoadError, setUsersLoadError] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [filters, setFilters] = useState<UsersFilters>({
    page: 0,
    size: 20,
    sort: 'username',
    direction: 'asc',
  });
  const [searchInput, setSearchInput] = useState('');
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [editingUser, setEditingUser] = useState<ManagedUser | null>(null);
  const [editForm, setEditForm] = useState({
    firstName: '', middleName: '', lastName: '', position: '', phone: '', address: '', title: '',
  });

  const admin = user?.role === 'admin' || user?.role === 'managing_director';
  const currentUserId = user?.id;
  const departmentTeams = form.departmentId === undefined
    ? []
    : teams.filter((team) => team.departmentId === form.departmentId);

  const loadData = useCallback(async () => {
    setLoading(true);
    setDepartmentsLoading(true);
    setError('');
    setUsersLoadError('');
    setDepartmentsError('');

    const usersRequest = getUsers(filters)
      .then((result) => {
        setUsers(result.content);
        setTotalElements(result.totalElements);
        setTotalPages(result.totalPages);
        setFilters(current => current.page === result.page && current.size === result.size
          ? current
          : { ...current, page: result.page, size: result.size });
      })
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

    await Promise.all([usersRequest, departmentsRequest]);
  }, [filters]);

  useEffect(() => {
    // Load remote user data when the current user's role is known.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (admin) void loadData();
    else if (!userLoading && user && !admin) setLoading(false);
  }, [admin, loadData, user, userLoading]);

  useEffect(() => {
    if (!admin) return;
    let active = true;
    getTeams()
      .then((result) => {
        if (active) setTeams(result);
      })
      .catch((loadError: unknown) => {
        if (active) {
          setTeamsError(
            loadError instanceof Error
              ? loadError.message
              : 'Unable to load teams.'
          );
        }
      })
      .finally(() => {
        if (active) setTeamsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [admin]);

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
    if (
      (form.role === 'TEAM_LEAD' || form.role === 'DEPARTMENT_MANAGER') &&
      !form.departmentId
    ) {
      setError('Select a department for this role.');
      return;
    }
    if (form.role === 'TEAM_LEAD' && form.teamIds.length === 0) {
      setError('Select a team for the team lead.');
      return;
    }
    setSaving(true);
    try {
      const created = await createUser(form);
      const refreshedFilters = { ...filters, page: 0, search: undefined };
      setFilters(refreshedFilters);
      setSearchInput('');
      try {
        const refreshedUsers = await getUsers(refreshedFilters);
        setUsers(
          [
            created,
            ...refreshedUsers.content.filter(
              (person) => person.id !== created.id
            ),
          ].slice(0, refreshedUsers.size)
        );
        setTotalElements(refreshedUsers.totalElements);
        setTotalPages(refreshedUsers.totalPages);
      } catch (refreshError) {
        setUsers((current) => [
          created,
          ...current.filter((person) => person.id !== created.id),
        ]);
        setTotalElements((current) => current + 1);
        setError(
          `The account was created, but the user list could not be refreshed: ${
            refreshError instanceof Error
              ? refreshError.message
              : 'Unable to load users.'
          }`
        );
      }
      setForm(INITIAL_FORM);
      setShowForm(false);
      setNotice(
        `Account created for ${created.fullName} as ${roleLabel(created.role)}.`
      );
    } catch (createError) {
      setError(userActionError(createError, 'create this account'));
    } finally {
      setSaving(false);
    }
  }

  async function handleProfileSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingUser) return;
    setError('');
    setNotice('');
    setBusy(editingUser.id, true);
    try {
      const updated = await updateUser(editingUser.id, editForm);
      setUsers(current => current.map(person => person.id === updated.id ? updated : person));
      setEditingUser(null);
      setNotice(`Updated ${updated.fullName}'s profile.`);
    } catch (updateError) {
      setError(userActionError(updateError, 'update the user profile'));
    } finally {
      setBusy(editingUser.id, false);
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
      setError(userActionError(updateError, 'update the user role'));
    } finally {
      setBusy(id, false);
    }
  }

  async function handleActiveChange(person: ManagedUser) {
    const active = person.active !== true;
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
      setError(userActionError(updateError, active ? 'activate this account' : 'deactivate this account'));
    } finally {
      setBusy(person.id, false);
    }
  }

  async function handleResendSetup(person: ManagedUser) {
    setError('');
    setNotice('');
    setBusy(person.id, true);
    try {
      const updated = await resendUserSetup(person.id);
      setUsers((current) =>
        current.map((item) => (item.id === person.id ? updated : item))
      );
      setNotice(`Password setup request processed for ${updated.email}.`);
    } catch (resendError) {
      setError(userActionError(resendError, 'resend password setup instructions'));
    } finally {
      setBusy(person.id, false);
    }
  }

  if (userLoading) {
    return <PageSkeleton />;
  }
  if (!admin) {
    return (
      <main className="mx-auto max-w-3xl p-6">
        <h1 className="text-2xl font-semibold">Access restricted</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Only administrators and managing directors can manage user accounts.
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

      {editingUser && (
        <section className="rounded-xl border border-border bg-surface p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-semibold">Edit {editingUser.fullName}</h2>
            <button type="button" onClick={() => setEditingUser(null)} className="text-sm underline">Cancel</button>
          </div>
          <form onSubmit={handleProfileSave} className="grid gap-4 md:grid-cols-2">
            {([
              ['firstName', 'First name', true],
              ['middleName', 'Middle name', false],
              ['lastName', 'Last name', true],
              ['position', 'Position', false],
              ['phone', 'Phone', false],
              ['address', 'Address', false],
              ['title', 'Title', false],
            ] as const).map(([field, label, required]) => (
              <label key={field} className="flex flex-col gap-1.5 text-sm font-medium">
                {label}
                <input required={required} maxLength={200} value={editForm[field]} onChange={event => setEditForm(current => ({ ...current, [field]: event.target.value }))} className="rounded-lg border border-border bg-surface px-3 py-2.5 font-normal" />
              </label>
            ))}
            <button type="submit" disabled={busyUsers.includes(editingUser.id)} className="rounded-lg bg-accent px-4 py-2.5 text-sm font-medium text-accent-foreground disabled:opacity-50">
              Save profile
            </button>
          </form>
        </section>
      )}

      {showForm && (
        <section className="rounded-xl border border-border bg-surface p-4">
          <h2 className="mb-1 text-lg font-semibold">Create a user</h2>
          <form onSubmit={handleCreate} className="grid gap-4 md:grid-cols-2">
            <label className="flex flex-col gap-1.5 text-sm font-medium">
              Username
              <input
                required
                minLength={3}
                maxLength={50}
                autoComplete="name"
                value={form.username}
                onChange={(event) =>
                  setForm((current) => ({ ...current, username: event.target.value }))
                }
                className="rounded-lg border border-border bg-surface px-3 py-2.5 font-normal"
              />
            </label>
            <label className="flex flex-col gap-1.5 text-sm font-medium">
              First name
              <input required maxLength={50} value={form.firstName} onChange={event => setForm(current => ({ ...current, firstName: event.target.value }))} className="rounded-lg border border-border bg-surface px-3 py-2.5 font-normal" />
            </label>
            <label className="flex flex-col gap-1.5 text-sm font-medium">
              Last name
              <input required maxLength={50} value={form.lastName} onChange={event => setForm(current => ({ ...current, lastName: event.target.value }))} className="rounded-lg border border-border bg-surface px-3 py-2.5 font-normal" />
            </label>
            <label className="flex flex-col gap-1.5 text-sm font-medium">
              Middle name (optional)
              <input maxLength={50} value={form.middleName} onChange={event => setForm(current => ({ ...current, middleName: event.target.value }))} className="rounded-lg border border-border bg-surface px-3 py-2.5 font-normal" />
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
                  if (isCreatableRole(role)) {
                    setForm((current) => ({
                      ...current,
                      role,
                      departmentId: undefined,
                      teamIds: [],
                    }));
                  }
                }}
                className="rounded-lg border border-border bg-surface px-3 py-2.5 font-normal"
              >
                {CREATE_ROLE_OPTIONS.map((role) => (
                  <option key={role.value} value={role.value}>
                    {role.label}
                  </option>
                ))}
              </select>
            </label>
            {(form.role === 'TEAM_LEAD' || form.role === 'DEPARTMENT_MANAGER') && (
              <>
                <label className="flex flex-col gap-1.5 text-sm font-medium">
                  Department
                  <select
                    required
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
                          : 'Select a department'}
                    </option>
                    {departments.map((department) => (
                      <option key={department.id} value={department.id}>
                        {department.name}
                      </option>
                    ))}
                  </select>
                </label>
                {departmentsError && <p role="alert" className="text-sm text-danger md:col-span-2">Could not load departments: {departmentsError}</p>}
              </>
            )}
            {form.role === 'TEAM_LEAD' && (
              <>
                <label className="flex flex-col gap-1.5 text-sm font-medium">
                  Team
                  <select
                    required
                    aria-label="Team assigned to the team lead"
                    value={form.teamIds[0]?.toString() ?? ''}
                    disabled={
                      !form.departmentId ||
                      teamsLoading ||
                      Boolean(teamsError) ||
                      departmentTeams.length === 0
                    }
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        teamIds: event.target.value ? [Number(event.target.value)] : [],
                      }))
                    }
                    className="rounded-lg border border-border bg-surface px-3 py-2.5 font-normal"
                  >
                    <option value="">
                      {!form.departmentId
                        ? 'Select a department first'
                        : teamsLoading
                          ? 'Loading teams…'
                          : teamsError
                            ? 'Teams unavailable'
                            : 'Select a team'}
                    </option>
                    {departmentTeams.map((team) => (
                      <option key={team.id} value={team.id}>
                        {team.name}
                      </option>
                    ))}
                  </select>
                  <span className="text-xs font-normal text-muted-foreground">
                    {teamsLoading
                      ? 'Loading teams…'
                      : !form.departmentId
                        ? 'Choose the team lead’s department first.'
                        : departmentTeams.length === 0 && !teamsError
                          ? 'No active teams are available in this department.'
                          : 'Select a team for the team lead.'}
                  </span>
                </label>
                {teamsError && <p role="alert" className="text-sm text-danger md:col-span-2">Could not load teams: {teamsError}</p>}
              </>
            )}
            {([
              ['position', 'Position'], ['phone', 'Phone'], ['address', 'Address'], ['title', 'Title'],
            ] as const).map(([field, label]) => (
              <label key={field} className="flex flex-col gap-1.5 text-sm font-medium">
                {label} (optional)
                <input maxLength={200} value={form[field] ?? ''} onChange={event => setForm(current => ({ ...current, [field]: event.target.value }))} className="rounded-lg border border-border bg-surface px-3 py-2.5 font-normal" />
              </label>
            ))}
            <div className="md:col-span-2">
              <button
                type="submit"
                disabled={saving}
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
            Account details, role, assignments, and password setup status.
          </p>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              setFilters((current) => ({
                ...current,
                page: 0,
                search: searchInput.trim() || undefined,
              }));
            }}
            className="mt-4 flex flex-wrap items-end gap-3"
          >
            <label className="flex min-w-56 flex-1 flex-col gap-1 text-xs font-medium">
              Search users
              <input
                type="search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Username, email, or full name"
                className="rounded-lg border border-border bg-surface px-3 py-2 text-sm font-normal"
              />
            </label>
            <label className="flex flex-col gap-1 text-xs font-medium">
              Sort by
              <select
                value={filters.sort ?? 'username'}
                onChange={(event) =>
                  setFilters((current) => ({
                    ...current,
                    page: 0,
                    sort: event.target.value as NonNullable<UsersFilters['sort']>,
                  }))
                }
                className="rounded-lg border border-border bg-surface px-3 py-2 text-sm font-normal"
              >
                {USER_SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-xs font-medium">
              Direction
              <select
                value={filters.direction ?? 'asc'}
                onChange={(event) =>
                  setFilters((current) => ({
                    ...current,
                    page: 0,
                    direction: event.target.value as 'asc' | 'desc',
                  }))
                }
                className="rounded-lg border border-border bg-surface px-3 py-2 text-sm font-normal"
              >
                <option value="asc">Ascending</option>
                <option value="desc">Descending</option>
              </select>
            </label>
            <button
              type="submit"
              className="rounded-lg border border-border px-4 py-2 text-sm font-medium"
            >
              Search
            </button>
            <span className="pb-2 text-xs text-muted-foreground">
              {totalElements} {totalElements === 1 ? 'user' : 'users'}
            </span>
          </form>
        </div>
        {loading ? (
          <PageSkeleton contentOnly />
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
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Username</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Department</th>
                  <th className="px-4 py-3">Teams</th>
                  <th className="px-4 py-3">Account / setup</th>
                  <th className="px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {users.map((person) => {
                  const busy = busyUsers.includes(person.id);
                  const isSelf = person.id === currentUserId;
                  return (
                    <tr key={person.id} className="align-top">
                      <td className="px-4 py-3">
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
                        {person.teamNames.join(', ') || '—'}
                      </td>
                      <td className="px-4 py-3">
                        <span>{person.active === null ? 'Status unavailable' : person.active ? 'Active' : 'Inactive'}</span>
                        <span className="mt-1 block text-xs text-muted-foreground">
                          {person.passwordSet === null ? 'Setup status unavailable' : person.passwordSet ? 'Password set' : 'Setup pending'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-col items-start gap-2">
                          <button
                            type="button"
                            disabled={busy || isSelf}
                            onClick={() => {
                              setEditingUser(person);
                              setEditForm({
                                firstName: person.firstName,
                                middleName: person.middleName ?? '',
                                lastName: person.lastName,
                                position: person.position ?? '',
                                phone: person.phone ?? '',
                                address: person.address ?? '',
                                title: person.title ?? '',
                              });
                            }}
                            className="text-left text-xs font-medium text-accent underline disabled:opacity-50"
                          >
                            Edit profile
                          </button>
                          {person.passwordSet === false && person.active === true && (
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
                            {person.active === true ? 'Deactivate user' : 'Reactivate user'}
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
        <div className="flex items-center justify-between border-t border-border px-5 py-3 text-sm">
          <span className="text-muted-foreground">
            Page {(filters.page ?? 0) + 1} of {Math.max(totalPages, 1)}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={loading || (filters.page ?? 0) === 0}
              onClick={() => setFilters((current) => ({ ...current, page: Math.max((current.page ?? 0) - 1, 0) }))}
              className="rounded-md border border-border px-3 py-1.5 disabled:opacity-50"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={loading || (filters.page ?? 0) >= totalPages - 1}
              onClick={() => setFilters((current) => ({ ...current, page: (current.page ?? 0) + 1 }))}
              className="rounded-md border border-border px-3 py-1.5 disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      </section>
    </main>
  );
}
