

"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useCurrentUser } from "../../lib/useCurrentUser";
import { departments, users } from "../../lib/mock-data";
import type { Role, Team } from "../../lib/types";
import {
  assignMember,
  createTeam,
  deleteTeam,
  getTeams,
  removeMember,
  updateTeam,
  type CreateTeamInput as TeamInput,
} from "../../lib/teamsApi";

type CurrentUserInfo = {
  id?: string | number;
  name?: string;
  email?: string;
  role: Role;
  department?: string;
  departmentId?: string;
};

const firstDepartmentId = departments[0]?.id ?? "";
const firstLeadId =
  users.find((user) => user.departmentId === firstDepartmentId)?.id ?? "";

const emptyForm: TeamInput = {
  name: "",
  departmentId: firstDepartmentId,
  leadId: firstLeadId,
};

export default function TeamsPage() {
  const { user } = useCurrentUser();
  const currentUser = user as unknown as CurrentUserInfo | null;

  const [allTeams, setAllTeams] = useState<Team[]>(() => getTeams());
  const [form, setForm] = useState<TeamInput>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [managingMembersId, setManagingMembersId] =
    useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const isDirector = currentUser?.role === "managing_director";

  const matchingMockUser = useMemo(() => {
    if (!currentUser) return undefined;

    return users.find(
      (mockUser) =>
        (currentUser.id !== undefined &&
          mockUser.id === String(currentUser.id)) ||
        (currentUser.email &&
          mockUser.email.toLowerCase() === currentUser.email.toLowerCase()) ||
        (!!currentUser.name &&
          mockUser.name.toLowerCase() === currentUser.name.toLowerCase())
    );
  }, [currentUser]);

  const departmentId =
    currentUser?.departmentId ??
    departments.find(
      (department) =>
        department.name.toLowerCase() ===
        currentUser?.department?.toLowerCase()
    )?.id ??
    matchingMockUser?.departmentId;

  const visibleTeams = isDirector
    ? allTeams
    : departmentId
      ? allTeams.filter((team) => team.departmentId === departmentId)
      : [];

  const departmentUsers = users.filter(
    (person) => person.departmentId === form.departmentId
  );

  const selectedTeam = allTeams.find(
    (team) => team.id === managingMembersId
  );

  function refreshTeams() {
    setAllTeams(getTeams());
  }

  function resetForm() {
    setForm({
      ...emptyForm,
      leadId:
        users.find(
          (person) => person.departmentId === emptyForm.departmentId
        )?.id ?? "",
    });
    setEditingId(null);
    setShowForm(false);
  }

  function startCreate() {
    setError("");
    setMessage("");
    setForm({
      ...emptyForm,
      leadId:
        users.find(
          (person) => person.departmentId === emptyForm.departmentId
        )?.id ?? "",
    });
    setEditingId(null);
    setShowForm(true);
  }

  function startEdit(team: Team) {
    setError("");
    setMessage("");
    setForm({
      name: team.name,
      departmentId: team.departmentId,
      leadId: team.leadId,
    });
    setEditingId(team.id);
    setManagingMembersId(null);
    setShowForm(true);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");

    if (!isDirector) {
      setError("You do not have permission to manage teams.");
      return;
    }

    try {
      if (editingId) {
        updateTeam(editingId, form);
        setMessage("Team details updated successfully.");
      } else {
        createTeam(form);
        setMessage("Team created successfully.");
      }

      refreshTeams();
      resetForm();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to save the team."
      );
    }
  }

  function handleDelete(team: Team) {
    if (!isDirector) return;

    const confirmed = window.confirm(
      `Are you sure you want to delete the "${team.name}" team?`
    );

    if (!confirmed) return;

    try {
      deleteTeam(team.id);
      refreshTeams();

      if (managingMembersId === team.id) {
        setManagingMembersId(null);
      }

      setMessage(`The "${team.name}" team was deleted.`);
      setError("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to delete the team."
      );
    }
  }

  function toggleMember(team: Team, userId: string, checked: boolean) {
    if (!isDirector) return;

    try {
      if (checked) {
        assignMember(team.id, userId);
      } else {
        removeMember(team.id, userId);
      }

      refreshTeams();
      setError("");
      setMessage("Team membership updated.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update membership."
      );
    }
  }

  if (!currentUser) {
    return (
      <main className="p-6">
        <p className="text-sm text-[#5f6b66]">
          Loading your account...
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-full p-5 sm:p-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-medium text-[#b5593a]">
              ORGANIZATION
            </p>
            <h1 className="mt-1 text-3xl font-bold text-[#1f3d36]">
              Teams
            </h1>
            <p className="mt-2 text-sm text-[#5f6b66]">
              View teams, team leads, and team members.
            </p>
          </div>

          {isDirector && (
            <button
              type="button"
              onClick={startCreate}
              className="rounded-xl bg-[#1f3d36] px-5 py-3 text-sm font-semibold text-white hover:bg-[#294f45]"
            >
              + Create team
            </button>
          )}
        </header>

        {message && (
          <div
            role="status"
            className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800"
          >
            {message}
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800"
          >
            {error}
          </div>
        )}

        {!isDirector && !departmentId && (
          <section className="rounded-xl border border-[#e3e0d8] bg-white p-5">
            <h2 className="font-semibold">Department unavailable</h2>
            <p className="mt-2 text-sm text-[#5f6b66]">
              Your account is not linked to a department in the current
              user data, so teams cannot be filtered safely. Check that your
              logged-in account is matched to a department.
            </p>
          </section>
        )}

        {showForm && isDirector && (
          <section className="rounded-2xl border border-[#e3e0d8] bg-white p-5 shadow-sm sm:p-6">
            <h2 className="text-xl font-bold text-[#1f3d36]">
              {editingId ? "Edit team" : "Create a team"}
            </h2>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="team-name"
                  className="mb-1 block text-sm font-medium"
                >
                  Team name
                </label>
                <input
                  id="team-name"
                  value={form.name}
                  onChange={(event) =>
                    setForm({ ...form, name: event.target.value })
                  }
                  required
                  maxLength={80}
                  placeholder="Enter team name"
                  className="w-full rounded-lg border border-[#d8d8d0] px-3 py-2.5 outline-none focus:border-[#1f3d36]"
                />
              </div>

              <div>
                <label
                  htmlFor="team-department"
                  className="mb-1 block text-sm font-medium"
                >
                  Department
                </label>
                <select
                  id="team-department"
                  value={form.departmentId}
                  onChange={(event) => {
                    const nextDepartmentId = event.target.value;
                    const nextLead =
                      users.find(
                        (person) =>
                          person.departmentId === nextDepartmentId
                      )?.id ?? "";

                    setForm({
                      ...form,
                      departmentId: nextDepartmentId,
                      leadId: nextLead,
                    });
                  }}
                  required
                  className="w-full rounded-lg border border-[#d8d8d0] bg-white px-3 py-2.5 outline-none focus:border-[#1f3d36]"
                >
                  {departments.map((department) => (
                    <option key={department.id} value={department.id}>
                      {department.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="team-lead"
                  className="mb-1 block text-sm font-medium"
                >
                  Team lead
                </label>
                <select
                  id="team-lead"
                  value={form.leadId}
                  onChange={(event) =>
                    setForm({ ...form, leadId: event.target.value })
                  }
                  required
                  className="w-full rounded-lg border border-[#d8d8d0] bg-white px-3 py-2.5 outline-none focus:border-[#1f3d36]"
                >
                  <option value="">Select a team lead</option>
                  {departmentUsers.map((person) => (
                    <option key={person.id} value={person.id}>
                      {person.name} — {person.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  type="submit"
                  className="rounded-lg bg-[#1f3d36] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#294f45]"
                >
                  {editingId ? "Save changes" : "Create team"}
                </button>
                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-lg border border-[#d8d8d0] px-5 py-2.5 text-sm font-semibold hover:bg-[#f1f0ec]"
                >
                  Cancel
                </button>
              </div>
            </form>
          </section>
        )}

        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#1f3d36]">
              {isDirector ? "All teams" : "Teams in your department"}
            </h2>
            <span className="rounded-full bg-[#dbe5df] px-3 py-1 text-sm font-semibold text-[#1f3d36]">
              {visibleTeams.length}{" "}
              {visibleTeams.length === 1 ? "team" : "teams"}
            </span>
          </div>

          {visibleTeams.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#c9cec7] bg-white p-10 text-center">
              <h3 className="font-semibold text-[#1f3d36]">
                No teams to display
              </h3>
              <p className="mt-2 text-sm text-[#5f6b66]">
                {isDirector
                  ? "Create a team to get started."
                  : "There are currently no teams available for your department."}
              </p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {visibleTeams.map((team) => {
                const department = departments.find(
                  (item) => item.id === team.departmentId
                );
                const lead = users.find(
                  (person) => person.id === team.leadId
                );
                const members = users.filter((person) =>
                  team.memberIds.includes(person.id)
                );

                return (
                  <article
                    key={team.id}
                    className="rounded-2xl border border-[#e3e0d8] bg-white p-5 shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#dbe5df] text-[#1f3d36]">
                        <svg
                          viewBox="0 0 24 24"
                          width="23"
                          height="23"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                          <circle cx="10" cy="7" r="4" />
                          <path d="M20 21v-2a4 4 0 0 0-3-3.87" />
                          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                        </svg>
                      </div>
                      <span className="rounded-full bg-[#f1f0ec] px-3 py-1 text-xs text-[#5f6b66]">
                        {members.length}{" "}
                        {members.length === 1 ? "member" : "members"}
                      </span>
                    </div>

                    <h3 className="mt-4 text-xl font-bold text-[#1f3d36]">
                      {team.name}
                    </h3>
                    <p className="mt-1 text-sm text-[#5f6b66]">
                      {department?.name ?? "Department not assigned"}
                    </p>

                    <div className="mt-5 border-t border-[#eeece6] pt-4">
                      <p className="text-xs font-semibold uppercase tracking-wide text-[#7a827d]">
                        Team lead
                      </p>
                      <p className="mt-1 font-medium">
                        {lead?.name ?? "Not assigned"}
                      </p>
                      {lead && (
                        <p className="mt-1 text-sm text-[#5f6b66]">
                          {lead.title}
                        </p>
                      )}
                    </div>

                    <div className="mt-4">
                      <p className="text-xs font-semibold uppercase tracking-wide text-[#7a827d]">
                        Members
                      </p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {members.length > 0 ? (
                          members.map((member) => (
                            <span
                              key={member.id}
                              className="rounded-full bg-[#f1f0ec] px-3 py-1.5 text-xs text-[#1f3d36]"
                            >
                              {member.name}
                            </span>
                          ))
                        ) : (
                          <span className="text-sm text-[#5f6b66]">
                            No members assigned
                          </span>
                        )}
                      </div>
                    </div>

                    {isDirector && (
                      <div className="mt-5 flex flex-wrap gap-2 border-t border-[#eeece6] pt-4">
                        <button
                          type="button"
                          onClick={() =>
                            setManagingMembersId(
                              managingMembersId === team.id ? null : team.id
                            )
                          }
                          className="rounded-lg bg-[#dbe5df] px-3 py-2 text-sm font-semibold text-[#1f3d36] hover:bg-[#cbdad0]"
                        >
                          {managingMembersId === team.id
                            ? "Close members"
                            : "Manage members"}
                        </button>
                        <button
                          type="button"
                          onClick={() => startEdit(team)}
                          className="rounded-lg border border-[#d8d8d0] px-3 py-2 text-sm font-semibold hover:bg-[#f1f0ec]"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(team)}
                          className="rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-50"
                        >
                          Delete
                        </button>
                      </div>
                    )}

                    {isDirector && managingMembersId === team.id && (
                      <div className="mt-4 rounded-xl bg-[#f7f7f3] p-4">
                        <h4 className="font-semibold text-[#1f3d36]">
                          Assign members
                        </h4>
                        <p className="mb-3 mt-1 text-xs text-[#5f6b66]">
                          Select people from this department.
                        </p>

                        {users
                          .filter(
                            (person) =>
                              person.departmentId === team.departmentId
                          )
                          .map((person) => {
                            const isMember = team.memberIds.includes(
                              person.id
                            );
                            const isLead = team.leadId === person.id;

                            return (
                              <label
                                key={person.id}
                                className="flex items-center gap-3 border-b border-[#e3e0d8] py-2 last:border-b-0"
                              >
                                <input
                                  type="checkbox"
                                  checked={isMember}
                                  disabled={isLead}
                                  onChange={(event) =>
                                    toggleMember(
                                      team,
                                      person.id,
                                      event.target.checked
                                    )
                                  }
                                  className="size-4 accent-[#1f3d36]"
                                />
                                <span className="min-w-0 flex-1">
                                  <span className="block text-sm font-medium">
                                    {person.name}
                                  </span>
                                  <span className="block text-xs text-[#5f6b66]">
                                    {isLead ? "Team lead" : person.title}
                                  </span>
                                </span>
                              </label>
                            );
                          })}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {isDirector && (
          <p className="text-xs text-[#7a827d]">
            Changes currently use temporary in-memory data. They will reset
            when the application reloads until the backend is connected.
          </p>
        )}
      </div>
    </main>
  );
}
