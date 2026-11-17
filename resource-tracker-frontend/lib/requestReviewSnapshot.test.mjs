import assert from 'node:assert/strict';
import test from 'node:test';
import {
  applyRequestReviewSnapshot,
  createRequestReviewSnapshot,
  parseRequestReviewSnapshot,
} from './requestReviewSnapshot.ts';

test('preserves the submitted names, description, quantities, and request date for review after reload', () => {
  const input = {
    teamId: '3', team: 'Design Team', projectId: '12', project: 'Website refresh',
    description: 'Laptops for the design team', justification: 'Replacement', requiredDate: '2026-11-20',
    requestedLineItems: [
      { lineItemId: null, resourceId: '7', name: 'Brave Software', quantity: 7 },
      { lineItemId: null, resourceId: '9', name: 'Thinkpad laptops', quantity: 10 },
    ],
  };
  const created = { id: '12', requestNumber: 'REQ-12', createdAt: '', date: '' };
  const serialized = JSON.stringify(createRequestReviewSnapshot(input, created, '2026-11-16T09:53:12Z'));
  const snapshot = parseRequestReviewSnapshot(serialized);
  const reviewed = applyRequestReviewSnapshot({
    ...created,
    itemDescription: 'Resource', description: '', justification: '', quantity: 17,
    resourceId: '', resourceSource: 'internal', manufacturer: '', vendorId: '', vendor: '',
    projectId: '', project: '', teamId: '', team: '', department: '', fulfilmentPreference: 'Internal request',
    requiredDate: '', date: '', status: 'pending', requester: '', assignedApprover: '', comments: [], history: [],
    createdAt: '',
  }, snapshot);

  assert.equal(reviewed.team, 'Design Team');
  assert.equal(reviewed.project, 'Website refresh');
  assert.equal(reviewed.description, 'Laptops for the design team');
  assert.equal(reviewed.justification, 'Replacement');
  assert.equal(reviewed.date, '2026-11-16');
  assert.deepEqual(reviewed.requestedLineItems?.map(({ name, quantity }) => ({ name, quantity })), [
    { name: 'Brave Software', quantity: 7 },
    { name: 'Thinkpad laptops', quantity: 10 },
  ]);
});
