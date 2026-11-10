"use client";

import { ChangeEvent, FormEvent, ReactNode, useEffect, useState } from "react";
import Link from "next/link";
import { fetchResources } from "@/lib/inventory/api";
import type { Resource } from "@/lib/inventory/types";
import {
  getProjects,
  getTeams,
  getVendors,
  type ProjectOption,
  type TeamOption,
  type VendorOption,
} from "@/lib/requestReference";
import type { SessionUser } from "@/lib/useCurrentUser";
import {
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

type RequestResource = {
  id: string;
  inventoryResourceId: string | null;
  name: string;
  source: ResourceSource;
  vendorId: string;
  details: RequestPayload["lineItems"][number];
};

type RequestDetailsState = {
  teamId: string;
  projectId: string;
  justification: string;
  fulfilmentPreference: string;
  description: string;
  requiredDate: string;
};

type PersistedRequestDraft = {
  values: FormState;
  requestResources: RequestResource[];
  requestDetails: RequestDetailsState | null;
  activeQueuedResourceId?: string | null;
};

type FieldName = keyof FormState | "department";
type Errors = Partial<Record<FieldName, string>>;
type AnyChange = ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>;
type Refs = {
  resources: Resource[];
  projects: ProjectOption[];
  teams: TeamOption[];
  vendors: VendorOption[];
};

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

function readRequestDraft(storageKey?: string): PersistedRequestDraft | null {
  if (!storageKey || typeof window === "undefined") return null;
  const saved = window.sessionStorage.getItem(storageKey);
  if (!saved) return null;
  try {
    const parsed: unknown = JSON.parse(saved);
    if (
      typeof parsed === "object" &&
      parsed !== null &&
      "values" in parsed &&
      "requestResources" in parsed &&
      "requestDetails" in parsed &&
      typeof parsed.values === "object" &&
      parsed.values !== null &&
      Array.isArray(parsed.requestResources)
    ) {
      return parsed as PersistedRequestDraft;
    }
  } catch {
    window.sessionStorage.removeItem(storageKey);
  }
  return null;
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

function validate(
  v: FormState,
  department: string,
  resources: Resource[],
  initialDate?: string,
  includeResource = true,
  includeRequestDetails = true,
): Errors {
  const e: Errors = {};
  if (includeRequestDetails) {
    if (!v.projectId.trim()) e.projectId = "Enter a project ID.";
    if (!v.teamId.trim()) e.teamId = "Enter a team ID.";
    if (!v.justification) e.justification = "Choose a justification.";
    if (v.description.trim().length < 3) e.description = "Describe what you need and why.";
    if (!v.requiredDate) e.requiredDate = "Choose the date you need it by.";
    else if (v.requiredDate < today() && v.requiredDate !== initialDate) {
      e.requiredDate = "Choose today or a later date.";
    }
  }

  if (includeResource) {
    const res = resources.find((r) => r.id === v.resourceId);
    if (!v.resourceName.trim()) e.resourceName = "Enter a resource.";
    if (!v.resourceSource) e.resourceName = "Enter a resource.";
    if (v.resourceSource === "external" && !v.vendorId.trim()) {
      e.vendorId = "No backend vendor is available.";
    }
    if (v.resourceSource === "external") {
      const unitPrice = Number(v.unitPrice);
      if (!v.unitPrice || !Number.isFinite(unitPrice) || unitPrice < 0) e.unitPrice = "Enter a valid unit price.";
      if (!v.category.trim()) e.category = "Enter a category.";
      if (!v.unitOfMeasure.trim()) e.unitOfMeasure = "Enter a unit of measure.";
    }

    const q = Number(v.quantity);
    if (!v.quantity) {
      e.quantity = v.resourceName.trim() ? "Choose a quantity." : "Choose a resource first.";
    } else if (res && (!Number.isInteger(q) || q < 1)) {
      e.quantity = "Enter a whole number greater than zero.";
    } else if (!res && (!Number.isInteger(q) || q < 1)) {
      e.quantity = "Enter a whole number greater than zero.";
    }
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
  queuedResources?: Resource[];
  draftStorageKey?: string;
  onQueuedResourceAdded?: (resourceId: string) => void;
  submitLabel?: string;
  onSubmit: (input: RequestInput) => Promise<void>;
  onCancel: () => void;
}

export default function RequestForm({
  user,
  initial,
  queuedResources = [],
  draftStorageKey,
  onQueuedResourceAdded,
  submitLabel = "Submit Request",
  onSubmit,
  onCancel,
}: Props) {
  const department = initial?.department ?? user.department ?? "";
  const [restoredDraft] = useState(() => readRequestDraft(draftStorageKey));

  const [refs, setRefs] = useState<Refs | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [values, setValues] = useState<FormState>(
    () =>
      restoredDraft?.values ?? {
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
      },
  );
  const [requestResources, setRequestResources] = useState<RequestResource[]>(
    () => restoredDraft?.requestResources ?? [],
  );
  const [requestDetails, setRequestDetails] = useState<RequestDetailsState | null>(
    () => restoredDraft?.requestDetails ?? null,
  );
  const [activeQueuedResourceId, setActiveQueuedResourceId] = useState<string | null>(
    () => {
      if (restoredDraft?.activeQueuedResourceId !== undefined) {
        return restoredDraft.activeQueuedResourceId;
      }
      const draftResourceId = restoredDraft?.values.resourceId;
      if (
        draftResourceId &&
        queuedResources.some((resource) => resource.id === draftResourceId)
      ) {
        return draftResourceId;
      }
      return initial?.resourceId && queuedResources.some((resource) => resource.id === initial.resourceId)
        ? initial.resourceId
        : null;
    },
  );
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!draftStorageKey) return;
    const draft: PersistedRequestDraft = {
      values,
      requestResources,
      requestDetails,
      activeQueuedResourceId,
    };
    window.sessionStorage.setItem(draftStorageKey, JSON.stringify(draft));
  }, [activeQueuedResourceId, draftStorageKey, requestDetails, requestResources, values]);

  useEffect(() => {
    if (
      !activeQueuedResourceId ||
      queuedResources.some((resource) => resource.id === activeQueuedResourceId)
    ) {
      return;
    }

    setValues((current) =>
      current.resourceId === activeQueuedResourceId
        ? {
            ...current,
            resourceName: "",
            resourceId: "",
            resourceSource: "",
            manufacturer: "",
            vendorId: "",
            quantity: "",
            unitPrice: "",
            category: "",
            batchNumber: "",
            unitOfMeasure: "",
          }
        : current,
    );
    setErrors((previous) => ({
      ...previous,
      resourceName: undefined,
      resourceId: undefined,
      resourceSource: undefined,
      manufacturer: undefined,
      vendorId: undefined,
      quantity: undefined,
      unitPrice: undefined,
      category: undefined,
      batchNumber: undefined,
      unitOfMeasure: undefined,
    }));
    setFormError(null);
    setActiveQueuedResourceId(null);
  }, [activeQueuedResourceId, queuedResources]);

  // The dropdown contents come from the system's data (Inventory, Teams, Projects, Vendors)
  useEffect(() => {
    let cancelled = false;
    const assignedTeamIds = user.teamIds ?? [];
    Promise.all([
      fetchResources({ q: "", category: "", department: "", lowStock: false, page: 1, pageSize: 100 }, user),
      getProjects(assignedTeamIds),
      getTeams(),
      getVendors(),
    ])
      .then(([list, projects, teams, vendors]) => {
        if (!cancelled) setRefs({ resources: list.items, projects, teams, vendors });
      })
      .catch(() => {
        if (!cancelled) setLoadError("Could not load the choices for this form. Please try again.");
      });
    return () => {
      cancelled = true;
    };
  }, [user, department, reloadKey]);

  useEffect(() => {
    if (!refs || requestResources.length > 0) return;
    const assignedTeams = refs.teams.filter((team) => user.teamIds?.includes(Number(team.id)));
    setValues((prev) => ({
      ...prev,
      teamId:
        prev.teamId ||
        (assignedTeams.length === 1 ? assignedTeams[0].id : ""),
      projectId:
        (() => {
          const teamId =
            prev.teamId ||
            (assignedTeams.length === 1 ? assignedTeams[0].id : "");
          const teamProjects =
            assignedTeams.find((team) => team.id === teamId)?.projects ?? refs.projects;
          return teamProjects.some((project) => project.id === prev.projectId)
            ? prev.projectId
            : teamProjects.length === 1
              ? teamProjects[0].id
              : "";
        })(),
      vendorId:
        prev.vendorId ||
        (prev.resourceSource === "external" ? refs.vendors[0]?.id ?? "" : ""),
    }));
  }, [refs, user.teamIds, values.resourceSource, requestResources.length]);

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
  const requestRefs = refs;
  const selected = resources.find((r) => r.id === values.resourceId);
  const assignedTeams = refs.teams.filter((team) => user.teamIds?.includes(Number(team.id)));
  const selectedTeam = assignedTeams.find((team) => team.id === values.teamId);
  const projectOptions = selectedTeam ? selectedTeam.projects : refs.projects;
  const suggestions = values.resourceName.trim()
    ? !selected
      ? resources
      .filter((resource) =>
        `${resource.name} ${resource.id}`.toLocaleLowerCase().includes(values.resourceName.trim().toLocaleLowerCase())
      )
      .slice(0, 8)
      : []
    : [];

  function change(name: keyof FormState, value: string) {
    setValues((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: undefined }));
  }

  function changeResourceName(name: string) {
    const match = resources.find(
      (resource) => resource.name.toLocaleLowerCase() === name.trim().toLocaleLowerCase() || resource.id.toLocaleLowerCase() === name.trim().toLocaleLowerCase()
    );
    setActiveQueuedResourceId((current) => (match?.id === current ? current : null));
    setValues((prev) => ({
      ...prev,
      resourceName: name,
      resourceId: match?.id ?? "",
      resourceSource: name.trim() ? (match ? "internal" : "external") : "",
      manufacturer: match?.manufacturer ?? "",
      vendorId: match?.vendorId
        ? String(match.vendorId)
        : name.trim() && !match
          ? requestRefs.vendors[0]?.id ?? ""
          : "",
      quantity: "",
    }));
    setErrors((prev) => ({ ...prev, resourceName: undefined, manufacturer: undefined, quantity: undefined }));
  }

  function pickResource(resource: Resource) {
    setActiveQueuedResourceId(
      queuedResources.some((queuedResource) => queuedResource.id === resource.id)
        ? resource.id
        : null,
    );
    setValues((prev) => ({
      ...prev,
      resourceName: resource.name,
      resourceId: resource.id,
      resourceSource: "internal",
      manufacturer: resource.manufacturer,
      vendorId: resource.vendorId ? String(resource.vendorId) : "",
      quantity: "",
    }));
    setErrors((prev) => ({ ...prev, resourceName: undefined, manufacturer: undefined, quantity: undefined }));
  }

  function changeTeam(teamId: string) {
    const team = assignedTeams.find((candidate) => candidate.id === teamId);
    const nextProjects = team?.projects ?? requestRefs.projects;
    setValues((prev) => ({
      ...prev,
      teamId,
      projectId: nextProjects.some((project) => project.id === prev.projectId)
        ? prev.projectId
        : nextProjects.length === 1
          ? nextProjects[0].id
          : "",
    }));
    setErrors((prev) => ({ ...prev, teamId: undefined, projectId: undefined }));
  }

  // Inline validation: check a field when the user leaves it
  function blur(name: FieldName) {
    setErrors((prev) => ({
      ...prev,
      [name]: validate(
        values,
        department,
        resources,
        initial?.requiredDate,
        true,
        requestDetails === null,
      )[name],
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

  function clearFields() {
    setValues({
      resourceName: "",
      resourceId: "",
      resourceSource: "",
      manufacturer: "",
      vendorId: "",
      quantity: "",
      requiredDate: "",
      projectId: "",
      teamId: "",
      justification: "",
      fulfilmentPreference: "",
      description: "",
      unitPrice: "",
      category: "",
      batchNumber: "",
      unitOfMeasure: "",
    });
    setErrors({});
    setActiveQueuedResourceId(null);
  }

  function addResource() {
    setFormError(null);
    const source = values.resourceSource;
    const lockedSource = requestResources[0]?.source;
    if (lockedSource && source && source !== lockedSource) {
      setFormError(
        `This request accepts ${lockedSource} resources only. Please add an ${lockedSource} resource.`,
      );
      clearFields();
      return;
    }

    const found = validate(
      values,
      department,
      resources,
      initial?.requiredDate,
      true,
      requestDetails === null,
    );
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const resource = resources.find((item) => item.id === values.resourceId);
    if ((source === "internal" && !resource) || !source) {
      setFormError("One of your choices is no longer available. Please check the resource and try again.");
      return;
    }

    try {
      const details: RequestPayload["lineItems"][number] = source === "internal"
        ? {
          resourceId: numericId(resource!.id, "Resource ID"),
          quantity: Number(values.quantity),
          fulfillmentPreference: "INTERNAL",
        }
        : {
          resourceId: null,
          description: values.resourceName.trim(),
          manufacturer: values.manufacturer.trim(),
          unitPrice: Number(values.unitPrice),
          quantity: Number(values.quantity),
          category: values.category.trim().toUpperCase(),
          batchNumber: values.batchNumber.trim() || null,
          unitOfMeasure: values.unitOfMeasure.trim(),
          fulfillmentPreference: "EXTERNAL",
        };
      const addedResource: RequestResource = {
        id: crypto.randomUUID(),
        inventoryResourceId: source === "internal" ? resource!.id : null,
        name: values.resourceName.trim(),
        source,
        vendorId: values.vendorId,
        details,
      };
      const updatedResources = [...requestResources, addedResource];
      setRequestResources(updatedResources);
      if (source === "internal" && queuedResources.some((item) => item.id === resource!.id)) {
        onQueuedResourceAdded?.(resource!.id);
      }
      if (!requestDetails) {
        setRequestDetails({
          teamId: values.teamId,
          projectId: values.projectId,
          justification: values.justification,
          fulfilmentPreference: values.fulfilmentPreference,
          description: values.description,
          requiredDate: values.requiredDate,
        });
      }
      clearFields();
      const nextQueuedResource =
        source === "internal"
          ? queuedResources.find(
              (queuedResource) =>
                !updatedResources.some(
                  (requestResource) =>
                    requestResource.inventoryResourceId === queuedResource.id,
                ),
            )
          : undefined;
      if (nextQueuedResource) {
        setActiveQueuedResourceId(nextQueuedResource.id);
        setValues((current) => ({
          ...current,
          resourceName: nextQueuedResource.name,
          resourceId: nextQueuedResource.id,
          resourceSource: "internal",
          manufacturer: nextQueuedResource.manufacturer,
          vendorId: nextQueuedResource.vendorId
            ? String(nextQueuedResource.vendorId)
            : "",
        }));
      } else {
        setActiveQueuedResourceId(null);
      }
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Enter a valid resource.");
    }
  }

  function removeResource(id: string) {
    const remaining = requestResources.filter((resource) => resource.id !== id);
    setRequestResources(remaining);
    if (remaining.length === 0 && requestDetails) {
      setValues((prev) => ({
        ...prev,
        teamId: requestDetails.teamId,
        projectId: requestDetails.projectId,
        justification: requestDetails.justification,
        fulfilmentPreference: requestDetails.fulfilmentPreference,
        description: requestDetails.description,
        requiredDate: requestDetails.requiredDate,
      }));
      setRequestDetails(null);
    }
  }

  function loadQueuedResource(resource: Resource) {
    const lockedSource = requestResources[0]?.source;
    if (lockedSource && lockedSource !== "internal") {
      setFormError("This request accepts external resources only. Please add an external resource.");
      return;
    }
    setFormError(null);
    setActiveQueuedResourceId(resource.id);
    setValues((current) => ({
      ...current,
      resourceName: resource.name,
      resourceId: resource.id,
      resourceSource: "internal",
      manufacturer: resource.manufacturer,
      vendorId: resource.vendorId ? String(resource.vendorId) : "",
      quantity: "",
    }));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);

    const found = validate(
      values,
      department,
      resources,
      initial?.requiredDate,
      false,
      requestDetails === null,
    );
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    if (requestResources.length === 0) {
      setFormError("Add at least one resource to the request before submitting.");
      return;
    }
    if (values.resourceName.trim()) {
      setFormError("Add the current resource to the request list before submitting.");
      return;
    }

    const firstResource = requestResources[0];
    const requestInfo = requestDetails ?? {
      teamId: values.teamId,
      projectId: values.projectId,
      justification: values.justification,
      fulfilmentPreference: values.fulfilmentPreference,
      description: values.description,
      requiredDate: values.requiredDate,
    };
    let payload: RequestPayload;
    try {
      payload = {
        teamId: numericId(requestInfo.teamId, "Team ID"),
        projectId: numericId(requestInfo.projectId, "Project ID"),
        vendorId: firstResource.vendorId.trim()
          ? numericId(firstResource.vendorId, "Vendor ID")
          : null,
        justification: requestInfo.justification,
        requiredDate: requestInfo.requiredDate,
        lineItems: requestResources.map((resource) => resource.details),
      };
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Enter valid numeric IDs.");
      return;
    }

    const selectedTeam = requestRefs.teams.find((team) => team.id === requestInfo.teamId);
    const selectedProject = selectedTeam?.projects.find((project) => project.id === requestInfo.projectId)
      ?? requestRefs.projects.find((project) => project.id === requestInfo.projectId);
    const input: RequestInput = {
      itemDescription: firstResource.name,
      description: requestInfo.description.trim(),
      justification: requestInfo.justification as Justification,
      quantity: requestResources.reduce((total, resource) => total + resource.details.quantity, 0),
      resourceId: firstResource.details.resourceId === null
        ? ""
        : String(firstResource.details.resourceId),
      resourceSource: firstResource.source,
      payload,
      manufacturer: firstResource.details.manufacturer ?? "",
      vendorId: firstResource.vendorId.trim(),
      vendor:
        requestRefs.vendors.find((vendor) => vendor.id === firstResource.vendorId)?.name ??
        firstResource.vendorId.trim(),
      projectId: requestInfo.projectId.trim(),
      project: selectedProject?.name ?? requestInfo.projectId.trim(),
      teamId: requestInfo.teamId.trim(),
      team: selectedTeam?.name ?? requestInfo.teamId.trim(),
      department,
      fulfilmentPreference: requestInfo.fulfilmentPreference as FulfilmentPreference,
      requiredDate: requestInfo.requiredDate,
      unitPrice: values.resourceSource === "external" ? Number(values.unitPrice) : undefined,
      category: values.resourceSource === "external" ? values.category.trim().toUpperCase() : undefined,
      batchNumber: values.resourceSource === "external" ? values.batchNumber.trim() || null : undefined,
      unitOfMeasure: values.resourceSource === "external" ? values.unitOfMeasure.trim() : undefined,
    };

    setBusy(true);
    try {
      await onSubmit(input);
      if (draftStorageKey) window.sessionStorage.removeItem(draftStorageKey);
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : "Something went wrong. Your request was not saved. Please try again."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit}>
      <div className="rounded-2xl border border-white bg-white p-6 shadow-sm sm:p-10">
        <div className="grid gap-x-10 gap-y-8 sm:grid-cols-2">
          <Field
            label="Resource"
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

          {values.resourceSource === "external" && (
            <>
              <Field label="Manufacturer" htmlFor="manufacturer">
                <input
                  {...fieldProps("manufacturer")}
                  placeholder="Enter manufacturer"
                />
              </Field>

              <Field label="Unit price" htmlFor="unitPrice" error={errors.unitPrice}>
                <input
                  type="text"
                  inputMode="decimal"
                  placeholder="e.g. 850000"
                  {...fieldProps("unitPrice")}
                  onWheel={(event) => event.currentTarget.blur()}
                />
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
            hint={selected ? "Enter the quantity needed. It is not limited by current stock." : "Enter the quantity needed."}
          >
            <input
              type="text"
              inputMode="numeric"
              {...fieldProps("quantity")}
              onWheel={(event) => event.currentTarget.blur()}
              disabled={!values.resourceName.trim()}
            />
          </Field>

          <Field label="Required Date" htmlFor="requiredDate" error={errors.requiredDate}>
            <input type="date" min={today()} {...fieldProps("requiredDate")} />
          </Field>

          <Field label="Project(s)" htmlFor="projectId" error={errors.projectId} hint="Projects assigned to the selected team.">
            {projectOptions.length === 1 ? (
              <input
                id="projectId"
                name="projectId"
                value={projectOptions[0].name}
                readOnly
                className={readOnlyClass}
              />
            ) : (
              <select {...fieldProps("projectId")}>
                <option value="">Select a project</option>
                {projectOptions.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.name} ({project.id})
                  </option>
                ))}
              </select>
            )}
          </Field>

          <Field label="Team(s)" htmlFor="teamId" error={errors.teamId} hint="Teams assigned to your account.">
            {assignedTeams.length === 1 ? (
              <input
                id="teamId"
                name="teamId"
                value={assignedTeams[0].name}
                readOnly
                className={readOnlyClass}
              />
            ) : (
              <select
                id="teamId"
                name="teamId"
                value={values.teamId}
                aria-invalid={!!errors.teamId}
                onChange={(event) => changeTeam(event.target.value)}
                onBlur={() => blur("teamId")}
                className={`${base} bg-white ${errors.teamId ? "border-red-600" : "border-stone-300"}`}
              >
                <option value="">Select a team</option>
                {assignedTeams.map((team) => (
                  <option key={team.id} value={team.id}>
                    {team.name}
                  </option>
                ))}
              </select>
            )}
          </Field>

          <Field label="Justification" htmlFor="justification" error={errors.justification}>
            <select {...fieldProps("justification")}>
              <option value="">Select a justification</option>
              {JUSTIFICATIONS.map((j) => (
                <option key={j} value={j}>
                  {j}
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

        <div className="mt-6 space-y-4">
          {draftStorageKey && (
            <Link
              href="/inventory/team-lead"
              className="inline-flex rounded-lg border border-teal-950 px-5 py-2.5 text-sm font-semibold text-teal-950 hover:bg-teal-50"
            >
              Choose more resources from Inventory
            </Link>
          )}
          {queuedResources.some(
            (resource) => !requestResources.some((item) => item.inventoryResourceId === resource.id),
          ) && (
            <section aria-label="Selected inventory resources" className="rounded-xl border border-stone-200 p-4">
              <h2 className="font-semibold text-stone-900">Selected inventory resources</h2>
              <ul className="mt-2 flex flex-wrap gap-2">
                {queuedResources
                  .filter((resource) =>
                    !requestResources.some((item) => item.inventoryResourceId === resource.id)
                  )
                  .map((resource) => (
                    <li key={resource.id}>
                      <button
                        type="button"
                        onClick={() => loadQueuedResource(resource)}
                        className="rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-800 hover:bg-stone-50"
                      >
                        Use {resource.name}
                      </button>
                    </li>
                  ))}
              </ul>
            </section>
          )}
          <button
            type="button"
            onClick={addResource}
            className="rounded-lg border border-teal-950 px-5 py-2.5 text-sm font-semibold text-teal-950 hover:bg-teal-50"
          >
            Add resource to request
          </button>

          {requestResources.length > 0 && (
            <section aria-label="Resources in this request" className="rounded-xl border border-stone-200 p-4">
              <h2 className="font-semibold text-stone-900">
                Resources in this request ({requestResources.length})
              </h2>
              <p className="mt-1 text-sm text-stone-600">
                All resources must be {requestResources[0].source} resources.
              </p>
              <ul className="mt-3 divide-y divide-stone-200">
                {requestResources.map((resource) => (
                  <li key={resource.id} className="flex items-center justify-between gap-4 py-3">
                    <div className="text-sm text-stone-800">
                      <p>
                        {resource.name} · Qty {resource.details.quantity}
                      </p>
                      {resource.source === "external" && (
                        <p className="mt-1 text-xs text-stone-600">
                          {[
                            resource.details.manufacturer,
                            resource.details.category,
                            resource.details.unitPrice != null
                              ? `Unit price ${resource.details.unitPrice}`
                              : undefined,
                            resource.details.unitOfMeasure,
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => removeResource(resource.id)}
                      className="text-sm font-medium text-red-700 hover:underline"
                      aria-label={`Remove ${resource.name} from request`}
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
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
