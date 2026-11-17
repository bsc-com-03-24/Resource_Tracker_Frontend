type DraftResource = {
  inventoryResourceId?: unknown;
  queueResourceId?: unknown;
};

/** Keep only handoff IDs that are already represented by a line item in the saved draft. */
export function reconcileAddedRequestResourceIds(
  savedAddedIds: string | null,
  savedDraft: string | null,
): Set<string> {
  if (!savedAddedIds || !savedDraft) return new Set();

  try {
    const added: unknown = JSON.parse(savedAddedIds);
    const draft: unknown = JSON.parse(savedDraft);
    if (!Array.isArray(added) || typeof draft !== "object" || draft === null) return new Set();

    const draftResources = (draft as { requestResources?: unknown }).requestResources;
    if (!Array.isArray(draftResources)) return new Set();

    const representedResourceIds = new Set(
      draftResources.flatMap((value) => {
        if (typeof value !== "object" || value === null) return [];
        const resource = value as DraftResource;
        const id = typeof resource.queueResourceId === "string"
          ? resource.queueResourceId
          : resource.inventoryResourceId;
        return typeof id === "string" ? [id] : [];
      }),
    );

    return new Set(added.filter((id): id is string => typeof id === "string" && representedResourceIds.has(id)));
  } catch {
    return new Set();
  }
}
