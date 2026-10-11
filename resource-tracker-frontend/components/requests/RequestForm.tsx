"use client";

import { useState } from "react";
import { DEPARTMENTS, Priority, RequestInput } from "@/types/request";

interface Props {
  initial?: RequestInput;
  submitLabel: string;
  onSubmit: (data: RequestInput) => Promise<void>;
  onCancel: () => void;
}

const empty: RequestInput = {
  itemDescription: "",
  manufacturerLabel: "",
  price: 0,
  batchNumber: "",
  quantity: 1,
  vendor: "",
  department: "",
  project: "",
  team: "",
  priority: "medium",
};

type Errors = Partial<Record<keyof RequestInput, string>>;

function validate(d: RequestInput): Errors {
  const e: Errors = {};
  const required = "This field is required.";
  if (d.itemDescription.trim().length < 3) e.itemDescription = "Describe the item (at least 3 characters).";
  if (!d.manufacturerLabel.trim()) e.manufacturerLabel = required;
  if (!(d.price > 0)) e.price = "Price must be greater than 0.";
  if (!d.batchNumber.trim()) e.batchNumber = "Enter a batch number (or N/A).";
  if (!Number.isInteger(d.quantity) || d.quantity < 1) e.quantity = "Quantity must be a whole number of 1 or more.";
  if (!d.vendor.trim()) e.vendor = required;
  if (!d.department) e.department = "Select a department.";
  if (!d.project.trim()) e.project = required;
  if (!d.team.trim()) e.team = required;
  return e;
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="text-sm font-medium">{label}</label>
      {children}
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}

export default function RequestForm({ initial, submitLabel, onSubmit, onCancel }: Props) {
  const [data, setData] = useState<RequestInput>(initial ?? empty);
  const [errors, setErrors] = useState<Errors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function update<K extends keyof RequestInput>(key: K, value: RequestInput[K]) {
    setData((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const found = validate(data);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    setSubmitError(null);
    try {
      await onSubmit({
        ...data,
        itemDescription: data.itemDescription.trim(),
        manufacturerLabel: data.manufacturerLabel.trim(),
        batchNumber: data.batchNumber.trim(),
        vendor: data.vendor.trim(),
        project: data.project.trim(),
        team: data.team.trim(),
      });
    } catch {
      setSubmitError("Failed to submit the request. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const input = "mt-1 w-full rounded-md border px-3 py-2 text-sm";

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4 rounded-lg border bg-white p-5 shadow-sm">
      <Field label="Item description" error={errors.itemDescription}>
        <input className={input} value={data.itemDescription} onChange={(e) => update("itemDescription", e.target.value)} />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Manufacturer's label" error={errors.manufacturerLabel}>
          <input className={input} value={data.manufacturerLabel} onChange={(e) => update("manufacturerLabel", e.target.value)} />
        </Field>
        <Field label="Batch number" error={errors.batchNumber}>
          <input className={input} value={data.batchNumber} onChange={(e) => update("batchNumber", e.target.value)} />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Unit price" error={errors.price}>
          <input type="number" min={0} step="0.01" className={input} value={data.price} onChange={(e) => update("price", Number(e.target.value))} />
        </Field>
        <Field label="Quantity" error={errors.quantity}>
          <input type="number" min={1} className={input} value={data.quantity} onChange={(e) => update("quantity", Number(e.target.value))} />
        </Field>
        <Field label="Priority">
          <select className={input} value={data.priority} onChange={(e) => update("priority", e.target.value as Priority)}>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="critical">Critical</option>
          </select>
        </Field>
      </div>

      <Field label="Vendor" error={errors.vendor}>
        <input className={input} value={data.vendor} onChange={(e) => update("vendor", e.target.value)} />
      </Field>

      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Department" error={errors.department}>
          <select className={input} value={data.department} onChange={(e) => update("department", e.target.value)}>
            <option value="">Select...</option>
            {DEPARTMENTS.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
        </Field>
        <Field label="Project" error={errors.project}>
          <input className={input} value={data.project} onChange={(e) => update("project", e.target.value)} />
        </Field>
        <Field label="Requesting team" error={errors.team}>
          <input className={input} value={data.team} onChange={(e) => update("team", e.target.value)} />
        </Field>
      </div>

      <p className="text-sm text-gray-600">
        Total cost: <span className="font-medium">{(data.price * data.quantity || 0).toLocaleString()}</span>
      </p>

      {submitError && <p className="rounded-md bg-red-50 p-3 text-sm text-red-700">{submitError}</p>}

      <div className="flex gap-2">
        <button type="submit" disabled={submitting} className="rounded-md bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700 disabled:opacity-50">
          {submitting ? "Submitting..." : submitLabel}
        </button>
        <button type="button" onClick={onCancel} className="rounded-md border px-4 py-2 text-sm">
          Close
        </button>
      </div>
    </form>
  );
}
