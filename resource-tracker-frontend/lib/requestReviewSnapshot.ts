import type { RequestInput, ResourceRequest } from '@/types/request';

export type RequestReviewSnapshot = {
  requestNumber: string;
  teamId: string;
  team: string;
  projectId: string;
  project: string;
  description: string;
  justification: string;
  requiredDate: string;
  requestDate: string;
  requestedLineItems: NonNullable<ResourceRequest['requestedLineItems']>;
};

export function requestReviewSnapshotKey(requestId: string): string {
  return `request-review-snapshot:${requestId}`;
}

export function createRequestReviewSnapshot(
  input: RequestInput,
  created: ResourceRequest,
  requestDate = new Date().toISOString(),
): RequestReviewSnapshot {
  return {
    requestNumber: created.requestNumber ?? '',
    teamId: input.teamId,
    team: input.team,
    projectId: input.projectId,
    project: input.project,
    description: input.description,
    justification: input.justification,
    requiredDate: input.requiredDate,
    requestDate: created.createdAt || created.date || requestDate,
    requestedLineItems: input.requestedLineItems ?? [],
  };
}

export function parseRequestReviewSnapshot(value: string | null): RequestReviewSnapshot | null {
  if (!value) return null;
  try {
    const parsed: unknown = JSON.parse(value);
    if (typeof parsed !== 'object' || parsed === null) return null;
    const snapshot = parsed as Partial<RequestReviewSnapshot>;
    if (
      typeof snapshot.team !== 'string' || typeof snapshot.project !== 'string' ||
      typeof snapshot.description !== 'string' || typeof snapshot.justification !== 'string' ||
      !Array.isArray(snapshot.requestedLineItems)
    ) return null;
    return snapshot as RequestReviewSnapshot;
  } catch {
    return null;
  }
}

export function applyRequestReviewSnapshot(
  request: ResourceRequest,
  snapshot: RequestReviewSnapshot,
): ResourceRequest {
  const requestedLineItems = snapshot.requestedLineItems.length
    ? snapshot.requestedLineItems.map((item, index) => ({
        ...item,
        lineItemId: request.requestedLineItems?.[index]?.lineItemId ?? item.lineItemId,
      }))
    : request.requestedLineItems;
  return {
    ...request,
    requestNumber: request.requestNumber || snapshot.requestNumber,
    teamId: snapshot.teamId || request.teamId,
    team: snapshot.team || request.team,
    projectId: snapshot.projectId || request.projectId,
    project: snapshot.project || request.project,
    description: snapshot.description || request.description,
    justification: (snapshot.justification || request.justification) as ResourceRequest['justification'],
    requiredDate: snapshot.requiredDate || request.requiredDate,
    date: request.date || snapshot.requestDate.slice(0, 10),
    requestedLineItems,
    itemDescription: requestedLineItems?.[0]?.name || request.itemDescription,
  };
}
