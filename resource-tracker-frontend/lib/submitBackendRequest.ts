
export type ResourceCategory =
  | "CONSUMABLE"
  | "EQUIPMENT"
  | "SOFTWARE"
  | "OTHER";

export type FulfillmentPreference = "INTERNAL" | "EXTERNAL";

export interface BackendRequestInput {
  teamId: number;
  projectId: number;
  vendorId: number | null;
  justification: string;
  requiredDate: string;
  lineItems: {
    resourceId: number | null;
    description: string;
    manufacturer: string;
    unitPrice: number;
    quantity: number;
    category: ResourceCategory;
    batchNumber: string | null;
    unitOfMeasure: string | null;
    fulfillmentPreference: FulfillmentPreference;
  }[];
}

export async function submitBackendRequest(
  input: BackendRequestInput
) {
  const response = await fetch("/api/requests", {
    method: "POST",
    credentials: "same-origin",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(input),
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      data?.message || `Request submission failed (${response.status})`
    );
  }

  return data;
}
