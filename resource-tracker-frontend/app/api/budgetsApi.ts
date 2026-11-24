export type BudgetPeriodType = "MONTHLY" | "QUARTERLY" | "ANNUAL";

export type BudgetRecord = {
  id: number;
  departmentId: number;
  periodType: BudgetPeriodType;
  periodStart: string;
  periodEnd: string;
  amount: number;
  committedAmount: number;
  remaining: number;
  active: boolean;
};

export type CreateBudgetInput = {
  departmentId: number;
  periodType: BudgetPeriodType;
  periodStart: string;
  periodEnd: string;
  amount: number;
  active: boolean;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const isBudgetPeriodType = (value: unknown): value is BudgetPeriodType =>
  value === "MONTHLY" || value === "QUARTERLY" || value === "ANNUAL";

export class BudgetApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "BudgetApiError";
  }
}

function parseBudget(value: unknown): BudgetRecord {
  if (
    !isRecord(value) ||
    typeof value.id !== "number" ||
    typeof value.departmentId !== "number" ||
    !isBudgetPeriodType(value.periodType) ||
    typeof value.periodStart !== "string" ||
    typeof value.periodEnd !== "string" ||
    typeof value.amount !== "number" ||
    typeof value.committedAmount !== "number" ||
    typeof value.remaining !== "number" ||
    typeof value.active !== "boolean"
  ) {
    throw new Error("The API returned an invalid budget record.");
  }

  return {
    id: value.id,
    departmentId: value.departmentId,
    periodType: value.periodType,
    periodStart: value.periodStart,
    periodEnd: value.periodEnd,
    amount: value.amount,
    committedAmount: value.committedAmount,
    remaining: value.remaining,
    active: value.active,
  };
}

async function request(path: string, init?: RequestInit): Promise<unknown> {
  const endpoint = `/api/v1${path}`;
  let response: Response;
  try {
    response = await fetch(endpoint, {
      ...init,
      credentials: "same-origin",
      cache: "no-store",
      headers: {
        Accept: "application/json",
        ...(init?.body ? { "Content-Type": "application/json" } : {}),
        ...init?.headers,
      },
    });
  } catch (error) {
    throw new Error(
      `${endpoint}: network error${error instanceof Error ? ` (${error.message})` : ""}`,
    );
  }

  const text = await response.text();
  let body: unknown;
  try {
    body = text ? JSON.parse(text) : undefined;
  } catch {
    body = undefined;
  }

  if (!response.ok) {
    const message = isRecord(body) && typeof body.message === "string"
      ? body.message
      : isRecord(body) && typeof body.error === "string"
        ? body.error
        : `Budget request failed (${response.status}).`;
    const details =
      isRecord(body) && Array.isArray(body.details)
        ? body.details.filter((detail): detail is string => typeof detail === "string")
        : [];
    throw new BudgetApiError(
      `${endpoint} returned ${response.status}: ${message}${details.length ? ` ${details.join(" ")}` : ""}`,
      response.status,
    );
  }

  return body;
}

export async function getBudgets(departmentId?: number): Promise<BudgetRecord[]> {
  const query = new URLSearchParams();
  if (departmentId !== undefined) query.set("departmentId", String(departmentId));
  const queryString = query.toString();
  const result = await request(`/budgets${queryString ? `?${queryString}` : ""}`);

  if (Array.isArray(result)) return result.map(parseBudget);
  if (isRecord(result) && Array.isArray(result.content)) {
    return result.content.map(parseBudget);
  }
  if (isRecord(result) && typeof result.id === "number") {
    return [parseBudget(result)];
  }
  throw new Error("The API returned an invalid budgets response.");
}

export async function createBudget(input: CreateBudgetInput): Promise<BudgetRecord> {
  return parseBudget(
    await request("/budgets", {
      method: "POST",
      body: JSON.stringify(input),
    }),
  );
}
