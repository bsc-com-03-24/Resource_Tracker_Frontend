'use client';

import { useCallback, useEffect, useState } from 'react';
import type { Resource } from '../../lib/inventory/types';

const STORAGE_PREFIX = 'inventory-team-lead-selection:';

export function useSelectedResources(userId: number) {
  const [selected, setSelected] = useState<Resource[]>([]);
  const storageKey = `${STORAGE_PREFIX}${userId}`;

  useEffect(() => {
    const saved = window.localStorage.getItem(storageKey);
    if (!saved) return;
    try {
      const resources = JSON.parse(saved) as Resource[];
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

  return { selected, toggle, isSelected, deselect: (id: string) => update(selected.filter((resource) => resource.id !== id)) };
}
