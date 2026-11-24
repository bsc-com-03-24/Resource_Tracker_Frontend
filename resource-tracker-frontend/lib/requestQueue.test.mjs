import assert from 'node:assert/strict';
import test from 'node:test';
import { getActiveQueuedResource } from './requestQueue.ts';

test('advances through every inventory resource as each one is added', () => {
  const resources = [
    { id: 'resource-1', type: 'INTERNAL' },
    { id: 'resource-2', type: 'EXTERNAL' },
    { id: 'resource-3', type: 'INTERNAL' },
  ];
  const added = new Set();
  let activeId = resources[0].id;
  const seen = [];

  while (true) {
    const active = getActiveQueuedResource(resources.filter((resource) => !added.has(resource.id)), activeId);
    if (!active) break;
    seen.push(active.id);
    added.add(active.id);
    activeId = active.id;
  }

  assert.deepEqual(seen, ['resource-1', 'resource-2', 'resource-3']);
});

test('uses the first pending resource when the prior active item was removed from the queue', () => {
  const active = getActiveQueuedResource([{ id: 'resource-2' }, { id: 'resource-3' }], 'resource-1');
  assert.equal(active?.id, 'resource-2');
});
