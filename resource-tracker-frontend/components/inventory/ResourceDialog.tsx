'use client';

import { FormEvent, useEffect, useRef, useState } from 'react';
import type { Resource } from '../../lib/inventory/types';

export type DialogMode = 'edit' | 'return';
export type DialogValues = Record<string, string>;

type Field = {
  name: string;
  label: string;
  type: 'text' | 'number';
  min?: number;
  hint?: string;
  error?: string;
  required?: boolean;
};

const RESOURCE_FIELDS: Field[] = [
  { name: 'name', label: 'Resource name', type: 'text' },
  { name: 'category', label: 'Category', type: 'text' },
  { name: 'manufacturer', label: 'Manufacturer', type: 'text' },
  { name: 'batchNumber', label: 'Batch number', type: 'text' },
  { name: 'department', label: 'Department', type: 'text' },
  {
    name: 'total',
    label: 'Total quantity',
    type: 'number',
    min: 0,
    hint: 'How many units the organization owns in total, including ones given to teams.',
    error: 'Enter the total quantity as a whole number, 0 or more.',
  },
  {
    name: 'reorderLevel',
    label: 'Low stock alert at',
    type: 'number',
    min: 0,
    hint: 'Shows a "Low stock" label when the available quantity reaches this number or fewer.',
    error: 'Enter a whole number for the low stock alert, 0 or more.',
  },
];

const FIELDS: Record<DialogMode, Field[]> = {
  edit: [...RESOURCE_FIELDS, { name: 'correctionReason', label: 'Reason for stock correction', type: 'text', error: 'Enter a reason for changing the stock quantity.' }],
  return: [
    { name: 'quantity', label: 'Quantity returned', type: 'number', min: 1 },
    { name: 'party', label: 'Returned by (team)', type: 'text', error: 'Enter the team that returned the resources.' },
  ],
};

const TITLES: Record<DialogMode, string> = {
  edit: 'Edit resource details',
  return: 'Record returned resources',
};

function initialValues(mode: DialogMode, resource?: Resource): DialogValues {
  if (mode === 'edit' && resource) {
    return {
      name: resource.name,
      category: resource.category,
      manufacturer: resource.manufacturer,
      batchNumber: resource.batchNumber,
      correctionReason: '',
      department: resource.department,
      total: String(resource.total),
      reorderLevel: String(resource.reorderLevel),
    };
  }
  return {};
}

type Props = {
  mode: DialogMode;
  resource?: Resource;
  onClose: () => void;
  onSubmit: (values: DialogValues) => Promise<void>;
};

export default function ResourceDialog({ mode, resource, onClose, onSubmit }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [values, setValues] = useState<DialogValues>(() => initialValues(mode, resource));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError('');

    const found: Record<string, string> = {};
    for (const f of FIELDS[mode]) {
      if (f.name === 'correctionReason' && Number(values.total) === resource?.total) continue;
      const v = (values[f.name] ?? '').trim();
      if (!v) {
        if (f.required !== false) {
          found[f.name] = f.error ?? `Enter ${f.label.toLowerCase()}`;
        }
      } else if (f.type === 'number') {
        const n = Number(v);
        if (!Number.isInteger(n) || n < (f.min ?? 0)) {
          found[f.name] = f.error ?? `Enter a whole number of ${f.min ?? 0} or more`;
        }
      }
    }
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    try {
      await onSubmit(values);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Something went wrong. Try again.');
      setSubmitting(false);
    }
  }

  const hint =
    resource && mode === 'return'
      ? `${resource.available} of ${resource.total} currently available`
      : '';

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby="dialog-title"
      className="m-auto w-full max-w-md rounded-xl border border-[#e3e0d8] bg-[#fdfcf8] p-6 text-[#1f3d36] backdrop:bg-black/40"
    >
      <form onSubmit={handleSubmit} noValidate>
        <h2 id="dialog-title" className="text-lg font-semibold">
          {TITLES[mode]}
        </h2>
        {resource && mode !== 'edit' && (
          <p className="mt-1 text-sm text-[#5f6b66]">
            {resource.name}
            {hint && `. ${hint}.`}
          </p>
        )}

        {formError && (
          <p role="alert" className="mt-4 rounded-lg border border-[#9a4a2f] bg-[#f6e3db] px-3 py-2 text-sm text-[#7a3a24]">
            {formError}
          </p>
        )}

        <div className="mt-4 space-y-3">
          {FIELDS[mode].map((f) => (
            <div key={f.name}>
              <label htmlFor={`f-${f.name}`} className="text-sm font-medium">
                {f.label}
              </label>
              <input
                id={`f-${f.name}`}
                type={f.type}
                min={f.min}
                value={values[f.name] ?? ''}
                onChange={(e) => setValues((v) => ({ ...v, [f.name]: e.target.value }))}
                aria-invalid={!!errors[f.name]}
                aria-describedby={
                  [f.hint ? `h-${f.name}` : '', errors[f.name] ? `e-${f.name}` : ''].filter(Boolean).join(' ') || undefined
                }
                className={`mt-1 block w-full rounded-lg border bg-white px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#1f3d36] ${errors[f.name] ? 'border-[#9a4a2f]' : 'border-[#b9b5aa]'}`}
              />
              {f.hint && (
                <p id={`h-${f.name}`} className="mt-1 text-xs text-[#5f6b66]">
                  {f.hint}
                </p>
              )}
              {errors[f.name] && (
                <p id={`e-${f.name}`} className="mt-1 text-sm text-[#9a4a2f]">
                  {errors[f.name]}
                </p>
              )}
            </div>
          ))}
        </div>

        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#1f3d36] bg-white px-4 py-2 text-sm text-[#1f3d36]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-[#1f3d36] px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
          >
            {submitting ? 'Saving...' : 'Save'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
