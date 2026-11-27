import assert from 'node:assert/strict';
import test from 'node:test';
import { requestFormValidation, requestValidationSummary } from './requestFormValidation.ts';

const resources = [{ id: 'r1', name: 'Laptop', type: 'INTERNAL', available: 8 }];
const teams = [{ id: 4, name: 'Team' }];
const projects = [{ id: '9', name: 'Project', teamId: 4 }];
const valid = {
  resourceName: 'Laptop', resourceId: 'r1', resourceSource: 'internal', projectId: '9', teamId: '4',
  justification: 'Operational', fulfilmentPreference: 'Delivery', requestedDurationDays: '5', description: 'Need for work',
  quantity: '2', requiredDate: new Date().toLocaleDateString('en-CA'),
};

test('validates each required field and names it in the summary', () => {
  const errors = requestFormValidation({ ...valid, requestedDurationDays: '', projectId: '999', teamId: '0', quantity: '99' }, 'IT', resources, undefined, teams, projects);
  assert.match(errors.requestedDurationDays, /whole number/);
  assert.match(errors.projectId, /assigned to the selected team/);
  assert.match(errors.teamId, /profile membership/);
  assert.match(errors.quantity, /8 available/);
  const summary = requestValidationSummary(errors);
  assert.match(summary, /Requested Duration \(Days\):/);
  assert.match(summary, /Project:/);
  assert.match(summary, /Team:/);
  assert.match(summary, /Quantity:/);
});

test('accepts valid internal request data and returns no summary', () => {
  const errors = requestFormValidation(valid, 'IT', resources, undefined, teams, projects);
  assert.deepEqual(errors, {});
  assert.equal(requestValidationSummary(errors), null);
});

test('duration and fulfilment preference are conditional for external resources', () => {
  const external = { ...valid, resourceId: 'external1', resourceSource: 'external', requestedDurationDays: '', fulfilmentPreference: '', unitPrice: '0', category: 'OTHER', unitOfMeasure: 'unit' };
  const errors = requestFormValidation(external, 'IT', [{ id: 'external1', name: 'External laptop', type: 'EXTERNAL', available: 0 }], undefined, teams, projects);
  assert.equal(errors.requestedDurationDays, undefined);
  assert.equal(errors.fulfilmentPreference, undefined);
  assert.match(errors.vendorId, /Choose a vendor/);
  assert.match(requestValidationSummary(errors), /Vendor:/);
});

test('accepts zero in fields where zero is valid and rejects it for positive IDs', () => {
  const errors = requestFormValidation({ ...valid, teamId: '0', quantity: '0' }, 'IT', resources, undefined, teams, projects);
  assert.match(errors.teamId, /profile membership/);
  assert.match(errors.quantity, /8 available/);
  assert.equal(requestValidationSummary({}), null);
});
