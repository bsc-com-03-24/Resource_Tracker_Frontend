import assert from 'node:assert/strict';
import test from 'node:test';
import { createRequest, getRequest, getRequests } from './requestsApi.ts';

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

test('loads actual names for manager list rows from request details and retains external descriptions', async () => {
  const originalFetch = globalThis.fetch;
  const listRequest = {
    requestId: 21,
    status: 'PENDING',
    createdAt: '2026-11-20T10:00:00Z',
    lineItems: [{ lineItemId: 11, resource_id: 7, quantity: 2 }],
  };
  const externalRequest = {
    requestId: 22,
    status: 'PENDING',
    createdAt: '2026-11-20T10:01:00Z',
    lineItems: [{ lineItemId: 12, type: 'EXTERNAL', description: 'Portable generator', quantity: 1 }],
  };
  globalThis.fetch = async (url) => {
    const path = String(url);
    let body;
    if (path.includes('/requests?')) {
      body = { content: [listRequest, externalRequest], page: 0, size: 100, totalElements: 2, totalPages: 1 };
    } else if (path.endsWith('/requests/21')) {
      body = listRequest;
    } else if (path.endsWith('/resources/7')) {
      body = { id: 7, name: 'Workstation laptop' };
    } else if (path.endsWith('/history')) {
      body = [];
    } else {
      throw new Error(`Unexpected request: ${path}`);
    }
    return new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } });
  };

  try {
    const requests = await getRequests();
    assert.deepEqual(requests.map(({ status, itemDescription }) => ({ status, itemDescription })), [
      { status: 'pending', itemDescription: 'Workstation laptop' },
      { status: 'pending', itemDescription: 'Portable generator' },
    ]);
    assert.equal(requests[0].requestedLineItems?.[0].resourceId, '7');
  } finally {
    globalThis.fetch = originalFetch;
  }
});
