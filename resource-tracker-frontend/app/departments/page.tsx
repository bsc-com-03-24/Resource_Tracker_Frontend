"use client";

import { useState } from "react";
import { useCurrentUser } from "../../lib/useCurrentUser";
import {
    assignUserToDepartment,
    createDepartment,
    deleteDepartment,
    getAssignableUsers,
    getDepartmentUsers,
    getDepartments,
    removeUserFromDepartment,
    updateDepartment,
} from "../../lib/departmentsApi";
import { getTeams } from "../../lib/teamsApi";
import { users } from "../../lib/mock-data";
import type { Department} from "../../lib/types";

export default function DepartmentsPage() {
    const { user: currentUser } = useCurrentUser();

    const [departments, setDepartments] = useState<Department[]>(
        () => getDepartments()
    );

    const [revision, setRevision] = useState(0);
    const [departmentName, setDepartmentName] = useState("");
    const [managerId, setManagerId] = useState("");
    const [editingDepartmentId, setEditingDepartmentId] = useState<
        string | null
    >(null);

    const [selectedUsers, setSelectedUsers] = useState<
        Record<string, string>
    >({});

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const isDirector =
        currentUser?.role === "managing_director";

    const managers = users.filter(
        (user) => user.role === "department_manager"
    );

    function refreshDepartments() {
        setDepartments(getDepartments());
        setRevision((previous) => previous + 1);
    }

    function resetForm() {
        setDepartmentName("");
        setManagerId("");
        setEditingDepartmentId(null);
    }

    function handleSaveDepartment(
        event: React.FormEvent<HTMLFormElement>
    ) {
        event.preventDefault();
        setError("");
        setSuccess("");

        try {
            if (editingDepartmentId) {
                updateDepartment(editingDepartmentId, {
                    name: departmentName,
                    managerId,
                });

                setSuccess("Department updated successfully.");
            } else {
                createDepartment({
                    name: departmentName,
                    managerId,
                });

                setSuccess("Department created successfully.");
            }

            resetForm();
            refreshDepartments();
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to save the department."
            );
        }
    }

    function handleEdit(department: Department) {
        setEditingDepartmentId(department.id);
        setDepartmentName(department.name);
        setManagerId(department.managerId);
        setError("");
        setSuccess("");

        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    function handleDelete(department: Department) {
        const confirmed = window.confirm(
            `Are you sure you want to delete "${department.name}"?`
        );

        if (!confirmed) {
            return;
        }

        setError("");
        setSuccess("");

        try {
            deleteDepartment(department.id);
            setSuccess("Department deleted successfully.");

            if (editingDepartmentId === department.id) {
                resetForm();
            }

            refreshDepartments();
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to delete the department."
            );
        }
    }

    function handleAssignUser(departmentId: string) {
        const userId = selectedUsers[departmentId];

        if (!userId) {
            setError("Please select a person to assign.");
            return;
        }

        setError("");
        setSuccess("");

        try {
            const assignedUser = assignUserToDepartment(
                departmentId,
                userId
            );

            setSuccess(
                `${assignedUser.name} was assigned successfully.`
            );

            setSelectedUsers((previous) => ({
                ...previous,
                [departmentId]: "",
            }));

            refreshDepartments();
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to assign this person."
            );
        }
    }

    function handleRemoveUser(
        departmentId: string,
        userId: string
    ) {
        setError("");
        setSuccess("");

        try {
            const removedUser = removeUserFromDepartment(
                departmentId,
                userId
            );

            setSuccess(
                `${removedUser.name} was removed from the department.`
            );

            refreshDepartments();
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to remove this person."
            );
        }
    }

    // Prevent other roles from managing departments.
    if (!currentUser) {
        return (
            <main className="p-8">
                <p className="text-muted-foreground">Loading departments...</p>
            </main>
        );
    }

    if (!isDirector) {
        return (
            <main className="min-h-screen bg-background p-6 text-foreground md:p-10">
                <div className="mx-auto max-w-3xl rounded-xl border border-border bg-surface p-8">
                    <h1 className="text-2xl font-bold text-foreground">
                        Departments
                    </h1>

                    <p className="mt-3 text-muted-foreground">
                        You do not have permission to manage departments.
                        Only the Managing Director can create, edit, delete,
                        and assign people to departments.
                    </p>
                </div>
            </main>
        );
    }

    return (
        <main className="min-h-screen bg-background p-5 text-foreground md:p-8">
            <div className="mx-auto max-w-7xl">
                <div className="mb-8">
                    <p className="text-sm font-medium uppercase tracking-wide text-highlight">
                        Resource Tracker
                    </p>

                    <h1 className="mt-2 text-3xl font-bold text-foreground">
                        Department Management
                    </h1>

                    <p className="mt-2 text-muted-foreground">
                        Create departments, manage department managers,
                        and assign people to departments.
                    </p>
                </div>

                {error && (
                    <div
                        role="alert"
                        className="mb-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
                    >
                        {error}
                    </div>
                )}

                {success && (
                    <div
                        role="status"
                        className="mb-5 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900"
                    >
                        {success}
                    </div>
                )}

                {/* CREATE OR EDIT DEPARTMENT */}
                <section className="mb-8 rounded-xl border border-border bg-surface p-6 shadow-sm">
                    <h2 className="mb-5 text-xl font-semibold text-foreground">
                        {editingDepartmentId
                            ? "Edit Department"
                            : "Create Department"}
                    </h2>

                    <form
                        onSubmit={handleSaveDepartment}
                        className="grid grid-cols-1 gap-4 md:grid-cols-3"
                    >
                        <div>
                            <label
                                htmlFor="departmentName"
                                className="mb-2 block text-sm font-medium text-foreground"
                            >
                                Department Name
                            </label>

                            <input
                                id="departmentName"
                                type="text"
                                value={departmentName}
                                onChange={(event) =>
                                    setDepartmentName(event.target.value)
                                }
                                placeholder="Enter department name"
                                maxLength={80}
                                required
                                className="w-full rounded-lg border border-border bg-surface px-3 py-2.5 outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                            />
                        </div>

                        <div>
                            <label
                                htmlFor="departmentManager"
                                className="mb-2 block text-sm font-medium text-foreground"
                            >
                                Department Manager
                            </label>

                            <select
                                id="departmentManager"
                                value={managerId}
                                onChange={(event) =>
                                    setManagerId(event.target.value)
                                }
                                required
                                className="w-full rounded-lg border border-border bg-surface px-3 py-2.5 outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                            >
                                <option value="">Select a manager</option>

                                {managers.map((manager) => (
                                    <option key={manager.id} value={manager.id}>
                                        {manager.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="flex items-end gap-3">
                            <button
                                type="submit"
                                className="rounded-lg bg-accent px-5 py-2.5 font-medium text-accent-foreground hover:opacity-90"
                            >
                                {editingDepartmentId
                                    ? "Save Changes"
                                    : "Create Department"}
                            </button>

                            {editingDepartmentId && (
                                <button
                                    type="button"
                                    onClick={resetForm}
                                    className="rounded-lg border border-border px-4 py-2.5 font-medium text-foreground hover:bg-surface-variant"
                                >
                                    Cancel
                                </button>
                            )}
                        </div>
                    </form>
                </section>

                {/* DEPARTMENT LIST */}
                <section>
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                        <h2 className="text-xl font-semibold text-foreground">
                            All Departments
                        </h2>

                        <span className="rounded-full bg-surface-variant px-3 py-1 text-sm font-medium text-foreground">
                            {departments.length} departments
                        </span>
                    </div>

                    {departments.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-border bg-surface p-10 text-center">
                            <h3 className="font-semibold text-foreground">
                                No departments yet
                            </h3>

                            <p className="mt-2 text-sm text-muted-foreground">
                                Use the form above to create your first department.
                            </p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                            {departments.map((department) => {
                                // Read current users again after assignments change.
                                const members = getDepartmentUsers(department.id);

                                const manager = users.find(
                                    (user) => user.id === department.managerId
                                );

                                const departmentTeams = getTeamsForDepartment(
                                    department.id
                                );

                                const availableUsers = getAssignableUsers(
                                    department.id
                                );

                                return (
                                    <article
                                        key={department.id}
                                        className="rounded-xl border border-border bg-surface p-6 shadow-sm"
                                    >
                                        <div className="flex flex-wrap items-start justify-between gap-3">
                                            <div>
                                                <h3 className="text-xl font-semibold text-foreground">
                                                    {department.name}
                                                </h3>

                                                <p className="mt-1 text-sm text-muted-foreground">
                                                    ID: {department.id}
                                                </p>
                                            </div>

                                            <div className="flex gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() => handleEdit(department)}
                                                    className="rounded-lg border border-border px-3 py-2 text-sm font-medium text-foreground hover:bg-surface-variant"
                                                >
                                                    Edit
                                                </button>

                                                <button
                                                    type="button"
                                                    onClick={() => handleDelete(department)}
                                                    className="rounded-lg border border-red-200 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50"
                                                >
                                                    Delete
                                                </button>
                                            </div>
                                        </div>

                                        <div className="mt-5 rounded-lg bg-surface-variant p-4">
                                            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                                                Department Manager
                                            </p>

                                            <p className="mt-1 font-medium text-foreground">
                                                {manager?.name ?? "No manager assigned"}
                                            </p>

                                            {manager && (
                                                <p className="mt-1 text-sm text-muted-foreground">
                                                    {manager.email}
                                                </p>
                                            )}
                                        </div>

                                        <div className="mt-5 grid grid-cols-2 gap-3">
                                            <div className="rounded-lg border border-border p-4">
                                                <p className="text-sm text-muted-foreground">
                                                    People
                                                </p>
                                                <p className="mt-1 text-2xl font-bold text-foreground">
                                                    {members.length}
                                                </p>
                                            </div>

                                            <div className="rounded-lg border border-border p-4">
                                                <p className="text-sm text-muted-foreground">
                                                    Teams
                                                </p>
                                                <p className="mt-1 text-2xl font-bold text-foreground">
                                                    {departmentTeams.length}
                                                </p>
                                            </div>
                                        </div>

                                        {/* ASSIGN PEOPLE */}
                                        <div className="mt-6">
                                            <h4 className="font-semibold text-foreground">
                                                Assign People
                                            </h4>

                                            <div className="mt-3 flex flex-col gap-3 sm:flex-row">
                                                <select
                                                    aria-label={`Select a person for ${department.name}`}
                                                    value={selectedUsers[department.id] ?? ""}
                                                    onChange={(event) =>
                                                        setSelectedUsers((previous) => ({
                                                            ...previous,
                                                            [department.id]: event.target.value,
                                                        }))
                                                    }
                                                    className="min-w-0 flex-1 rounded-lg border border-border bg-surface px-3 py-2.5"
                                                >
                                                    <option value="">
                                                        Select a person
                                                    </option>

                                                    {availableUsers.map((user) => (
                                                        <option key={user.id} value={user.id}>
                                                            {user.name} — {user.title}
                                                        </option>
                                                    ))}
                                                </select>

                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        handleAssignUser(department.id)
                                                    }
                                                    disabled={
                                                        !selectedUsers[department.id] ||
                                                        availableUsers.length === 0
                                                    }
                                                    className="rounded-lg bg-accent px-4 py-2.5 font-medium text-accent-foreground hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                                                >
                                                    Assign
                                                </button>
                                            </div>

                                            {availableUsers.length === 0 && (
                                                <p className="mt-2 text-sm text-muted-foreground">
                                                    No eligible people are available to assign.
                                                </p>
                                            )}
                                        </div>

                                        {/* CURRENT PEOPLE */}
                                        <div className="mt-6">
                                            <h4 className="font-semibold text-foreground">
                                                Department Members
                                            </h4>

                                            {members.length === 0 ? (
                                                <p className="mt-3 text-sm text-muted-foreground">
                                                    No people are currently assigned.
                                                </p>
                                            ) : (
                                                <ul className="mt-3 divide-y divide-border">
                                                    {members.map((member) => (
                                                        <li
                                                            key={member.id}
                                                            className="flex items-center justify-between gap-3 py-3"
                                                        >
                                                            <div className="min-w-0">
                                                                <p className="truncate font-medium text-foreground">
                                                                    {member.name}
                                                                </p>

                                                                <p className="truncate text-sm text-muted-foreground">
                                                                    {member.title}
                                                                </p>
                                                            </div>

                                                            {department.managerId !== member.id && (
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        handleRemoveUser(
                                                                            department.id,
                                                                            member.id
                                                                        )
                                                                    }
                                                                    className="shrink-0 rounded-md px-2 py-1 text-sm font-medium text-red-700 hover:bg-red-50"
                                                                >
                                                                    Remove
                                                                </button>
                                                            )}
                                                        </li>
                                                    ))}
                                                </ul>
                                            )}
                                        </div>
                                    </article>
                                );
                            })}
                        </div>
                    )}
                </section>
            </div>
        </main>
    );
}

// Keep this helper separate so the department card stays readable.
function getTeamsForDepartment(departmentId: string) {
    return getTeams(departmentId);
}