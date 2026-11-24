import assert from 'node:assert/strict';
import test from 'node:test';
import { reconcileAddedRequestResourceIds } from './requestHandoff.ts';

test('ignores stale added IDs for resources absent from the current request draft', () => {
  const savedAddedIds = JSON.stringify(['brave-software', 'thinkpad', 'vehicles']);
  const savedDraft = JSON.stringify({
    requestResources: [{ inventoryResourceId: 'old-laptop' }],
  });

  assert.deepEqual(reconcileAddedRequestResourceIds(savedAddedIds, savedDraft), new Set());
});

test('keeps only queue items already represented in the draft, including external resources', () => {
  const savedAddedIds = JSON.stringify(['internal-1', 'external-2', 'stale-3']);
  const savedDraft = JSON.stringify({
    requestResources: [
      { inventoryResourceId: 'internal-1' },
      { inventoryResourceId: null, queueResourceId: 'external-2' },
    ],
  });

  assert.deepEqual(reconcileAddedRequestResourceIds(savedAddedIds, savedDraft), new Set(['internal-1', 'external-2']));
});
