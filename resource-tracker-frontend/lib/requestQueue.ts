export type QueuedRequestResource = { id: string };

/** Return the active item when it is still queued, otherwise the next pending item. */
export function getActiveQueuedResource<T extends QueuedRequestResource>(
  queuedResources: T[],
  activeResourceId: string | null,
): T | null {
  return queuedResources.find((resource) => resource.id === activeResourceId) ?? queuedResources[0] ?? null;
}
