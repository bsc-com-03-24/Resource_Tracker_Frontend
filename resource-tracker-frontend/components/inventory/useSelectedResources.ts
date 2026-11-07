'use client';

import { useCallback, useEffect, useState } from 'react';
import type { Resource } from '../../lib/inventory/types';

const STORAGE_PREFIX = 'inventory-team-lead-selection:';
const HANDOFF_PREFIX = 'inventory-team-lead-request-handoff:';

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
    window.sessionStorage.setItem(`${HANDOFF_PREFIX}${userId}`, JSON.stringify(selected));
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
  const [resources, setResources] = useState<Resource[]>([]);
  const storageKey = `${HANDOFF_PREFIX}${userId}`;

  useEffect(() => {
    const saved = window.sessionStorage.getItem(storageKey);
    if (!saved) return;
    try {
      const handoff = JSON.parse(saved) as Resource[];
      // Restore the one-time handoff from session storage after mount.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (Array.isArray(handoff)) setResources(handoff);
      window.sessionStorage.removeItem(storageKey);
    } catch {
      window.sessionStorage.removeItem(storageKey);
    }
  }, [storageKey]);

  return resources;
}
