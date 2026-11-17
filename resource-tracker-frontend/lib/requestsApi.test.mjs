import assert from 'node:assert/strict';
import test from 'node:test';
import { createRequest, getRequest } from './requestsApi.ts';

test('posts the backend request shape for multiple internal resources', async () => {
  const originalFetch = globalThis.fetch;
  let sentBody;
  globalThis.fetch = async (_url, init) => {
    sentBody = JSON.parse(init.body);
    return new Response(JSON.stringify({ requestId: 12, status: 'PENDING', lineItems: [] }), {
      status: 201,
      headers: { 'Content-Type': 'application/json' },
    });
  };

  try {
    await createRequest({ payload: {
      teamId: 3,
      projectId: 12,
      justification: 'Replacement: Design team laptops',
      requiredDate: '2026-11-20',
      lineItems: [
        { resourceId: 7, quantity: 4, requestedDurationDays: 30 },
        { resourceId: 9, quantity: 2, requestedDurationDays: 14 },
      ],
    } });

    assert.deepEqual(sentBody, {
      teamId: 3,
      projectId: 12,
      justification: 'Replacement: Design team laptops',
      requiredDate: '2026-11-20',
      lineItems: [
        { resourceId: 7, quantity: 4, requestedDurationDays: 30 },
        { resourceId: 9, quantity: 2, requestedDurationDays: 14 },
      ],
    });
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('maps review details and each requested resource from the backend response', async () => {
  const originalFetch = globalThis.fetch;
  const backendRequest = {
    requestId: 12,
    requestNumber: 'REQ-2026-000012',
    status: 'PENDING',
    teamId: 3,
    projectId: 12,
    justification: 'Replacement: Laptops for the design team',
    requiredDate: '2026-11-20',
    createdAt: '2026-11-16T10:30:00Z',
    priority: 'MEDIUM',
    lineItems: [
      { lineItemId: 1, resourceId: 7, resourceName: 'Brave Software', quantity: 4, requestedDurationDays: 30 },
      { lineItemId: 2, resourceId: 9, resourceName: 'Thinkpad laptops', quantity: 2, requestedDurationDays: 14 },
    ],
  };
  globalThis.fetch = async (url) => new Response(JSON.stringify(String(url).endsWith('/history') ? [] : backendRequest), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });

  try {
    const request = await getRequest('12');
    assert.equal(request?.requestNumber, 'REQ-2026-000012');
    assert.equal(request?.description, 'Laptops for the design team');
    assert.equal(request?.justification, 'Replacement');
    assert.equal(request?.teamId, '3');
    assert.equal(request?.projectId, '12');
    assert.equal(request?.date, '2026-11-16');
    assert.deepEqual(request?.requestedLineItems?.map(({ name, quantity }) => ({ name, quantity })), [
      { name: 'Brave Software', quantity: 4 },
      { name: 'Thinkpad laptops', quantity: 2 },
    ]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('resolves resource names by ID and uses request history as the request-date fallback', async () => {
  const originalFetch = globalThis.fetch;
  const backendRequest = {
    requestId: 13,
    requestNumber: 'REQ-2026-000013',
    status: 'PENDING',
    lineItems: [
      { lineItemId: 5, resource_id: 7, quantity: 7 },
      { lineItemId: 6, resource_id: 9, quantity: 10 },
    ],
    payload: {
      teamId: 3,
      projectId: 12,
      lineItems: [
        { resourceId: 7, requestedDurationDays: 30 },
        { resourceId: 9, requestedDurationDays: 14 },
      ],
    },
  };
  globalThis.fetch = async (url) => {
    const path = String(url);
    const body = path.endsWith('/history')
      ? [{ eventType: 'REQUEST_CREATED', createdAt: '2026-11-16T09:53:12Z' }]
      : path.endsWith('/resources/7')
        ? { id: 7, name: 'Brave Software', type: 'INTERNAL', quantity: 20 }
        : path.endsWith('/resources/9')
          ? { id: 9, name: 'Thinkpad laptops', type: 'INTERNAL', quantity: 20 }
          : backendRequest;
    return new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } });
  };

  try {
    const request = await getRequest('13');
    assert.equal(request?.teamId, '3');
    assert.equal(request?.projectId, '12');
    assert.equal(request?.date, '2026-11-16');
    assert.deepEqual(request?.requestedLineItems?.map(({ name, quantity }) => ({ name, quantity })), [
      { name: 'Brave Software', quantity: 7 },
      { name: 'Thinkpad laptops', quantity: 10 },
    ]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
