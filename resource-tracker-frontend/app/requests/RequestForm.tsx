"use client";

import { ChangeEvent, FormEvent, ReactNode, useEffect, useState } from "react";
import { getTeams } from "@/lib/api";
import { fetchResources } from "@/lib/inventory/api";
import type { Resource } from "@/lib/inventory/types";
import { getProjects, getVendors, type ProjectOption, type VendorOption } from "@/lib/requestReference";
import type { Team } from "@/lib/types";
import type { SessionUser } from "@/lib/useCurrentUser";
import {
  FULFILMENT_PREFERENCES,
  JUSTIFICATIONS,
  type FulfilmentPreference,
  type Justification,
  type RequestInput,
  type RequestPayload,
  type ResourceSource,
} from "@/types/request";

// Internal stock request. Every field is a dropdown filled from the system's data,
// except the description (typed) and the required date (date picker).

type FormState = {
  resourceName: string;
  resourceId: string;
  resourceSource: ResourceSource | "";
  manufacturer: string;
  vendorId: string;
  quantity: string;
  requiredDate: string;
  projectId: string;
  teamId: string;
  justification: string;
  fulfilmentPreference: string;
  description: string;
  unitPrice: string;
  category: string;
  batchNumber: string;
  unitOfMeasure: string;
};

type FieldName = keyof FormState | "department";
type Errors = Partial<Record<FieldName, string>>;
type AnyChange = ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>;
type Refs = { resources: Resource[]; projects: ProjectOption[]; vendors: VendorOption[]; teams: Team[] };

const MAX_QUANTITY_CHOICES = 100;

function today(): string {
  return new Date().toLocaleDateString("en-CA"); // local date as YYYY-MM-DD
}

function numericId(value: string, label: string): number {
  const direct = Number(value.trim());
  if (Number.isInteger(direct) && direct > 0) return direct;

  const suffix = value.match(/\d+/)?.[0];
  if (suffix) return Number(suffix);
  throw new Error(`${label} must be a positive number.`);
}

// When editing, the original resource may not be in the list this user can see
function withFallback(list: Resource[], initial?: Partial<RequestInput>): Resource[] {
  if (!initial?.resourceId || list.some((r) => r.id === initial.resourceId)) return list;
  return [
    ...list,
    {
      id: initial.resourceId,
      name: initial.itemDescription ?? initial.resourceId,
      category: "",
      manufacturer: initial.manufacturer ?? "",
      batchNumber: "",
      total: initial.quantity ?? 0,
      available: initial.quantity ?? 0,
      reorderLevel: 0,
      department: initial.department ?? "",
      updatedAt: "",
    },
  ];
}

function validate(v: FormState, department: string, resources: Resource[], initialDate?: string): Errors {
  const e: Errors = {};
  const res = resources.find((r) => r.id === v.resourceId);
  if (!v.resourceName.trim()) e.resourceName = "Enter a resource.";
  if (!v.resourceSource) e.resourceName = "Enter a resource.";
  if (!v.manufacturer.trim()) e.manufacturer = "Enter a manufacturer.";
  if (!v.projectId.trim()) e.projectId = "Enter a project ID.";
  if (!v.teamId.trim()) e.teamId = "Enter a team ID.";
  if (v.resourceSource === "external") {
    const unitPrice = Number(v.unitPrice);
    if (!v.unitPrice || !Number.isFinite(unitPrice) || unitPrice < 0) e.unitPrice = "Enter a valid unit price.";
    if (!v.category.trim()) e.category = "Enter a category.";
    if (!v.unitOfMeasure.trim()) e.unitOfMeasure = "Enter a unit of measure.";
  }
  if (!v.justification) e.justification = "Choose a justification.";
  if (v.resourceSource === "internal" && !v.fulfilmentPreference) e.fulfilmentPreference = "Choose a fulfilment preference.";
  if (v.description.trim().length < 3) e.description = "Describe what you need and why.";

  const q = Number(v.quantity);
  if (!v.quantity) {
    e.quantity = v.resourceName.trim() ? "Choose a quantity." : "Choose a resource first.";
  } else if (res && (!Number.isInteger(q) || q < 1 || q > res.available)) {
    e.quantity = `Only ${res.available} available.`;
  } else if (!res && (!Number.isInteger(q) || q < 1)) {
    e.quantity = "Enter a whole number greater than zero.";
  }

  if (!v.requiredDate) e.requiredDate = "Choose the date you need it by.";
  else if (v.requiredDate < today() && v.requiredDate !== initialDate) {
    e.requiredDate = "Choose today or a later date.";
  }

  if (!department.trim()) e.department = "Your department is missing. Contact an administrator.";
  return e;
}

function Field({
  label,
  htmlFor,
  error,
  hint,
  wide,
  children,
}: {
  label: string;
  htmlFor: string;
  error?: string;
  hint?: string;
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <div className={wide ? "sm:col-span-2" : undefined}>
      <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-semibold text-stone-900">
        {label} <span className="text-red-700">*</span>
      </label>
      {children}
      {error ? (
        <p role="alert" className="mt-1.5 text-sm text-red-700">
          {error}
        </p>
      ) : (
        hint && <p className="mt-1.5 text-sm text-stone-600">{hint}</p>
      )}
    </div>
  );
}

const base =
  "w-full rounded-lg border px-4 py-3 text-base text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-teal-950";
const readOnlyClass = `${base} cursor-not-allowed border-stone-300 bg-stone-200 text-stone-600`;

interface Props {
  user: SessionUser;
  /** Pre-filled values when editing a request */
  initial?: Partial<RequestInput>;
  submitLabel?: string;
  onSubmit: (input: RequestInput) => Promise<void>;
  onCancel: () => void;
}

export default function RequestForm({
  user,
  initial,
  submitLabel = "Submit Request",
  onSubmit,
  onCancel,
}: Props) {
  const department = initial?.department ?? user.department ?? "";

  const [refs, setRefs] = useState<Refs | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [values, setValues] = useState<FormState>({
    resourceName: initial?.itemDescription ?? "",
    resourceId: initial?.resourceId ?? "",
    resourceSource: initial?.resourceSource ?? (initial?.resourceId ? "internal" : ""),
    manufacturer: initial?.manufacturer ?? "",
    vendorId: initial?.vendorId ?? "",
    quantity: initial?.quantity ? String(initial.quantity) : "",
    requiredDate: initial?.requiredDate ?? "",
    projectId: initial?.projectId ?? "",
    teamId: initial?.teamId ?? "",
    justification: initial?.justification ?? "",
    fulfilmentPreference: initial?.fulfilmentPreference ?? "",
    description: initial?.description ?? "",
    unitPrice: initial?.unitPrice != null ? String(initial.unitPrice) : "",
    category: initial?.category ?? "",
    batchNumber: initial?.batchNumber ?? "",
    unitOfMeasure: initial?.unitOfMeasure ?? "unit",
  });
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // The dropdown contents come from the system's data (Inventory, Teams, Projects, Vendors)
  useEffect(() => {
    let cancelled = false;
    Promise.all([
      fetchResources({ q: "", category: "", department: "", lowStock: false, page: 1, pageSize: 100 }, user),
      getProjects(department || undefined),
      getVendors(),
      getTeams(),
    ])
      .then(([list, projects, vendors, teams]) => {
        if (!cancelled) setRefs({ resources: list.items, projects, vendors, teams });
      })
      .catch(() => {
        if (!cancelled) setLoadError("Could not load the choices for this form. Please try again.");
      });
    return () => {
      cancelled = true;
    };
  }, [user, department, reloadKey]);

  if (loadError) {
    return (
      <div className="flex items-center justify-between rounded-md bg-red-50 p-4 text-sm text-red-700">
        <span>{loadError}</span>
        <button
          onClick={() => {
            setLoadError(null);
            setRefs(null);
            setReloadKey((k) => k + 1);
          }}
          className="underline"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!refs) return <p className="text-sm text-gray-500">Loading form...</p>;

  const resources = withFallback(refs.resources, initial);
  const selected = resources.find((r) => r.id === values.resourceId);
  const maxQuantity = selected ? Math.min(selected.available, MAX_QUANTITY_CHOICES) : 0;
  const suggestions = values.resourceName.trim()
    ? resources
      .filter((resource) =>
        `${resource.name} ${resource.id}`.toLocaleLowerCase().includes(values.resourceName.trim().toLocaleLowerCase())
      )
      .slice(0, 8)
    : [];

  function change(name: keyof FormState, value: string) {
    setValues((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: undefined }));
  }

  function changeResourceName(name: string) {
    const match = resources.find(
      (resource) => resource.name.toLocaleLowerCase() === name.trim().toLocaleLowerCase() || resource.id.toLocaleLowerCase() === name.trim().toLocaleLowerCase()
    );
    setValues((prev) => ({
      ...prev,
      resourceName: name,
      resourceId: match?.id ?? "",
      resourceSource: name.trim() ? (match ? "internal" : "external") : "",
      manufacturer: match?.manufacturer ?? "",
      quantity: "",
    }));
    setErrors((prev) => ({ ...prev, resourceName: undefined, manufacturer: undefined, quantity: undefined }));
  }

  function pickResource(resource: Resource) {
    setValues((prev) => ({
      ...prev,
      resourceName: resource.name,
      resourceId: resource.id,
      resourceSource: "internal",
      manufacturer: resource.manufacturer,
      quantity: "",
    }));
    setErrors((prev) => ({ ...prev, resourceName: undefined, manufacturer: undefined, quantity: undefined }));
  }

  // Inline validation: check a field when the user leaves it
  function blur(name: FieldName) {
    setErrors((prev) => ({
      ...prev,
      [name]: validate(values, department, resources, initial?.requiredDate)[name],
    }));
  }

  function fieldProps(name: keyof FormState) {
    return {
      id: name,
      name,
      value: values[name],
      "aria-invalid": !!errors[name],
      onChange: (e: AnyChange) => change(name, e.target.value),
      onBlur: () => blur(name),
      className: `${base} bg-white ${errors[name] ? "border-red-600" : "border-stone-300"}`,
    };
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);

    const found = validate(values, department, resources, initial?.requiredDate);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const res = resources.find((r) => r.id === values.resourceId);
    if ((values.resourceSource === "internal" && !res) || !values.resourceSource) {
      setFormError("One of your choices is no longer available. Please check the form and try again.");
      return;
    }

    let payload: RequestPayload;
    try {
      const teamId = numericId(values.teamId, "Team ID");
      const projectId = numericId(values.projectId, "Project ID");
      const vendorId = values.vendorId.trim() ? numericId(values.vendorId, "Vendor ID") : null;

      payload = values.resourceSource === "internal"
        ? {
          teamId,
          projectId,
          vendorId,
          justification: values.justification,
          requiredDate: values.requiredDate,
          lineItems: [{ resourceId: numericId(res!.id, "Resource ID"), quantity: Number(values.quantity) }],
        }
        : {
          teamId,
          projectId,
          vendorId,
          justification: values.justification,
          requiredDate: values.requiredDate,
          lineItems: [
            {
              resourceId: null,
              description: values.resourceName.trim(),
              manufacturer: values.manufacturer.trim(),
              unitPrice: Number(values.unitPrice),
              quantity: Number(values.quantity),
              category: values.category.trim(),
              batchNumber: values.batchNumber.trim() || null,
              unitOfMeasure: values.unitOfMeasure.trim(),
              fulfillmentPreference: "EXTERNAL",
            },
          ],
        };
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Enter valid numeric IDs.");
      return;
    }

    const input: RequestInput = {
      itemDescription: values.resourceName.trim(),
      description: values.description.trim(),
      justification: values.justification as Justification,
      quantity: Number(values.quantity),
      resourceId: res?.id ?? "",
      resourceSource: values.resourceSource as ResourceSource,
      payload,
      manufacturer: values.manufacturer.trim(),
      vendorId: values.vendorId.trim(),
      vendor: values.vendorId.trim(),
      projectId: values.projectId.trim(),
      project: values.projectId.trim(),
      teamId: values.teamId.trim(),
      team: values.teamId.trim(),
      department,
      fulfilmentPreference: values.fulfilmentPreference as FulfilmentPreference,
      requiredDate: values.requiredDate,
      unitPrice: values.resourceSource === "external" ? Number(values.unitPrice) : undefined,
      category: values.resourceSource === "external" ? values.category.trim() : undefined,
      batchNumber: values.resourceSource === "external" ? values.batchNumber.trim() || null : undefined,
      unitOfMeasure: values.resourceSource === "external" ? values.unitOfMeasure.trim() : undefined,
    };

    setBusy(true);
    try {
      await onSubmit(input);
    } catch {
      setFormError("Something went wrong. Your request was not saved. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit}>
      <div className="rounded-2xl border border-white bg-white p-6 shadow-sm sm:p-10">
        <div className="grid gap-x-10 gap-y-8 sm:grid-cols-2">
          <Field
            label="Name"
            htmlFor="resourceName"
            error={errors.resourceName}
            hint={selected ? `${selected.available} available in stock` : "Type an inventory resource or an external resource."}
          >
            <div className="relative">
              <input
                id="resourceName"
                name="resourceName"
                value={values.resourceName}
                aria-invalid={!!errors.resourceName}
                autoComplete="off"
                onChange={(e) => changeResourceName(e.target.value)}
                onBlur={() => blur("resourceName")}
                className={`${base} bg-white ${errors.resourceName ? "border-red-600" : "border-stone-300"}`}
                placeholder="Search or type a resource"
              />
              {suggestions.length > 0 && (
                <ul className="absolute z-10 mt-1 max-h-56 w-full overflow-auto rounded-lg border border-stone-300 bg-white py-1 shadow-lg" role="listbox">
                  {suggestions.map((resource) => (
                    <li key={resource.id}>
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => pickResource(resource)}
                        className="flex w-full items-center justify-between px-4 py-2 text-left text-sm hover:bg-teal-50"
                      >
                        <span>{resource.name}</span>
                        <span className="ml-4 text-xs text-stone-500">{resource.available} available</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </Field>

          <Field label="Resource type" htmlFor="resourceSource" hint="Internal means it matches Inventory; otherwise it is external.">
            <input
              id="resourceSource"
              type="text"
              readOnly
              value={values.resourceSource ? values.resourceSource[0].toUpperCase() + values.resourceSource.slice(1) : ""}
              placeholder="Enter a resource first"
              className={readOnlyClass}
            />
          </Field>

          <Field label="Resource ID" htmlFor="resourceIdDisplay" hint="Filled for internal inventory resources.">
            <input id="resourceIdDisplay" type="text" readOnly value={values.resourceId} className={readOnlyClass} />
          </Field>

          <Field label="Manufacturer" htmlFor="manufacturer" error={errors.manufacturer} hint="Filled from the resource.">
            <select {...fieldProps("manufacturer")} disabled={!selected}>
              <option value="" disabled hidden>Select a resource first</option>
              {selected && <option value={selected.manufacturer}>{selected.manufacturer}</option>}
            </select>
          </Field>

          <Field label="Vendor" htmlFor="vendorId" error={errors.vendorId}>
            <select {...fieldProps("vendorId")}>
              <option value="" disabled hidden>Select a vendor</option>
              {refs.vendors.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                </option>
              ))}
            </select>
          </Field>

          {values.resourceSource === "external" && (
            <>
              <Field label="Unit price" htmlFor="unitPrice" error={errors.unitPrice}>
                <input type="number" min="0" step="0.01" placeholder="e.g. 850000" {...fieldProps("unitPrice")} />
              </Field>

              <Field label="Category" htmlFor="category" error={errors.category}>
                <input type="text" placeholder="e.g. OTHER" {...fieldProps("category")} />
              </Field>

              <Field label="Batch number" htmlFor="batchNumber" hint="Optional.">
                <input type="text" placeholder="Optional batch number" {...fieldProps("batchNumber")} />
              </Field>

              <Field label="Unit of measure" htmlFor="unitOfMeasure" error={errors.unitOfMeasure}>
                <input type="text" placeholder="e.g. unit" {...fieldProps("unitOfMeasure")} />
              </Field>
            </>
          )}

          <Field
            label="Quantity"
            htmlFor="quantity"
            error={errors.quantity}
            hint={selected ? `Up to ${maxQuantity}, the amount in stock.` : "Enter the quantity needed."}
          >
            {selected ? (
              <select {...fieldProps("quantity")}>
                <option value="">Select a quantity</option>
                {Array.from({ length: maxQuantity }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            ) : (
              <input type="number" min="1" {...fieldProps("quantity")} disabled={!values.resourceName.trim()} />
            )}
          </Field>

          <Field label="Required Date" htmlFor="requiredDate" error={errors.requiredDate}>
            <input type="date" min={today()} {...fieldProps("requiredDate")} />
          </Field>

          <Field label="Project ID" htmlFor="projectId" error={errors.projectId}>
            <input type="number" min="1" placeholder="e.g. 12" {...fieldProps("projectId")} />
          </Field>

          <Field label="Team ID" htmlFor="teamId" error={errors.teamId}>
            <input type="number" min="1" placeholder="e.g. 3" {...fieldProps("teamId")} />
          </Field>

          <Field label="Justification" htmlFor="justification" error={errors.justification}>
            <select {...fieldProps("justification")}>
              <option value="" disabled hidden>Select a justification</option>
              {JUSTIFICATIONS.map((j) => (
                <option key={j} value={j}>
                  {j}
                </option>
              ))}
            </select>
          </Field>

          {values.resourceSource !== "external" && (
            <Field label="Fulfilment Preference" htmlFor="fulfilmentPreference" error={errors.fulfilmentPreference}>
              <select {...fieldProps("fulfilmentPreference")}>
                <option value="">Select a preference</option>
                {FULFILMENT_PREFERENCES.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </Field>
          )}

          <Field label="Department" htmlFor="departmentDisplay" error={errors.department} hint="Filled from your profile.">
            <input id="departmentDisplay" type="text" readOnly value={department} className={readOnlyClass} />
          </Field>

          <Field label="Description" htmlFor="description" error={errors.description} wide>
            <textarea
              rows={4}
              placeholder="Describe what you need and why."
              {...fieldProps("description")}
            />
          </Field>
        </div>

        {formError && (
          <p role="alert" className="mt-8 rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {formError}
          </p>
        )}
      </div>

      <div className="mt-8 flex flex-wrap items-center gap-3 rounded-2xl border border-white bg-white p-6 shadow-sm">
        <button
          type="button"
          onClick={onCancel}
          disabled={busy}
          className="px-5 py-2.5 text-sm font-semibold text-stone-600 hover:text-stone-900"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={busy}
          className="rounded-lg bg-teal-950 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-900 disabled:opacity-60"
        >
          {busy ? "Please wait..." : submitLabel}
        </button>
      </div>
    </form>
  );
}
