import { departments, users } from "./mock-data";
import { getTeams, removeMember, assignMember } from "./teamsApi";
import type { Department, User } from "./types";

export type CreateDepartmentInput = {
    name: string;
    managerId: string;
};

export type UpdateDepartmentInput = Partial<CreateDepartmentInput>;

function copyDepartment(department: Department): Department {
    return {
        ...department,
        teamIds: [...department.teamIds],
    };
}

function validateDepartmentDetails(
    input: CreateDepartmentInput
): CreateDepartmentInput {
    const name = input.name.trim();

    if (!name) {
        throw new Error("Department name is required.");
    }

    if (name.length > 80) {
        throw new Error("Department name cannot exceed 80 characters.");
    }

    const manager = users.find(
        (user) =>
            user.id === input.managerId &&
            user.role === "department_manager"
    );

    if (!manager) {
        throw new Error("Please select a valid department manager.");
    }

    return {
        name,
        managerId: input.managerId,
    };
}

function checkDuplicateName(
    name: string,
    excludeDepartmentId?: string
): void {
    const duplicate = departments.some(
        (department) =>
            department.id !== excludeDepartmentId &&
            department.name.toLowerCase() === name.toLowerCase()
    );

    if (duplicate) {
        throw new Error("A department with this name already exists.");
    }
}

// GET DEPARTMENTS
export function getDepartments(): Department[] {
    return departments.map(copyDepartment);
}

// GET PEOPLE IN A DEPARTMENT
export function getDepartmentUsers(
    departmentId: string
): User[] {
    return users
        .filter((user) => user.departmentId === departmentId)
        .map((user) => ({ ...user }));
}

// GET PEOPLE WHO CAN BE ASSIGNED
export function getAssignableUsers(
    departmentId: string
): User[] {
    return users
        .filter((user) => {
            if (user.departmentId === departmentId) {
                return false;
            }

            // Do not move a team lead away from their team.
            const isTeamLead = getTeams().some(
                (team) =>
                    team.leadId === user.id &&
                    team.departmentId === user.departmentId
            );

            // Do not move a manager away from a department they manage.
            const managesAnotherDepartment = departments.some(
                (department) =>
                    department.id !== departmentId &&
                    department.managerId === user.id
            );

            return !isTeamLead && !managesAnotherDepartment;
        })
        .map((user) => ({ ...user }));
}

// CREATE DEPARTMENT
export function createDepartment(
    input: CreateDepartmentInput
): Department {
    const details = validateDepartmentDetails(input);

    checkDuplicateName(details.name);

    let id = `dept-${Date.now()}`;

    while (departments.some((department) => department.id === id)) {
        id = `${id}-new`;
    }

    const newDepartment: Department = {
        id,
        name: details.name,
        managerId: details.managerId,
        teamIds: [],
    };

    departments.push(newDepartment);

    return copyDepartment(newDepartment);
}

// UPDATE DEPARTMENT
export function updateDepartment(
    departmentId: string,
    input: UpdateDepartmentInput
): Department {
    const existing = departments.find(
        (department) => department.id === departmentId
    );

    if (!existing) {
        throw new Error("Department not found.");
    }

    const details = validateDepartmentDetails({
        name: input.name ?? existing.name,
        managerId: input.managerId ?? existing.managerId,
    });

    checkDuplicateName(details.name, departmentId);

    existing.name = details.name;
    existing.managerId = details.managerId;

    return copyDepartment(existing);
}

// DELETE DEPARTMENT
export function deleteDepartment(departmentId: string): void {
    const index = departments.findIndex(
        (department) => department.id === departmentId
    );

    if (index === -1) {
        throw new Error("Department not found.");
    }

    const departmentTeams = getTeams(departmentId);

    if (departmentTeams.length > 0) {
        throw new Error(
            "This department still has teams. Delete or move its teams before deleting the department."
        );
    }

    const departmentUsers = users.filter(
        (user) => user.departmentId === departmentId
    );

    if (departmentUsers.length > 0) {
        throw new Error(
            "This department still has people assigned to it. Reassign them before deleting the department."
        );
    }

    departments.splice(index, 1);
}

// ASSIGN A PERSON TO A DEPARTMENT
export function assignUserToDepartment(
    departmentId: string,
    userId: string
): User {
    const department = departments.find(
        (item) => item.id === departmentId
    );

    if (!department) {
        throw new Error("Department not found.");
    }

    const user = users.find((item) => item.id === userId);

    if (!user) {
        throw new Error("User not found.");
    }

    if (user.departmentId === departmentId) {
        return { ...user };
    }

    const managesAnotherDepartment = departments.some(
        (item) =>
            item.id !== departmentId &&
            item.managerId === userId
    );

    if (managesAnotherDepartment) {
        throw new Error(
            "This person manages another department. Change that department's manager first."
        );
    }

    const oldTeam = getTeams(user.departmentId).find(
        (team) =>
            team.memberIds.includes(userId) ||
            team.leadId === userId
    );

    if (oldTeam?.leadId === userId) {
        throw new Error(
            "Assign another team lead before moving this person."
        );
    }

    const targetTeams = getTeams(departmentId);
    const targetTeam = targetTeams[0];

    // Remove the person from their old team before changing departments.
    if (oldTeam) {
        removeMember(oldTeam.id, userId);
    }

    user.departmentId = departmentId;
    user.teamId = targetTeam?.id ?? "";

    // If the destination department has a team, add the person to it.
    if (targetTeam) {
        assignMember(targetTeam.id, userId);
    }

    return { ...user };
}

// REMOVE A PERSON FROM A DEPARTMENT
export function removeUserFromDepartment(
    departmentId: string,
    userId: string
): User {
    const department = departments.find(
        (item) => item.id === departmentId
    );

    if (!department) {
        throw new Error("Department not found.");
    }

    const user = users.find((item) => item.id === userId);

    if (!user || user.departmentId !== departmentId) {
        throw new Error("This person does not belong to the department.");
    }

    if (department.managerId === userId) {
        throw new Error(
            "Assign a different department manager before removing this person."
        );
    }

    const oldTeam = getTeams(departmentId).find(
        (team) =>
            team.memberIds.includes(userId) ||
            team.leadId === userId
    );

    if (oldTeam?.leadId === userId) {
        throw new Error(
            "Assign another team lead before removing this person."
        );
    }

    if (oldTeam) {
        removeMember(oldTeam.id, userId);
    }

    user.departmentId = "";
    user.teamId = "";

    return { ...user };
}