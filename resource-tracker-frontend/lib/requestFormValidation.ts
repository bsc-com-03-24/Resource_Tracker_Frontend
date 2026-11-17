import type { Resource } from "@/lib/inventory/types";
import type { ProjectOption } from "@/lib/requestReference";

function requestedDurationDaysError(value: string): string | undefined {
  const days = Number(value);
  return value.trim() && Number.isInteger(days) && days > 0 ? undefined : "Enter a whole number of days greater than zero.";
}

export type RequestFormValues = Record<string, string>;
export type RequestFieldError = Partial<Record<string, string>>;
type TeamOption = { id: number; name: string };

const labels: Record<string, string> = {
  resourceName: "Name", projectId: "Project", teamId: "Team", justification: "Justification",
  fulfilmentPreference: "Fulfilment Preference", requestedDurationDays: "Requested Duration (Days)",
  description: "Description", quantity: "Quantity", requiredDate: "Required Date", department: "Department",
};

export function requestFormValidation(v: RequestFormValues, department: string, resources: Resource[], initialDate?: string, teams: TeamOption[] = [], projects: ProjectOption[] = []): RequestFieldError {
  const errors: RequestFieldError = {};
  const resource = resources.find((item) => item.id === v.resourceId);
  const source = resource ? resource.type === "INTERNAL" ? "internal" : resource.type === "EXTERNAL" ? "external" : "" : v.resourceSource;
  const matchingCatalogueName = resources.some((item) => item.name.trim().toLocaleLowerCase() === v.resourceName.trim().toLocaleLowerCase());
  if (!v.resourceName.trim()) errors.resourceName = "Enter a resource.";
  if (!source || (!resource && source !== "external") || (v.resourceName.trim() && !resource && matchingCatalogueName)) {
    errors.resourceName = matchingCatalogueName ? "Choose this resource from the catalogue." : "Enter a resource name or choose one from the catalogue.";
  }
  const team = teams.find((item) => String(item.id) === v.teamId);
  if (!v.teamId.trim()) errors.teamId = "Your profile has no team membership.";
  else if (!team || !Number.isSafeInteger(Number(v.teamId)) || Number(v.teamId) <= 0) errors.teamId = "Choose a team from your profile membership.";
  if (!v.projectId.trim()) errors.projectId = "Select a project.";
  else if (!projects.some((project) => project.id === v.projectId && project.teamId === team?.id)) errors.projectId = "Choose a project assigned to the selected team.";
  if (!v.justification) errors.justification = "Choose a justification.";
  else if (`${v.justification}: ${v.description.trim()}`.length > 500) errors.justification = "Justification and description must fit within 500 characters.";
  if (source === "external" && !v.fulfilmentPreference) errors.fulfilmentPreference = "Choose a fulfilment preference.";
  if (source === "internal") errors.requestedDurationDays = requestedDurationDaysError(v.requestedDurationDays);
  if (source === "external") {
    if (!v.vendorId.trim() || !Number.isSafeInteger(Number(v.vendorId)) || Number(v.vendorId) < 1) errors.vendorId = "Choose a vendor for external procurement.";
    if (!v.unitPrice.trim() || !Number.isFinite(Number(v.unitPrice)) || Number(v.unitPrice) < 0) errors.unitPrice = "Enter a valid unit price.";
    if (!("CONSUMABLE|EQUIPMENT|SOFTWARE|OTHER".split("|").includes(v.category.toUpperCase()))) errors.category = "Choose a documented resource category.";
    if (!v.unitOfMeasure.trim()) errors.unitOfMeasure = "Enter the unit of measure.";
  }
  if (v.description.trim().length < 3) errors.description = "Describe what you need and why.";
  const quantity = Number(v.quantity);
  if (!v.quantity) errors.quantity = v.resourceName.trim() ? "Choose a quantity." : "Choose a resource first.";
  else if (resource?.type === "INTERNAL" && (!Number.isInteger(quantity) || quantity < 1 || quantity > resource.available)) errors.quantity = `Only ${resource.available} available.`;
  else if (!resource && (!Number.isInteger(quantity) || quantity < 1)) errors.quantity = "Enter a whole number greater than zero.";
  const today = new Date().toLocaleDateString("en-CA");
  if (!v.requiredDate) errors.requiredDate = "Choose the date you need it by.";
  else if (v.requiredDate < today && v.requiredDate !== initialDate) errors.requiredDate = "Choose today or a later date.";
  return Object.fromEntries(Object.entries(errors).filter(([, message]) => Boolean(message))) as RequestFieldError;
}

export function requestValidationSummary(errors: RequestFieldError): string | null {
  const entries = Object.entries(errors).filter((entry): entry is [string, string] => Boolean(entry[1]));
  if (!entries.length) return null;
  return `Please correct the following before submitting: ${entries.map(([field, message]) => `${labels[field] ?? field}: ${message}`).join(" ")}`;
}
