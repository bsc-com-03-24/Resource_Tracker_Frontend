
import { departments, users, teams } from "./mock-data";
import type { Team } from "./types";

export type CreateTeamInput = {
  name: string;
  departmentId: string;
  leadId: string;
};

// Copy the mock data so changes do not directly modify the original array.
// Every team lead is also included in the member list.
let teamData: Team[] = teams.map((team) => ({
  ...team,
  memberIds: Array.from(new Set([...team.memberIds, team.leadId])),
}));

function copyTeam(team: Team): Team {
  return {
    ...team,
    memberIds: [...team.memberIds],
  };
}

function validateTeamDetails(input: CreateTeamInput): CreateTeamInput {
  const name = input.name.trim();

  if (!name) {
    throw new Error("Team name is required.");
  }

  if (name.length > 80) {
    throw new Error("Team name cannot exceed 80 characters.");
  }

  const department = departments.find(
    (item) => item.id === input.departmentId
  );

  if (!department) {
    throw new Error("Please select a valid department.");
  }

  const lead = users.find(
    (user) =>
      user.id === input.leadId &&
      user.departmentId === input.departmentId
  );

  if (!lead) {
    throw new Error("Please select a team lead from the department.");
  }

  return {
    name,
    departmentId: input.departmentId,
    leadId: input.leadId,
  };
}

function checkDuplicateName(
  name: string,
  departmentId: string,
  excludeTeamId?: string
): void {
  const duplicate = teamData.some(
    (team) =>
      team.id !== excludeTeamId &&
      team.departmentId === departmentId &&
      team.name.toLowerCase() === name.toLowerCase()
  );

  if (duplicate) {
    throw new Error(
      "A team with this name already exists in this department."
    );
  }
}

// GET TEAMS
export function getTeams(departmentId?: string): Team[] {
  const filteredTeams = departmentId
    ? teamData.filter((team) => team.departmentId === departmentId)
    : teamData;

  return filteredTeams.map(copyTeam);
}

// CREATE TEAM
export function createTeam(input: CreateTeamInput): Team {
  const details = validateTeamDetails(input);

  checkDuplicateName(details.name, details.departmentId);

  let id = `team-${Date.now()}`;

  // Avoid an ID collision if a team already has this ID.
  while (teamData.some((team) => team.id === id)) {
    id = `${id}-new`;
  }

  const newTeam: Team = {
    id,
    name: details.name,
    departmentId: details.departmentId,
    leadId: details.leadId,
    memberIds: [details.leadId],
  };

  teamData = [...teamData, newTeam];

  return copyTeam(newTeam);
}

// UPDATE TEAM
export function updateTeam(
  teamId: string,
  input: Partial<CreateTeamInput>
): Team {
  const existing = teamData.find((team) => team.id === teamId);

  if (!existing) {
    throw new Error("Team not found.");
  }

  const details = validateTeamDetails({
    name: input.name ?? existing.name,
    departmentId: input.departmentId ?? existing.departmentId,
    leadId: input.leadId ?? existing.leadId,
  });

  checkDuplicateName(
    details.name,
    details.departmentId,
    teamId
  );

  // Keep only members who belong to the team's new department.
  const memberIds = existing.memberIds.filter((memberId) =>
    users.some(
      (user) =>
        user.id === memberId &&
        user.departmentId === details.departmentId
    )
  );

  // Always include the team lead.
  if (!memberIds.includes(details.leadId)) {
    memberIds.push(details.leadId);
  }

  const updatedTeam: Team = {
    ...existing,
    name: details.name,
    departmentId: details.departmentId,
    leadId: details.leadId,
    memberIds,
  };

  teamData = teamData.map((team) =>
    team.id === teamId ? updatedTeam : team
  );

  return copyTeam(updatedTeam);
}

// DELETE TEAM
export function deleteTeam(teamId: string): void {
  const exists = teamData.some((team) => team.id === teamId);

  if (!exists) {
    throw new Error("Team not found.");
  }

  teamData = teamData.filter((team) => team.id !== teamId);
}

// ASSIGN MEMBER
export function assignMember(
  teamId: string,
  userId: string
): Team {
  const team = teamData.find((item) => item.id === teamId);

  if (!team) {
    throw new Error("Team not found.");
  }

  const user = users.find((item) => item.id === userId);

  if (!user) {
    throw new Error("User not found.");
  }

  if (user.departmentId !== team.departmentId) {
    throw new Error(
      "The user must belong to the team's department."
    );
  }

  if (team.memberIds.includes(userId)) {
    return copyTeam(team);
  }

  const updatedTeam: Team = {
    ...team,
    memberIds: [...team.memberIds, userId],
  };

  teamData = teamData.map((item) =>
    item.id === teamId ? updatedTeam : item
  );

  return copyTeam(updatedTeam);
}

// REMOVE MEMBER
export function removeMember(
  teamId: string,
  userId: string
): Team {
  const team = teamData.find((item) => item.id === teamId);

  if (!team) {
    throw new Error("Team not found.");
  }

  if (team.leadId === userId) {
    throw new Error(
      "Assign another team lead before removing this member."
    );
  }

  if (!team.memberIds.includes(userId)) {
    return copyTeam(team);
  }

  const updatedTeam: Team = {
    ...team,
    memberIds: team.memberIds.filter((id) => id !== userId),
  };

  teamData = teamData.map((item) =>
    item.id === teamId ? updatedTeam : item
  );

  return copyTeam(updatedTeam);
}
