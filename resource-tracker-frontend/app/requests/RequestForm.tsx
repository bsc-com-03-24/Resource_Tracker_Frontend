
"use client";

import { ChangeEvent, FormEvent, ReactNode, useEffect, useState } from "react";
import Link from "next/link";
import { getTeams as fetchTeams } from "../api/teamsApi";
import { fetchResourceRecord, fetchResources } from "../../lib/inventory/api";
import type { Resource } from "../../lib/inventory/types";
import type { SessionUser } from "../../lib/useCurrentUser";
import { parseRequestedDurationDays } from "../../lib/requestDuration";
import { getActiveQueuedResource } from "../../lib/requestQueue";
import {
  JUSTIFICATIONS,
  type FulfilmentPreference,
  type Justification,
  type RequestInput,
  type RequestPayload,
  type ResourceSource,
} from "../../types/request";

// Internal stock request. Every field is a dropdown filled from the system's data,
// except the description (typed) and the required date (date picker).

type FormState = {
  resourceName: string;
  resourceId: string;
  resourceSource: ResourceSource | "";
  manufacturer: string;
  vendorId: string;
  quantity: string;
  requestedDurationDays: string;
  requiredDate: string;
  projectId: string;
  teamId: string;
  justification: string;
  description: string;
  unitPrice: string;
  category: string;
  batchNumber: string;
  unitOfMeasure: string;
};

type ProjectOption = {
  id: string;
  name: string;
  department: string;
  teamId: number;
};

type VendorOption = {
  id: string;
  name: string;
};

function projectsForTeams(
  teams: Array<{
    id: number;
    projects: Array<{ id: number | string; name: string }>;
    department?: { name?: string | null } | null;
  }>,
  department?: string
): ProjectOption[] {
  return teams.flatMap((team) =>
    team.projects.map((project) => ({
      id: String(project.id),
      name: project.name,
      department: team.department?.name ?? department ?? "",
      teamId: team.id,
    }))
  );
}

async function getVendors(): Promise<VendorOption[]> {
  const response = await fetch("/api/vendors", {
    credentials: "include",
  });

  if (!response.ok) {
    throw new Error("Could not load vendors.");
  }

  const result: unknown = await response.json();
  const records = Array.isArray(result)
    ? result
    : typeof result === "object" && result !== null && "content" in result && Array.isArray(result.content)
      ? result.content
      : [];

  return records.flatMap((record): VendorOption[] => {
    if (typeof record !== "object" || record === null || !("id" in record) || !("name" in record)) {
      return [];
    }

    return [{ id: String(record.id), name: String(record.name) }];
  });
}

type FieldName = keyof FormState;
type Errors = Partial<Record<FieldName, string>>;
type ValidationTeam = {
  id: number;
  projects: ProjectOption[];
};

function requestFormValidation(
  values: FormState,
  _department: string,
  resources: Resource[],
  initialDate?: string,
  teams: ValidationTeam[] = [],
  projects: ProjectOption[] = []
): Errors {
  const errors: Errors = {};
  const resource = resources.find((item) => item.id === values.resourceId);
  const quantity = Number(values.quantity);

  if (!values.resourceName.trim()) errors.resourceName = "Enter a resource.";
  if (!values.resourceSource) errors.resourceSource = "Choose a resource type.";
  if (values.resourceSource === "internal" && !resource) {
    errors.resourceId = "Select an available internal resource.";
  }
  if (!Number.isInteger(quantity) || quantity < 1) {
    errors.quantity = "Enter a whole quantity greater than zero.";
  } else if (resource?.type === "INTERNAL" && quantity > resource.available) {
    errors.quantity = "Quantity cannot exceed the available stock.";
  }

  if (values.resourceSource === "internal") {
    try {
      parseRequestedDurationDays(values.requestedDurationDays);
    } catch {
      errors.requestedDurationDays = "Enter a duration of at least one day.";
    }
  } else if (values.resourceSource === "external") {
    if (!values.vendorId) errors.vendorId = "Select a vendor.";
    if (!Number.isFinite(Number(values.unitPrice)) || Number(values.unitPrice) <= 0) {
      errors.unitPrice = "Enter a unit price greater than zero.";
    }
    if (!values.category) errors.category = "Select a category.";
    if (!values.unitOfMeasure.trim()) errors.unitOfMeasure = "Enter a unit of measure.";
  }

  const minimumDate = initialDate || today();
  if (!values.requiredDate) {
    errors.requiredDate = "Choose a required date.";
  } else if (values.requiredDate < minimumDate) {
    errors.requiredDate = "Required date cannot be in the past.";
  }
  if (!values.teamId || (teams.length > 0 && !teams.some((team) => String(team.id) === values.teamId))) {
    errors.teamId = "Select a valid team.";
  }
  if (!values.projectId || (projects.length > 0 && !projects.some((project) => project.id === values.projectId))) {
    errors.projectId = "Select a valid project.";
  }
  if (!JUSTIFICATIONS.includes(values.justification as Justification)) {
    errors.justification = "Select a justification.";
  }
  if (!values.description.trim()) errors.description = "Enter a description.";

  return errors;
}

function requestValidationSummary(errors: Errors): string | null {
  return Object.values(errors).find((error) => Boolean(error)) ?? null;
}

type AnyChange = ChangeEvent<
  HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
>;

type Refs = {
  resources: Resource[];
  projects: ProjectOption[];
  allProjects: ProjectOption[];
  vendors: VendorOption[];
  teams: Array<{
    id: number;
    name: string;
    projects: ProjectOption[];
  }>;
};

type RequestResource = {
  id: string;
  queueResourceId?: string;
  inventoryResourceId: string | null;
  name: string;
  source: ResourceSource;
  vendorId: string;
  details: {
    quantity: number;
    requestedDurationDays?: number;
    manufacturer?: string;
    unitPrice?: number;
    category?: string;
    batchNumber?: string | null;
    unitOfMeasure?: string;
  };
};

type RequestDetailsState = {
  teamId: string;
  projectId: string;
  justification: string;
  description: string;
  requiredDate: string;
};

type PersistedRequestDraft = {
  values: FormState;
  requestResources: RequestResource[];
  requestDetails: RequestDetailsState | null;
  activeQueuedResourceId: string | null;
};

const MAX_QUANTITY_CHOICES = 100;

const sourceFor = (type: string): ResourceSource | "" =>
  type === "INTERNAL"
    ? "internal"
    : type === "EXTERNAL"
      ? "external"
      : "";

function today(): string {
  return new Date().toLocaleDateString("en-CA");
}

function numericId(value: string, label: string): number {
  const direct = Number(value.trim());

  if (Number.isInteger(direct) && direct > 0) {
    return direct;
  }

  const suffix = value.match(/\d+/)?.[0];

  if (suffix) {
    return Number(suffix);
  }

  throw new Error(`${label} must be a positive number.`);
}

function readRequestDraft(
  storageKey?: string
): PersistedRequestDraft | null {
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

// When editing, the original resource may not be in the list this user can see.
const validate = (
  v: FormState,
  department: string,
  resources: Resource[],
  initialDate?: string,
  teams: Refs["teams"] = [],
  projects: ProjectOption[] = []
) =>
  requestFormValidation(
    v,
    department,
    resources,
    initialDate,
    teams,
    projects
  );

function Field({
  label,
  htmlFor,
  error,
  hint,
  wide,
  action,
  children,
}: {
  label: ReactNode;
  htmlFor: string;
  error?: string;
  hint?: string;
  wide?: boolean;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className={wide ? "sm:col-span-2 lg:col-span-3" : undefined}>
      <label
        htmlFor={htmlFor}
        className="mb-1.5 block text-sm font-semibold text-stone-900"
      >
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

      {action && <div className="mt-1.5">{action}</div>}
    </div>
  );
}

const base =
  "w-full rounded-lg border px-4 py-3 text-base text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-teal-950";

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
  const initialResourceId = initial?.resourceId;

  const [savedDraft] = useState(() =>
    readRequestDraft(draftStorageKey)
  );

  const [refs, setRefs] = useState<Refs | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [values, setValues] = useState<FormState>(
    () =>
      savedDraft?.values ?? {
        resourceName: initial?.itemDescription ?? "",
        resourceId: initial?.resourceId ?? "",
        resourceSource:
          initial?.resourceSource ??
          (initial?.resourceId ? "internal" : ""),
        manufacturer: initial?.manufacturer ?? "",
        vendorId: initial?.vendorId ?? "",
        quantity: initial?.quantity
          ? String(initial.quantity)
          : "",
        requestedDurationDays:
          initial?.payload?.lineItems[0]?.requestedDurationDays != null
            ? String(
                initial.payload.lineItems[0].requestedDurationDays
              )
            : "",
        requiredDate: initial?.requiredDate ?? "",
        projectId: initial?.projectId ?? "",
        teamId:
          initial?.teamId ??
          String(user.teamIds?.[0] ?? ""),
        justification: initial?.justification ?? "",
        description: initial?.description ?? "",
        unitPrice:
          initial?.unitPrice != null
            ? String(initial.unitPrice)
            : "",
        category: initial?.category ?? "",
        batchNumber: initial?.batchNumber ?? "",
        unitOfMeasure: initial?.unitOfMeasure ?? "unit",
      }
  );

  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [requestResources, setRequestResources] = useState<
    RequestResource[]
  >(() => savedDraft?.requestResources ?? []);

  const [requestDetails, setRequestDetails] =
    useState<RequestDetailsState | null>(
      () => savedDraft?.requestDetails ?? null
    );

  const [editingSharedDetails, setEditingSharedDetails] =
    useState(false);

  const [activeQueuedResourceId, setActiveQueuedResourceId] =
    useState<string | null>(
      () =>
        savedDraft?.activeQueuedResourceId ??
        queuedResources.find(
          (resource) => resource.id === initial?.resourceId
        )?.id ??
        null
    );

  useEffect(() => {
    if (!draftStorageKey) return;

    const draft: PersistedRequestDraft = {
      values,
      requestResources,
      requestDetails,
      activeQueuedResourceId,
    };

    window.sessionStorage.setItem(
      draftStorageKey,
      JSON.stringify(draft)
    );
  }, [
    activeQueuedResourceId,
    draftStorageKey,
    requestDetails,
    requestResources,
    values,
  ]);

  useEffect(() => {
    const nextResource = getActiveQueuedResource(
      queuedResources,
      activeQueuedResourceId
    );

    if (nextResource?.id === activeQueuedResourceId) {
      setValues((current) =>
        current.resourceId === nextResource.id
          ? current
          : {
              ...current,
              resourceName: nextResource.name,
              resourceId: nextResource.id,
              resourceSource: sourceFor(nextResource.type),
              manufacturer: nextResource.manufacturer,
              vendorId:
                nextResource.vendorId == null
                  ? ""
                  : String(nextResource.vendorId),
              quantity: "",
              requestedDurationDays: "",
              unitPrice: "",
              category: "",
              batchNumber: "",
              unitOfMeasure:
                nextResource.unitOfMeasure || "unit",
            }
      );

      setErrors((previous) => ({
        ...previous,
        resourceName: undefined,
        resourceId: undefined,
        resourceSource: undefined,
        manufacturer: undefined,
        vendorId: undefined,
        quantity: undefined,
        requestedDurationDays: undefined,
        unitPrice: undefined,
        category: undefined,
        batchNumber: undefined,
        unitOfMeasure: undefined,
      }));

      setFormError(null);
      return;
    }

    setValues((current) =>
      nextResource
        ? {
            ...current,
            resourceName: nextResource.name,
            resourceId: nextResource.id,
            resourceSource: sourceFor(nextResource.type),
            manufacturer: nextResource.manufacturer,
            vendorId:
              nextResource.vendorId == null
                ? ""
                : String(nextResource.vendorId),
            quantity: "",
            requestedDurationDays: "",
            unitPrice: "",
            category: "",
            batchNumber: "",
            unitOfMeasure: "unit",
          }
        : current.resourceId === activeQueuedResourceId
          ? {
              ...current,
              resourceName: "",
              resourceId: "",
              resourceSource: "",
              manufacturer: "",
              vendorId: "",
              quantity: "",
              requestedDurationDays: "",
              unitPrice: "",
              category: "",
              batchNumber: "",
              unitOfMeasure: "unit",
            }
          : current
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
    setActiveQueuedResourceId(nextResource?.id ?? null);
  }, [activeQueuedResourceId, queuedResources]);

  // The dropdown contents come from Inventory, Teams, Projects and Vendors.
  useEffect(() => {
    let cancelled = false;

    Promise.allSettled([
      fetchResources(
        {
          q: "",
          category: "",
          department: "",
          lowStock: false,
          page: 0,
          size: 100,
        },
        user
      ),
      fetchTeams({ page: 0, size: 100 }),
    ])
      .then(async ([resourcesResult, teamsResult]) => {
        if (cancelled) return;

        const failures = [
          resourcesResult,
          teamsResult,
        ].flatMap((result) =>
          result.status === "rejected" ? [result.reason] : []
        );

        if (failures.length) {
          throw new Error(
            failures
              .map((error) =>
                error instanceof Error
                  ? error.message
                  : String(error)
              )
              .join("; ")
          );
        }

        if (
          resourcesResult.status !== "fulfilled" ||
          teamsResult.status !== "fulfilled"
        ) {
          return;
        }

        const list = resourcesResult.value;
        const teamPage = teamsResult.value;

        const profileTeamIds = new Set(user.teamIds ?? []);

        const userTeams = teamPage.content
          .filter((team: { id: number }) => profileTeamIds.has(team.id))
          .map((team: {
            id: number;
            name: string;
            projects: { id: number; name: string }[];
            department?: { name?: string | null } | null;
          }) => ({
            id: team.id,
            name: team.name,
            projects: team.projects.map((project) => ({
              id: String(project.id),
              name: project.name,
              department: team.department?.name ?? "",
              teamId: team.id,
            })),
          }));

        const teams = userTeams;

        const preferredTeamId =
          user.teamIds?.[0] ??
          user.teams?.find(
            (team: { id?: number }) => typeof team.id === "number"
          )?.id;

        const teamId = teams.some(
          (team: { id: number }) => team.id === preferredTeamId
        )
          ? preferredTeamId
          : teams[0]?.id;

        const memberTeamIds = new Set(
          teams.map((team: { id: number }) => team.id)
        );
        const memberTeams = teamPage.content.filter((team: { id: number }) =>
          memberTeamIds.has(team.id)
        );

        const allProjects = projectsForTeams(
          memberTeams,
          department || undefined
        );

        const projects = allProjects.filter(
          (project: { teamId?: number }) =>
            teamId === undefined || project.teamId === teamId
        );

        const vendors = await getVendors();

        let resources = list.content;

        if (initialResourceId) {
          const latest = await fetchResourceRecord(initialResourceId);

          resources = [
            ...list.content.filter(
              (resource: Resource) => resource.id !== latest.id
            ),
            latest,
          ];

          setValues((current) => ({
            ...current,
            resourceName: latest.name,
            resourceId: latest.id,
            resourceSource: sourceFor(latest.type),
            manufacturer: latest.manufacturer,
          }));
        }

        if (!cancelled) {
          setRefs({
            resources,
            projects,
            allProjects,
            vendors,
            teams,
          });
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          const detail =
            error instanceof Error
              ? error.message
              : String(error);

          setLoadError(
            process.env.NODE_ENV === "development"
              ? `Could not load form choices: ${detail}`
              : "Could not load the choices for this form. Please try again."
          );
        }
      });

    return () => {
      cancelled = true;
    };
  }, [user, department, reloadKey, initialResourceId]);

  useEffect(() => {
    if (!refs || requestResources.length > 0) return;

    const assignedTeams = refs.teams.filter((team) =>
      user.teamIds?.includes(Number(team.id))
    );

    setValues((prev) => ({
      ...prev,
      teamId:
        prev.teamId ||
        (assignedTeams.length === 1
          ? String(assignedTeams[0].id)
          : ""),
      projectId: (() => {
        const teamId =
          prev.teamId ||
          (assignedTeams.length === 1
            ? String(assignedTeams[0].id)
            : "");

        const teamProjects =
          assignedTeams.find(
            (team) => team.id === Number(teamId)
          )?.projects ?? refs.projects;

        return teamProjects.some(
          (project) => project.id === prev.projectId
        )
          ? prev.projectId
          : teamProjects.length === 1
            ? teamProjects[0].id
            : "";
      })(),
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

  if (!refs) {
    return <p className="text-sm text-gray-500">Loading form...</p>;
  }

  const resources = refs.resources;
  const vendors = refs.vendors;

  const selected = resources.find(
    (resource) => resource.id === values.resourceId
  );

  const displaySource = selected
    ? sourceFor(selected.type)
    : values.resourceSource;

  const maxQuantity =
    selected?.type === "INTERNAL"
      ? Math.min(selected.available, MAX_QUANTITY_CHOICES)
      : 0;

  const suggestions = values.resourceName.trim()
    ? !selected
      ? resources
          .filter((resource) =>
            `${resource.name} ${resource.id}`
              .toLocaleLowerCase()
              .includes(
                values.resourceName.trim().toLocaleLowerCase()
              )
          )
          .slice(0, 8)
      : []
    : [];

  const addResourceErrors = validate(
    values,
    department,
    resources,
    initial?.requiredDate,
    refs.teams,
    refs.projects
  );

  const canAddResource = !requestValidationSummary(
    addResourceErrors
  );

  const sharedDetailsLocked =
    requestResources.length > 0 && !editingSharedDetails;

  function sharedFieldAction() {
    if (requestResources.length === 0) return undefined;

    return (
      <button
        type="button"
        onClick={() =>
          setEditingSharedDetails((editing) => !editing)
        }
        className="text-xs font-semibold text-teal-800 underline underline-offset-2 hover:text-teal-950"
        aria-label={
          editingSharedDetails
            ? "Finish changing details for all resources"
            : "Change details for all resources"
        }
      >
        {editingSharedDetails ? "Done" : "Change"}
      </button>
    );
  }

  function change(name: keyof FormState, value: string) {
    setValues((prev) => ({ ...prev, [name]: value }));

    setErrors((prev) => ({
      ...prev,
      [name]: undefined,
    }));

    if (
      requestResources.length > 0 &&
      (
        name === "requiredDate" ||
        name === "projectId" ||
        name === "teamId" ||
        name === "justification" ||
        name === "description"
      )
    ) {
      setRequestDetails((current) =>
        current
          ? {
              ...current,
              [name]: value,
              ...(name === "teamId"
                ? { projectId: "" }
                : {}),
            }
          : current
      );
    }

    if (name === "teamId") {
      setValues((prev) => ({
        ...prev,
        projectId: "",
      }));

      setRefs((prev) =>
        prev
          ? {
              ...prev,
              projects: prev.allProjects.filter(
                (project) => project.teamId === Number(value)
              ),
            }
          : prev
      );
    }
  }

  function changeResourceName(name: string) {
    const match = resources.find(
      (resource) =>
        resource.id.toLocaleLowerCase() ===
        name.trim().toLocaleLowerCase()
    );

    const matchingCatalogueName = resources.some(
      (resource) =>
        resource.name.trim().toLocaleLowerCase() ===
        name.trim().toLocaleLowerCase()
    );

    setActiveQueuedResourceId(null);

    setValues((prev) => ({
      ...prev,
      resourceName: name,
      resourceId: match?.id ?? "",
      resourceSource: match
        ? sourceFor(match.type)
        : matchingCatalogueName
          ? ""
          : "external",
      manufacturer: match?.manufacturer ?? "",
      vendorId:
        match?.preferredVendorId == null
          ? ""
          : String(match.preferredVendorId),
      quantity: "",
      requestedDurationDays: "",
    }));

    setErrors((prev) => ({
      ...prev,
      resourceName: undefined,
      manufacturer: undefined,
      quantity: undefined,
      requestedDurationDays: undefined,
    }));

    if (name.trim()) {
      fetchResources(
        {
          q: name.trim(),
          category: "",
          department: "",
          lowStock: false,
          page: 0,
          size: 100,
        },
        user
      )
        .then((list: Awaited<ReturnType<typeof fetchResources>>) =>
          setRefs((prev) =>
            prev
              ? {
                  ...prev,
                  resources: Array.from(
                    new Map(
                      [...prev.resources, ...list.content].map(
                        (resource) => [resource.id, resource]
                      )
                    ).values()
                  ),
                }
              : prev
          )
        )
        .catch(() =>
          setLoadError(
            "Could not search the resource catalogue. Please try again."
          )
        );
    }
  }

  function pickResource(resource: Resource) {
    setActiveQueuedResourceId(
      queuedResources.some(
        (queuedResource) => queuedResource.id === resource.id
      )
        ? resource.id
        : null
    );

    setValues((prev) => ({
      ...prev,
      resourceName: resource.name,
      resourceId: resource.id,
      resourceSource: sourceFor(resource.type),
      manufacturer: resource.manufacturer,
      vendorId:
        resource.preferredVendorId == null
          ? ""
          : String(resource.preferredVendorId),
      quantity: "",
      requestedDurationDays: "",
    }));

    setErrors((prev) => ({
      ...prev,
      resourceName: undefined,
      manufacturer: undefined,
      quantity: undefined,
      requestedDurationDays: undefined,
    }));
  }

  // Inline validation: check a field when the user leaves it.
  function blur(name: FieldName) {
    setErrors((prev) => ({
      ...prev,
      [name]: validate(
        values,
        department,
        resources,
        initial?.requiredDate,
        refs?.teams ?? [],
        refs?.projects ?? []
      )[name],
    }));
  }

  function fieldProps(name: keyof FormState) {
    return {
      id: name,
      name,
      value: values[name],
      "aria-invalid": !!errors[name],
      onChange: (e: AnyChange) =>
        change(name, e.target.value),
      onBlur: () => blur(name),
      className: `${base} bg-white ${
        errors[name]
          ? "border-red-600"
          : "border-stone-300"
      }`,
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
      requestedDurationDays: "",
      requiredDate: "",
      projectId: "",
      teamId: "",
      justification: "",
      description: "",
      unitPrice: "",
      category: "",
      batchNumber: "",
      unitOfMeasure: "",
    });

    setErrors({});
    setActiveQueuedResourceId(null);
  }

  // Add a resource to the local request list.
  // No backend request is made here.
  function addResource() {
    setFormError(null);

    const found = validate(
      values,
      department,
      resources,
      initial?.requiredDate,
      refs?.teams ?? [],
      refs?.projects ?? []
    );

    setErrors(found);

    const summary = requestValidationSummary(found);

    if (summary) {
      setFormError(summary);
      return;
    }

    const res = resources.find(
      (resource) => resource.id === values.resourceId
    );

    const source = res
      ? sourceFor(res.type)
      : values.resourceSource;

    if (
      !source ||
      (source === "internal" && !res)
    ) {
      setFormError(
        "One of your choices is no longer available. Please check the form and try again."
      );
      return;
    }

    try {
      const isInternal = source === "internal";

      const nextResource: RequestResource = {
        id: `${res?.id ?? "external"}-${Date.now()}`,
        ...(res ? { queueResourceId: res.id } : {}),
        inventoryResourceId:
          isInternal && res ? res.id : null,
        name: values.resourceName.trim(),
        source,
        vendorId: values.vendorId.trim(),
        details: {
          quantity: Number(values.quantity),
          ...(isInternal
            ? {
                requestedDurationDays:
                  parseRequestedDurationDays(
                    values.requestedDurationDays
                  )!,
              }
            : {
                manufacturer: values.manufacturer.trim(),
                unitPrice: Number(values.unitPrice),
                category: values.category.trim().toUpperCase(),
                batchNumber:
                  values.batchNumber.trim() || null,
                unitOfMeasure:
                  values.unitOfMeasure.trim(),
              }),
        },
      };

      setRequestResources((current) => [
        ...current,
        nextResource,
      ]);

      setRequestDetails((current) =>
        current ?? {
          teamId: values.teamId,
          projectId: values.projectId,
          justification: values.justification,
          description: values.description.trim(),
          requiredDate: values.requiredDate,
        }
      );

      if (activeQueuedResourceId) {
        onQueuedResourceAdded?.(activeQueuedResourceId);
      }

      setValues((current) => ({
        ...current,
        resourceName: "",
        resourceId: "",
        resourceSource: "",
        manufacturer: "",
        vendorId: "",
        quantity: "",
        requestedDurationDays: "",
        unitPrice: "",
        category: "",
        batchNumber: "",
        unitOfMeasure: "unit",
      }));

      setErrors({});
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : "Check the selected team, project, and vendor."
      );
    }
  }

  function removeResource(id: string) {
    setRequestResources((current) =>
      current.filter((resource) => resource.id !== id)
    );

    if (requestResources.length <= 1) {
      setRequestDetails(null);
      setEditingSharedDetails(false);
    }
  }

  // Submit all saved resources together in one backend payload.
  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();
    setFormError(null);

    if (
      !requestDetails ||
      requestResources.length === 0 ||
      !refs
    ) {
      setFormError(
        "Add at least one resource to your request before submitting."
      );
      return;
    }

    setBusy(true);

    try {
      const teamId = numericId(
        requestDetails.teamId,
        "Team"
      );

      const projectId = numericId(
        requestDetails.projectId,
        "Project"
      );

      const payload: RequestPayload = {
        teamId,
        projectId,
        justification: requestDetails.justification,
        requiredDate: requestDetails.requiredDate,

        lineItems: requestResources.map((resource) => {
          const isInternal =
            resource.source === "internal";

          return {
            resourceId: isInternal
              ? numericId(
                  resource.inventoryResourceId ?? "",
                  "Resource"
                )
              : null,

            quantity: resource.details.quantity,

            fulfillmentPreference: isInternal
              ? "INTERNAL"
              : "EXTERNAL",

            ...(isInternal
              ? {
                  requestedDurationDays:
                    resource.details.requestedDurationDays,
                }
              : {
                  ...(resource.vendorId
                    ? {
                        vendorId: numericId(
                          resource.vendorId,
                          "Vendor"
                        ),
                      }
                    : {}),
                  description: resource.name,
                  manufacturer:
                    resource.details.manufacturer || null,
                  unitPrice: resource.details.unitPrice,
                  category: resource.details.category,
                  batchNumber:
                    resource.details.batchNumber,
                  unitOfMeasure:
                    resource.details.unitOfMeasure,
                }),
          };
        }),
      };

      const first = requestResources[0];

      const input: RequestInput = {
        itemDescription: first.name,
        description: requestDetails.description,
        justification:
          requestDetails.justification as Justification,
        quantity: requestResources.reduce(
          (total, resource) =>
            total + resource.details.quantity,
          0
        ),
        resourceId: first.inventoryResourceId ?? "",
        resourceSource: first.source,
        payload,
        manufacturer:
          first.details.manufacturer ?? "",
        vendorId: first.vendorId,
        vendor:
          refs.vendors.find(
            (vendor) => vendor.id === first.vendorId
          )?.name ?? "",
        projectId: requestDetails.projectId,
        project:
          refs.projects.find(
            (project) =>
              project.id === requestDetails.projectId
          )?.name ?? "",
        teamId: requestDetails.teamId,
        team:
          refs.teams.find(
            (team) =>
              String(team.id) === requestDetails.teamId
          )?.name ?? "",
        department,
        fulfilmentPreference:
          first.source === "internal"
            ? ("Internal request" as FulfilmentPreference)
            : ("External request" as FulfilmentPreference),
        requiredDate: requestDetails.requiredDate,
        unitPrice: first.details.unitPrice,
        category: first.details.category,
        batchNumber: first.details.batchNumber,
        unitOfMeasure: first.details.unitOfMeasure,
      };

      await onSubmit(input);

      if (draftStorageKey) {
        window.sessionStorage.removeItem(
          draftStorageKey
        );
      }
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : "Your request could not be saved. Please try again."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit}>
      <div className="rounded-2xl border border-white bg-white p-4 shadow-sm sm:p-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field
            label="Resource"
            htmlFor="resourceName"
            error={errors.resourceName}
            hint={
              selected
                ? selected.type === "INTERNAL"
                  ? `${selected.available} available in stock`
                  : "External catalogue resource"
                : "Choose a catalogue resource or enter a name to request externally."
            }
          >
            <div className="relative">
              <input
                id="resourceName"
                name="resourceName"
                value={values.resourceName}
                aria-invalid={!!errors.resourceName}
                autoComplete="off"
                onChange={(e) =>
                  changeResourceName(e.target.value)
                }
                onBlur={() => blur("resourceName")}
                className={`${base} bg-white ${
                  errors.resourceName
                    ? "border-red-600"
                    : "border-stone-300"
                }`}
                placeholder="Search or type a resource"
              />

              {suggestions.length > 0 && (
                <ul
                  className="absolute z-10 mt-1 max-h-56 w-full overflow-auto rounded-lg border border-stone-300 bg-white py-1 shadow-lg"
                  role="listbox"
                >
                  {suggestions.map((resource) => (
                    <li key={resource.id}>
                      <button
                        type="button"
                        onMouseDown={(e) =>
                          e.preventDefault()
                        }
                        onClick={() =>
                          pickResource(resource)
                        }
                        className="flex w-full items-center justify-between px-4 py-2 text-left text-sm hover:bg-teal-50"
                      >
                        <span>
                          {resource.name}{" "}
                          <span className="text-xs text-stone-500">
                            ({resource.type})
                          </span>
                        </span>

                        <span className="ml-4 text-xs text-stone-500">
                          {resource.type === "INTERNAL"
                            ? `${resource.available} available`
                            : "External catalogue"}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </Field>

          {displaySource === "external" && (
            <>
              <Field
                label="Vendor"
                htmlFor="vendorId"
                error={errors.vendorId}
              >
                <select {...fieldProps("vendorId")}>
                  <option value="">Select a vendor</option>

                  {vendors.map((vendor) => (
                    <option
                      key={vendor.id}
                      value={vendor.id}
                    >
                      {vendor.name}
                    </option>
                  ))}
                </select>
              </Field>

              <Field
                label="Unit price"
                htmlFor="unitPrice"
                error={errors.unitPrice}
              >
                <input
                  type="text"
                  inputMode="decimal"
                  placeholder="e.g. 850000"
                  {...fieldProps("unitPrice")}
                  onWheel={(event) =>
                    event.currentTarget.blur()
                  }
                />
              </Field>

              <Field
                label="Category"
                htmlFor="category"
                error={errors.category}
              >
                <select {...fieldProps("category")}>
                  <option value="">Select a category</option>

                  {[
                    "CONSUMABLE",
                    "EQUIPMENT",
                    "SOFTWARE",
                    "OTHER",
                  ].map((category) => (
                    <option
                      key={category}
                      value={category}
                    >
                      {category.charAt(0) +
                        category.slice(1).toLowerCase()}
                    </option>
                  ))}
                </select>
              </Field>

              <Field
                label="Unit of measure"
                htmlFor="unitOfMeasure"
                error={errors.unitOfMeasure}
              >
                <input
                  type="text"
                  placeholder="e.g. unit"
                  {...fieldProps("unitOfMeasure")}
                />
              </Field>
            </>
          )}

          <Field
            label="Quantity"
            htmlFor="quantity"
            error={errors.quantity}
            hint={
              selected?.type === "INTERNAL"
                ? `Up to ${maxQuantity}, the amount in stock.`
                : "Enter the quantity needed."
            }
          >
            {selected?.type === "INTERNAL" ? (
              <select {...fieldProps("quantity")}>
                <option value="">Select a quantity</option>

                {Array.from(
                  { length: maxQuantity },
                  (_, i) => i + 1
                ).map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            ) : (
              <input
                type="number"
                min="1"
                {...fieldProps("quantity")}
                disabled={!values.resourceName.trim()}
              />
            )}
          </Field>

          {selected?.type === "INTERNAL" && (
            <Field
              label="Requested Duration (Days)"
              htmlFor="requestedDurationDays"
              error={errors.requestedDurationDays}
            >
              <input
                type="number"
                min="1"
                step="1"
                inputMode="numeric"
                placeholder="e.g. 5"
                {...fieldProps("requestedDurationDays")}
              />
            </Field>
          )}

          <Field
            label="Required Date"
            htmlFor="requiredDate"
            error={errors.requiredDate}
            action={sharedFieldAction()}
          >
            <input
              type="date"
              min={today()}
              {...fieldProps("requiredDate")}
              disabled={sharedDetailsLocked}
            />
          </Field>

          <Field
            label="Project"
            htmlFor="projectId"
            error={errors.projectId}
          >
            <select {...fieldProps("projectId")}>
              <option value="">
                {refs.projects.length
                  ? "Select a project"
                  : "No projects available for your team"}
              </option>

              {refs.projects.map((project) => (
                <option
                  key={project.id}
                  value={project.id}
                >
                  {project.name}
                </option>
              ))}
            </select>
          </Field>

          <Field
            label="Team"
            htmlFor="teamId"
            error={errors.teamId}
          >
            <select
              {...fieldProps("teamId")}
              disabled={refs.teams.length <= 1}
            >
              <option value="">
                {refs.teams.length
                  ? "Select a team"
                  : "No team membership found"}
              </option>

              {refs.teams.map((team) => (
                <option key={team.id} value={team.id}>
                  {team.name}
                </option>
              ))}
            </select>
          </Field>

          <Field
            label="Justification"
            htmlFor="justification"
            error={errors.justification}
            action={sharedFieldAction()}
          >
            <select
              {...fieldProps("justification")}
              disabled={sharedDetailsLocked}
            >
              <option value="" disabled hidden>
                Select a justification
              </option>

              {JUSTIFICATIONS.map((justification: Justification) => (
                <option
                  key={justification}
                  value={justification}
                >
                  {justification}
                </option>
              ))}
            </select>
          </Field>

          <Field
            label="Description"
            htmlFor="description"
            error={errors.description}
            wide
          >
            <textarea
              rows={4}
              placeholder="Describe what you need and why."
              {...fieldProps("description")}
              disabled={sharedDetailsLocked}
            />
          </Field>
        </div>

        <div className="mt-6 space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            {draftStorageKey && (
              <Link
                href="/inventory/team-lead"
                className="inline-flex rounded-lg border border-teal-950 px-5 py-2.5 text-sm font-semibold text-teal-950 hover:bg-teal-50"
              >
                Choose more resources from Inventory
              </Link>
            )}

            <button
              type="button"
              onClick={addResource}
              disabled={!canAddResource || busy}
              className="rounded-lg border border-teal-950 px-5 py-2.5 text-sm font-semibold text-teal-950 hover:bg-teal-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Add resource to request
            </button>
          </div>

          {requestResources.length > 0 && (
            <section
              aria-label="Resources ready for your request"
              className="rounded-xl border border-stone-200 p-4"
            >
              <h2 className="font-semibold text-stone-900">
                Resources ready for your request (
                {requestResources.length})
              </h2>

              <p className="mt-1 text-sm text-stone-600">
                Team, project, justification, description, and
                required date apply to every resource in this
                request. Quantity and duration are entered
                separately for each resource.
              </p>

              <ul className="mt-3 divide-y divide-stone-200">
                {requestResources.map((resource) => (
                  <li
                    key={resource.id}
                    className="flex items-center justify-between gap-4 py-3"
                  >
                    <div className="text-sm text-stone-800">
                      <p>
                        {resource.name} · Qty{" "}
                        {resource.details.quantity}
                      </p>

                      {resource.source === "external" && (
                        <p className="mt-1 text-xs text-stone-600">
                          {[
                            refs.vendors.find(
                              (vendor) =>
                                vendor.id === resource.vendorId
                            )?.name,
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
                      onClick={() =>
                        removeResource(resource.id)
                      }
                      className="flex size-7 shrink-0 items-center justify-center rounded-full text-lg leading-none text-stone-500 hover:bg-red-100 hover:text-red-700"
                      aria-label={`Remove ${resource.name} from request`}
                      title={`Remove ${resource.name}`}
                    >
                      ×
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        {formError && (
          <p
            role="alert"
            className="mt-8 rounded-lg bg-red-50 p-3 text-sm text-red-700"
          >
            {formError}
          </p>
        )}
      </div>

      <div className="mt-8 flex flex-wrap items-center gap-3 rounded-2xl border border-white bg-white p-4 shadow-sm">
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
          aria-busy={busy}
          className="rounded-lg bg-teal-950 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-900 disabled:opacity-60"
        >
          {busy
            ? "Submitting request..."
            : submitLabel}
        </button>
      </div>
    </form>
  );
}
