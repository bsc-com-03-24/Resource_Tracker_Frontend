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
} from "@/types/request";

// Internal stock request. Every field is a dropdown filled from the system's data,
// except the description (typed) and the required date (date picker).

type FormState = {
  resourceId: string;
  manufacturer: string;
  vendorId: string;
  quantity: string;
  requiredDate: string;
  projectId: string;
  teamId: string;
  justification: string;
  fulfilmentPreference: string;
  description: string;
};

type FieldName = keyof FormState | "department";
type Errors = Partial<Record<FieldName, string>>;
type AnyChange = ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>;
type Refs = { resources: Resource[]; projects: ProjectOption[]; vendors: VendorOption[]; teams: Team[] };

const MAX_QUANTITY_CHOICES = 100;

function today(): string {
  return new Date().toLocaleDateString("en-CA"); // local date as YYYY-MM-DD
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
  if (!res) e.resourceId = "Choose a resource.";
  if (!v.manufacturer) e.manufacturer = "Choose a resource first.";
  if (!v.vendorId) e.vendorId = "Choose a vendor.";
  if (!v.projectId) e.projectId = "Choose a project.";
  if (!v.teamId) e.teamId = "Choose a team.";
  if (!v.justification) e.justification = "Choose a justification.";
  if (!v.fulfilmentPreference) e.fulfilmentPreference = "Choose a fulfilment preference.";
  if (v.description.trim().length < 3) e.description = "Describe what you need and why.";

  const q = Number(v.quantity);
  if (!v.quantity) {
    e.quantity = res ? "Choose a quantity." : "Choose a resource first.";
  } else if (res && (!Number.isInteger(q) || q < 1 || q > res.available)) {
    e.quantity = `Only ${res.available} available.`;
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
    resourceId: initial?.resourceId ?? "",
    manufacturer: initial?.manufacturer ?? "",
    vendorId: initial?.vendorId ?? "",
    quantity: initial?.quantity ? String(initial.quantity) : "",
    requiredDate: initial?.requiredDate ?? "",
    projectId: initial?.projectId ?? "",
    teamId: initial?.teamId ?? "",
    justification: initial?.justification ?? "",
    fulfilmentPreference: initial?.fulfilmentPreference ?? "",
    description: initial?.description ?? "",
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

  function change(name: keyof FormState, value: string) {
    setValues((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: undefined }));
  }

  // Choosing a resource fills in its manufacturer and limits the quantity to what is in stock
  function pickResource(id: string) {
    const res = resources.find((r) => r.id === id);
    setValues((prev) => ({ ...prev, resourceId: id, manufacturer: res?.manufacturer ?? "", quantity: "" }));
    setErrors((prev) => ({ ...prev, resourceId: undefined, manufacturer: undefined, quantity: undefined }));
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
    const project = refs!.projects.find((p) => p.id === values.projectId);
    const vendor = refs!.vendors.find((v) => v.id === values.vendorId);
    const team = refs!.teams.find((t) => t.id === values.teamId);
    if (!res || !project || !vendor || !team) {
      setFormError("One of your choices is no longer available. Please check the form and try again.");
      return;
    }

    const input: RequestInput = {
      itemDescription: res.name,
      description: values.description.trim(),
      justification: values.justification as Justification,
      quantity: Number(values.quantity),
      resourceId: res.id,
      manufacturer: res.manufacturer,
      vendorId: vendor.id,
      vendor: vendor.name,
      projectId: project.id,
      project: project.name,
      teamId: team.id,
      team: team.name,
      department,
      fulfilmentPreference: values.fulfilmentPreference as FulfilmentPreference,
      requiredDate: values.requiredDate,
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
            htmlFor="resourceId"
            error={errors.resourceId}
            hint={selected ? `${selected.available} available in stock` : "The resource you need."}
          >
            <select {...fieldProps("resourceId")} onChange={(e) => pickResource(e.target.value)}>
              <option value="" disabled hidden>Select a resource</option>
              {resources.map((r) => (
                <option key={r.id} value={r.id} disabled={r.available < 1 && r.id !== values.resourceId}>
                  {r.name} ({r.available < 1 ? "out of stock" : `${r.available} available`})
                </option>
              ))}
            </select>
          </Field>

          <Field label="Resource ID" htmlFor="resourceIdDisplay" hint="Filled when you choose a resource.">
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

          <Field
            label="Quantity"
            htmlFor="quantity"
            error={errors.quantity}
            hint={selected ? `Up to ${maxQuantity}, the amount in stock.` : undefined}
          >
            <select {...fieldProps("quantity")} disabled={!selected}>
              <option value="" disabled hidden>{selected ? "Select a quantity" : "Select a resource first"}</option>
              {Array.from({ length: maxQuantity }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Required Date" htmlFor="requiredDate" error={errors.requiredDate}>
            <input type="date" min={today()} {...fieldProps("requiredDate")} />
          </Field>

          <Field label="Project" htmlFor="projectId" error={errors.projectId}>
            <select {...fieldProps("projectId")}>
              <option value="" disabled hidden>Select a project</option>
              {refs.projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Team" htmlFor="teamId" error={errors.teamId}>
            <select {...fieldProps("teamId")}>
              <option value="" disabled hidden>Select a team</option>
              {refs.teams.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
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

          <Field label="Fulfilment Preference" htmlFor="fulfilmentPreference" error={errors.fulfilmentPreference}>
            <select {...fieldProps("fulfilmentPreference")}>
              <option value="" disabled hidden>Select a preference</option>
              {FULFILMENT_PREFERENCES.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </Field>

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
