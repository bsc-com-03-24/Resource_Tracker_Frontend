export type VendorOption = {
  id: string;
  name: string;
  status: string;
};

export type VendorFilters = {
  search?: string;
  status?: string;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

function parseVendor(value: unknown): VendorOption {
  if (
    !isRecord(value) ||
    typeof value.id !== "number" ||
    typeof value.name !== "string" ||
    typeof value.status !== "string"
  ) {
    throw new Error("The API returned an invalid vendor record.");
  }

  return {
    id: String(value.id),
    name: value.name.trim(),
    status: value.status,
  };
}

export async function getVendors(
  filters: VendorFilters = {},
): Promise<VendorOption[]> {
  const vendors: VendorOption[] = [];
  let page = 0;
  let totalPages = 1;

  while (page < totalPages) {
    const query = new URLSearchParams({
      page: String(page),
      size: "100",
      sort: "name",
      direction: "asc",
    });
    if (filters.search?.trim()) query.set("search", filters.search.trim());
    if (filters.status) query.set("status", filters.status);

    const endpoint = `/api/v1/vendors?${query}`;
    let response: Response;
    try {
      response = await fetch(endpoint, {
        credentials: "same-origin",
        cache: "no-store",
        headers: { Accept: "application/json" },
      });
    } catch (error) {
      throw new Error(
        `${endpoint}: network error${error instanceof Error ? ` (${error.message})` : ""}`,
      );
    }

    const responseText = await response.text();
    let body: unknown;
    try {
      body = responseText ? JSON.parse(responseText) : undefined;
    } catch {
      throw new Error("The API returned invalid vendor data.");
    }

    if (!response.ok) {
      const message = isRecord(body) && typeof body.message === "string"
        ? body.message
        : isRecord(body) && typeof body.error === "string"
          ? body.error
          : `Unable to load vendors (${response.status}).`;
      throw new Error(`${endpoint} returned ${response.status}: ${message}`);
    }

    if (
      !isRecord(body) ||
      !Array.isArray(body.content) ||
      typeof body.page !== "number" ||
      typeof body.size !== "number" ||
      typeof body.totalElements !== "number" ||
      typeof body.totalPages !== "number"
    ) {
      throw new Error("The API returned an invalid paginated vendor list.");
    }

    totalPages = body.totalPages;
    vendors.push(...body.content.map(parseVendor));
    page += 1;
  }

  return vendors;
}
