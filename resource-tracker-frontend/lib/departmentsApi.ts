import { departments, users } from "./mock-data";
import { getTeams, removeMember, assignMember } from "./teamsApi";
import type { Department, User } from "./types";

export type CreateDepartmentInput = { id: string; name: string; managerId: string };
export type UpdateDepartmentInput = Partial<CreateDepartmentInput>;

const copyDepartment = (d: Department): Department => ({ ...d, teamIds: [...d.teamIds] });

function validate(input: CreateDepartmentInput): CreateDepartmentInput {
    const name = input.name.trim();
    if (!name) throw new Error("Department name is required.");
    if (name.length > 80) throw new Error("Department name cannot exceed 80 characters.");
    const manager = users.find((u) => u.id === input.managerId && u.role === "department_manager");
    if (!manager) throw new Error("Please select a valid department manager.");
    const id = input.id.trim();
    if (!id) throw new Error("Department ID is required.");
    if (!/^[A-Za-z0-9_-]+$/.test(id)) throw new Error("Department ID can only contain letters, numbers, hyphens and underscores.");
    return { id, name, managerId: input.managerId };
}

function checkDuplicate(name: string, excludeId?: string) {
    if (departments.some((d) => d.id !== excludeId && d.name.toLowerCase() === name.toLowerCase()))
        throw new Error("A department with this name already exists.");
}

function syncTeamIds() {
    departments.forEach((d) => { d.teamIds = getTeams(d.id).map((t) => t.id); });
}

export function getDepartments(): Department[] {
    syncTeamIds();
    return departments.map(copyDepartment);
}

export function getDepartmentUsers(departmentId: string): User[] {
    return users.filter((u) => u.departmentId === departmentId).map((u) => ({ ...u }));
}

export function getAssignableUsers(departmentId: string): User[] {
    return users.filter((u) => {
        if (u.departmentId === departmentId) return false;
        const isLead = getTeams(u.departmentId).some((t) => t.leadId === u.id);
        const managesOther = departments.some((d) => d.id !== departmentId && d.managerId === u.id);
        return !isLead && !managesOther;
    }).map((u) => ({ ...u }));
}

export function createDepartment(input: CreateDepartmentInput): Department {
    const details = validate(input);
    checkDuplicate(details.name);
    if (departments.some((d) => d.id.toLowerCase() === details.id.toLowerCase()))
        throw new Error("A department with this ID already exists.");
    const created: Department = { id: details.id, name: details.name, managerId: details.managerId, teamIds: [] };
    departments.push(created);
    return copyDepartment(created);
}

export function updateDepartment(departmentId: string, input: UpdateDepartmentInput): Department {
    const existing = departments.find((d) => d.id === departmentId);
    if (!existing) throw new Error("Department not found.");
    const details = validate({ id: existing.id, name: input.name ?? existing.name, managerId: input.managerId ?? existing.managerId });
    checkDuplicate(details.name, departmentId);
    const otherManaged = departments.some((d) => d.id !== departmentId && d.managerId === details.managerId);
    if (otherManaged) throw new Error("This manager is already managing another department.");
    existing.name = details.name;
    existing.managerId = details.managerId;
    return copyDepartment(existing);
}

export function deleteDepartment(departmentId: string): void {
    const index = departments.findIndex((d) => d.id === departmentId);
    if (index < 0) throw new Error("Department not found.");
    if (getTeams(departmentId).length) throw new Error("This department still has teams. Delete or move its teams first.");
    if (users.some((u) => u.departmentId === departmentId))
        throw new Error("This department still has people assigned to it. Reassign them first.");
    departments.splice(index, 1);
}

export function assignUserToDepartment(departmentId: string, userId: string): User {
    if (!departments.some((d) => d.id === departmentId)) throw new Error("Department not found.");
    const user = users.find((u) => u.id === userId);
    if (!user) throw new Error("User not found.");
    if (user.departmentId === departmentId) return { ...user };

    if (departments.some((d) => d.id !== departmentId && d.managerId === userId))
        throw new Error("This person manages another department. Change that department's manager first.");

    const oldTeam = getTeams(user.departmentId).find((t) => t.memberIds.includes(userId) || t.leadId === userId);
    if (oldTeam?.leadId === userId)
        throw new Error("Assign another team lead before moving this person.");

    if (oldTeam) removeMember(oldTeam.id, userId);
    user.departmentId = departmentId;
    user.teamId = "";
    return { ...user };
}

export function removeUserFromDepartment(departmentId: string, userId: string): User {
    const department = departments.find((d) => d.id === departmentId);
    if (!department) throw new Error("Department not found.");
    const user = users.find((u) => u.id === userId);
    if (!user || user.departmentId !== departmentId) throw new Error("This person does not belong to the department.");
    if (department.managerId === userId) throw new Error("Assign a different department manager before removing this person.");

    const team = getTeams(departmentId).find((t) => t.memberIds.includes(userId) || t.leadId === userId);
    if (team?.leadId === userId) throw new Error("Assign another team lead before removing this person.");
    if (team) removeMember(team.id, userId);
    user.departmentId = "";
    user.teamId = "";
    return { ...user };
}
