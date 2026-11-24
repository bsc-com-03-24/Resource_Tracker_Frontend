import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizeTeamIds } from './teamMembership.ts';

test('keeps populated teamIds and normalizes and deduplicates IDs', () => {
  assert.deepEqual(
    normalizeTeamIds([4, '4', '7', 0, 'invalid'], [{ id: 7 }, { id: 9 }]),
    [4, 7, 9],
  );
});

test('uses teams[].id when teamIds is empty', () => {
  assert.deepEqual(normalizeTeamIds([], [{ id: 4, name: 'Logistics Team' }]), [4]);
});
