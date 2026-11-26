import assert from "node:assert/strict";
import test from "node:test";
import {
  addResource,
  correctInventory,
  fetchResource,
  registerResourceAssets,
} from "./api.ts";

const manager = { role: "managing_director" };

test("creates individual resources without an aggregate opening quantity", async () => {
  const originalFetch = globalThis.fetch;
  let requestBody;
  globalThis.fetch = async (_url, init) => {
    requestBody = JSON.parse(init.body);
    return new Response(JSON.stringify({
      id: 12,
      code: "LAP-001",
      name: "Laptop",
      type: "INTERNAL",
      trackingMethod: "INDIVIDUAL",
      quantity: null,
    }), { status: 201 });
  };

  try {
    await addResource({
      name: "Laptop",
      type: "INTERNAL",
      trackingMethod: "INDIVIDUAL",
      category: "EQUIPMENT",
      unitOfMeasure: "unit",
    }, manager);

    assert.equal(requestBody.trackingMethod, "INDIVIDUAL");
    assert.equal("quantity" in requestBody, false);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("registers physical asset identifiers through the assets endpoint", async () => {
  const originalFetch = globalThis.fetch;
  let url;
  let requestBody;
  globalThis.fetch = async (requestUrl, init) => {
    url = String(requestUrl);
    requestBody = JSON.parse(init.body);
    return new Response(JSON.stringify([{
      id: 101,
      resourceId: 12,
      assetCode: "LAP-101",
      serialNumber: "SN-101",
      status: "AVAILABLE",
      location: "Office",
      assignedUserId: null,
      createdAt: null,
    }]), { status: 200 });
  };

  try {
    const assets = await registerResourceAssets("12", [{
      assetCode: " LAP-101 ",
      serialNumber: " SN-101 ",
      location: " Office ",
    }], manager);

    assert.equal(url, "/api/v1/resources/12/assets");
    assert.deepEqual(requestBody, [{
      assetCode: "LAP-101",
      serialNumber: "SN-101",
      location: "Office",
    }]);
    assert.equal(assets[0].id, 101);
    assert.equal(assets[0].status, "AVAILABLE");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("loads individual assets and their unified movement history", async () => {
  const originalFetch = globalThis.fetch;
  const requests = [];
  globalThis.fetch = async (requestUrl) => {
    const url = String(requestUrl);
    requests.push(url);
    const body = url.endsWith("/resources/12")
      ? {
          id: 12,
          name: "Laptop",
          type: "INTERNAL",
          trackingMethod: "INDIVIDUAL",
          quantity: null,
          availableQuantity: 1,
          assetCounts: {
            totalRegistered: 1,
            available: 1,
            reserved: 0,
            issued: 0,
            damaged: 0,
            missing: 0,
            disposed: 0,
            returnPending: 0,
          },
        }
      : url.endsWith("/resources/12/assets")
        ? [{
            id: 101,
            resourceId: 12,
            assetCode: "LAP-101",
            serialNumber: "SN-101",
            status: "AVAILABLE",
            location: "Office",
            assignedUserId: null,
            createdAt: null,
          }]
        : [{
            movementId: 4,
            movementType: "REGISTERED",
            quantity: 0,
            movementDate: "2026-11-27T00:00:00Z",
            assetId: 101,
            assetCode: "LAP-101",
            reason: "Initial registration",
            newAssetStatus: "AVAILABLE",
          }];
    return new Response(JSON.stringify(body), { status: 200 });
  };

  try {
    const result = await fetchResource("12");
    assert.deepEqual(requests.sort(), [
      "/api/v1/resources/12",
      "/api/v1/resources/12/assets",
      "/api/v1/resources/12/movement-history",
    ]);
    assert.equal(result.resource.trackingMethod, "INDIVIDUAL");
    assert.equal(result.resource.total, 1);
    assert.equal(result.assets[0].assetCode, "LAP-101");
    assert.equal(result.history[0].assetCode, "LAP-101");
    assert.equal(result.history[0].type, "REGISTERED");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("corrects individual assets with the tracking-aware PUT request", async () => {
  const originalFetch = globalThis.fetch;
  const requests = [];
  globalThis.fetch = async (requestUrl, init) => {
    const url = String(requestUrl);
    requests.push({ url, method: init?.method ?? "GET", body: init?.body });
    const body = url.endsWith("/corrections")
      ? { resourceId: 12, trackingMethod: "INDIVIDUAL", assets: [] }
      : { id: 12, name: "Laptop", type: "INTERNAL", trackingMethod: "INDIVIDUAL" };
    return new Response(JSON.stringify(body), { status: 200 });
  };

  try {
    await correctInventory("12", {
      trackingMethod: "INDIVIDUAL",
      assets: [{ assetId: 101, status: "MISSING" }],
      reason: "Not found during stocktake",
    }, manager);

    assert.equal(requests[0].method, "PUT");
    assert.equal(requests[0].url, "/api/v1/resources/12/corrections");
    assert.deepEqual(JSON.parse(requests[0].body), {
      assets: [{ assetId: 101, status: "MISSING" }],
      reason: "Not found during stocktake",
    });
  } finally {
    globalThis.fetch = originalFetch;
  }
});
