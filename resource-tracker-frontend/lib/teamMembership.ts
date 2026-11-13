type TeamLike = { id?: unknown };

function normalizeId(value: unknown): number | undefined {
  const id = typeof value === 'number'
    ? value
    : typeof value === 'string' && value.trim() !== '' ? Number(value) : NaN;
  return Number.isSafeInteger(id) && id > 0 ? id : undefined;
}

export function normalizeTeamIds(teamIds: unknown, teams: unknown): number[] {
  const ids = Array.isArray(teamIds) ? teamIds.map(normalizeId) : [];
  const teamIdsFromTeams = Array.isArray(teams)
    ? teams.flatMap((team: TeamLike) => team && typeof team === 'object' ? [normalizeId(team.id)] : [])
    : [];
  return [...new Set([...ids, ...teamIdsFromTeams].filter((id): id is number => id !== undefined))];
}
