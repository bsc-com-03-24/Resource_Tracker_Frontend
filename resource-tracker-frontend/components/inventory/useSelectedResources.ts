'use client';

import { useCallback, useEffect, useState } from 'react';
import type { Resource } from '../../lib/inventory/types';

const STORAGE_PREFIX = 'inventory-team-lead-selection:';
const HANDOFF_PREFIX = 'inventory-team-lead-request-handoff:';
const ADDED_PREFIX = 'inventory-team-lead-request-added:';

export function getRequestHandoffKey(userId: number) {
  return `${HANDOFF_PREFIX}${userId}`;
}

export function getAddedRequestResourcesKey(userId: number) {
  return `${ADDED_PREFIX}${userId}`;
}

export function saveRequestHandoff(userId: number, resources: Resource[]) {
  window.sessionStorage.setItem(getRequestHandoffKey(userId), JSON.stringify(resources));
}

export function useSelectedResources(userId: number) {
  const [selected, setSelected] = useState<Resource[]>([]);
  const storageKey = `${STORAGE_PREFIX}${userId}`;

  useEffect(() => {
    const saved = window.localStorage.getItem(storageKey);
    if (!saved) return;
    try {
      const resources = JSON.parse(saved) as Resource[];
      // Restore the user's persisted selection after the browser has mounted.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (Array.isArray(resources)) setSelected(resources);
    } catch {
      window.localStorage.removeItem(storageKey);
    }
  }, [storageKey]);

  const update = useCallback(
    (resources: Resource[]) => {
      setSelected(resources);
      window.localStorage.setItem(storageKey, JSON.stringify(resources));
    },
    [storageKey]
  );

  const toggle = useCallback(
    (resource: Resource) => {
      update(
        selected.some((item) => item.id === resource.id)
          ? selected.filter((item) => item.id !== resource.id)
          : [...selected, resource]
      );
    },
    [selected, update]
  );

  const isSelected = useCallback(
    (id: string) => selected.some((resource) => resource.id === id),
    [selected]
  );

  const sendToRequest = useCallback(() => {
    const handoffKey = getRequestHandoffKey(userId);
    const savedHandoff = window.sessionStorage.getItem(handoffKey);
    let existing: Resource[] = [];
    if (savedHandoff) {
      try {
        const parsed: unknown = JSON.parse(savedHandoff);
        if (Array.isArray(parsed)) existing = parsed as Resource[];
      } catch {
        window.sessionStorage.removeItem(handoffKey);
      }
    }
    const merged = [...existing];
    for (const resource of selected) {
      if (!merged.some((item) => item.id === resource.id)) merged.push(resource);
    }
    saveRequestHandoff(userId, merged);
    update([]);
  }, [selected, update, userId]);

  return {
    selected,
    toggle,
    isSelected,
    sendToRequest,
    deselect: (id: string) => update(selected.filter((resource) => resource.id !== id)),
  };
}

export function useRequestHandoff(userId: number) {
  const storageKey = `${HANDOFF_PREFIX}${userId}`;
  const [resources, setResources] = useState<Resource[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const saved = window.sessionStorage.getItem(storageKey);
    if (!saved) {
      setLoaded(true);
      return;
    }
    try {
      const handoff = JSON.parse(saved) as Resource[];
      // Restore the one-time handoff from session storage after mount.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (Array.isArray(handoff)) setResources(handoff);
    } catch {
      window.sessionStorage.removeItem(storageKey);
    }
    setLoaded(true);
  }, [storageKey]);

  return { resources, loaded };
}
