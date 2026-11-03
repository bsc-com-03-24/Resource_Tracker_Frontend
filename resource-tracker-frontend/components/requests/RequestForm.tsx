"use client";

import { useState, type ReactNode } from "react";
import type { RequestInput } from "@/types/request";

type FormState = {
  itemDescription: string;
  vendor: string;
  department: string;
  team: string;
  project: string;
  quantity: string; // kept as text while typing
  date: string; // YYYY-MM-DD
};

type Errors = Partial<Record<keyof FormState, string>>;

interface Props {
  /** Pre-filled values. Create: department and team from the user's profile. Edit: the whole request. */
  initial?: Partial<RequestInput>;
  submitLabel?: string;
  onSubmit: (input: RequestInput) => Promise<void>;
  /** When provided, a "Save Draft" button is shown. Drafts skip validation. */
  onSaveDraft?: (input: RequestInput) => Promise<void>;
  onCancel: () => void;
}

function today(): string {
  return new Date().toLocaleDateString("en-CA"); // local date as YYYY-MM-DD
}

function validate(v: FormState): Errors {
  const e: Errors = {};
  if (!v.itemDescription.trim()) e.itemDescription = "Enter a description of the item.";
  if (!v.vendor.trim()) e.vendor = "Enter the vendor.";
  if (!v.department.trim()) e.department = "Your department is missing. Contact an administrator.";
  if (!v.team.trim()) e.team = "Your team is missing. Contact an administrator.";
  if (!v.project.trim()) e.project = "Enter the project ID.";
  const q = Number(v.quantity);
  if (!v.quantity.trim() || !Number.isInteger(q) || q < 1) {
    e.quantity = "Enter a whole number of 1 or more.";
  }
  if (!v.date) e.date = "Choose a date.";
  return e;
}

function toInput(v: FormState): RequestInput {
  return { ...v, quantity: Number(v.quantity) };
}

function Field({
  label,
  htmlFor,
  error,
  hint,
  children,
}: {
  label: string;
  htmlFor: string;
  error?: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div>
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

export default function RequestForm({
  initial,
  submitLabel = "Submit Request",
  onSubmit,
  onSaveDraft,
  onCancel,
}: Props) {
  const [values, setValues] = useState<FormState>({
    itemDescription: initial?.itemDescription ?? "",
    vendor: initial?.vendor ?? "",
    department: initial?.department ?? "",
    team: initial?.team ?? "",
    project: initial?.project ?? "",
    quantity: String(initial?.quantity ?? 1),
    date: initial?.date ?? today(),
  });
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  function change(name: keyof FormState, value: string) {
    setValues((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: undefined }));
  }

  // Inline validation: check a field when the user leaves it
  function blur(name: keyof FormState) {
    setErrors((prev) => ({ ...prev, [name]: validate(values)[name] }));
  }

  function inputProps(name: keyof FormState, readOnly = false) {
    const invalid = !!errors[name];
    return {
      id: name,
      name,
      value: values[name],
      readOnly,
      "aria-invalid": invalid,
      onChange: (e: { target: { value: string } }) => change(name, e.target.value),
      onBlur: () => blur(name),
      className: [
        "w-full rounded-lg border px-4 py-3 text-base placeholder:text-stone-400",
        "focus:outline-none focus:ring-2 focus:ring-teal-950",
        readOnly
          ? "cursor-not-allowed border-stone-300 bg-stone-200 text-stone-600"
          : "bg-white text-stone-900",
        invalid ? "border-red-600" : "border-stone-300",
      ].join(" "),
    };
  }

  async function run(action: (input: RequestInput) => Promise<void>, checkFirst: boolean) {
    setFormError(null);
    if (checkFirst) {
      const found = validate(values);
      setErrors(found);
      if (Object.keys(found).length > 0) return;
    }
    setBusy(true);
    try {
      await action(toInput(values));
    } catch {
      setFormError("Something went wrong. Your request was not saved. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        run(onSubmit, true);
      }}
    >
      <div className="rounded-2xl border border-white bg-white p-6 shadow-sm sm:p-10">
        <div className="grid gap-x-10 gap-y-8 sm:grid-cols-2">
          <Field label="Item Description" htmlFor="itemDescription" error={errors.itemDescription}>
            <input
              type="text"
              placeholder="e.g. Dell Latitude 5440 laptop"
              {...inputProps("itemDescription")}
            />
          </Field>

          <Field label="Vendor" htmlFor="vendor" error={errors.vendor}>
            <input type="text" placeholder="e.g. Computer Mart Ltd" {...inputProps("vendor")} />
          </Field>

          <Field
            label="Department Name"
            htmlFor="department"
            error={errors.department}
            hint="Filled from the Department ID."
          >
            <input type="text" {...inputProps("department", true)} />
          </Field>

          <Field
            label="Requesting Team"
            htmlFor="team"
            error={errors.team}
            hint="Filled from your profile."
          >
            <input type="text" {...inputProps("team", true)} />
          </Field>

          <Field label="Quantity" htmlFor="quantity" error={errors.quantity}>
            <input type="number" min={1} step={1} inputMode="numeric" {...inputProps("quantity")} />
          </Field>

          <Field label="Project ID" htmlFor="project" error={errors.project}>
            <input type="text" placeholder="e.g. PRJ-001" {...inputProps("project")} />
          </Field>

          <Field label="Date" htmlFor="date" error={errors.date}>
            <input type="date" {...inputProps("date")} />
          </Field>
        </div>

        {formError && (
          <p role="alert" className="mt-6 rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {formError}
          </p>
        )}
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3 rounded-2xl border border-white bg-white p-6 shadow-sm">
        <button
          type="button"
          onClick={onCancel}
          disabled={busy}
          className="px-5 py-2.5 text-sm font-semibold text-stone-600 hover:text-stone-900"
        >
          Cancel
        </button>

        {onSaveDraft && (
          <button
            type="button"
            onClick={() => run(onSaveDraft, false)}
            disabled={busy}
            className="rounded-lg border border-stone-300 bg-white px-5 py-2.5 text-sm font-semibold text-stone-900 hover:bg-stone-100 disabled:opacity-60"
          >
            Save Draft
          </button>
        )}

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
